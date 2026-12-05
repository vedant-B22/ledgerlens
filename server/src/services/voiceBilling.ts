import { Type } from '@google/genai';
import {
  buildMatchedBill,
  type Customer,
  type MatchedBill,
  type Product,
  type VoiceBillParse,
} from '@biztwin/shared';
import { MODELS } from '../config/models.config.js';
import { callGeminiWithRetry } from './geminiClient.js';
import { getFallbackVoiceBill } from './fallbackData.js';

export async function parseVoiceBill(
  input: {
    audioBase64?: string;
    mimeType?: string;
    textFallback?: string;
    demoMode?: boolean;
  },
  products: Product[],
  customers: Customer[]
): Promise<{
  parsed: VoiceBillParse;
  matchedBill: MatchedBill;
  usedFallback?: boolean;
  fallbackReason?: string;
}> {
  const productNames = products.map((p) => p.name).join(', ');
  const customerNames = customers.map((c) => c.name).join(', ');

  const instructions = `You are a billing parser for an Indian kirana store.
The shop owner speaks in English or Hinglish (e.g. "2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar").
Extract:
- items: array of { name, qty }
- customerName: string or null (if a customer is named, e.g. Ramesh)
- paymentType: "cash", "upi", or "credit" ("udhaar" / "khata" / "baaki" means "credit")
- transcript: short clean text of what was said

Known products: ${productNames}
Known customers: ${customerNames}`;

  const { data, fallbackReason } = await callGeminiWithRetry<VoiceBillParse>(
    async (ai) => {
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (input.audioBase64) {
        const cleanAudio = input.audioBase64.replace(/^data:[^;]+;base64,/, '');
        parts.push({
          inlineData: {
            mimeType: input.mimeType || 'audio/webm',
            data: cleanAudio,
          },
        });
        parts.push({ text: instructions });
      } else if (input.textFallback) {
        parts.push({
          text: `${instructions}\n\nSpoken order text: "${input.textFallback}"`,
        });
      } else {
        throw new Error('No audio or text provided');
      }

      const response = await ai.models.generateContent({
        model: MODELS.AUDIO,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    qty: { type: Type.INTEGER },
                  },
                  required: ['name', 'qty'],
                },
              },
              customerName: { type: Type.STRING, nullable: true },
              paymentType: {
                type: Type.STRING,
                enum: ['cash', 'upi', 'credit'],
              },
              transcript: { type: Type.STRING },
            },
            required: ['items', 'paymentType'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as VoiceBillParse;
      if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
        throw new Error('Could not parse items from voice order');
      }
      return {
        items: parsed.items,
        customerName: parsed.customerName || null,
        paymentType: parsed.paymentType || 'cash',
        transcript: parsed.transcript || input.textFallback || '',
      };
    },
    { demoMode: input.demoMode, timeoutMs: 25000 }
  );

  // If Gemini failed or Demo Mode, and user typed a Hinglish textFallback, parse it cleanly if possible, else use sample
  const parsed: VoiceBillParse =
    data ||
    (input.textFallback
      ? simpleLocalHinglishFallback(input.textFallback)
      : getFallbackVoiceBill());

  const matchedBill = buildMatchedBill(parsed, products, customers);

  return {
    parsed,
    matchedBill,
    usedFallback: !data,
    fallbackReason: data ? undefined : fallbackReason,
  };
}

function simpleLocalHinglishFallback(text: string): VoiceBillParse {
  const lower = text.toLowerCase();
  const paymentType =
    lower.includes('udhaar') || lower.includes('credit') || lower.includes('khata')
      ? 'credit'
      : lower.includes('upi') || lower.includes('gpay') || lower.includes('phonepe')
        ? 'upi'
        : 'cash';

  const items: Array<{ name: string; qty: number }> = [];
  const chunks = text.split(/,| aur | and /i);
  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(\d+|ek|do|teen)\s+(.+)$/i);
    if (match) {
      const numWord = match[1].toLowerCase();
      const qty =
        numWord === 'ek' ? 1 : numWord === 'do' ? 2 : numWord === 'teen' ? 3 : Number(numWord) || 1;
      const name = match[2].replace(/\s+(ko|udhaar|cash|upi).*$/i, '').trim();
      if (name) items.push({ name, qty });
    }
  }

  if (items.length === 0) {
    return getFallbackVoiceBill();
  }

  const custMatch = text.match(/([A-Z][a-z]+)\s+ko\s+udhaar/i);
  return {
    items,
    customerName: custMatch ? custMatch[1] : lower.includes('ramesh') ? 'Ramesh' : null,
    paymentType,
    transcript: text,
  };
}
