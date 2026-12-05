import { Type } from '@google/genai';
import type { BoardroomResult, ShopSnapshot } from '@biztwin/shared';
import { MODELS } from '../config/models.config.js';
import { callGeminiWithRetry } from './geminiClient.js';
import { getFallbackBoardroom } from './fallbackData.js';

export async function runBoardroomDebate(
  question: string,
  snapshot: ShopSnapshot,
  demoMode = false
): Promise<BoardroomResult> {
  const totalSales14d = snapshot.sales.reduce((s, x) => s + x.total, 0);
  const totalDues = snapshot.customers.reduce((s, c) => s + c.dueAmount, 0);
  const avgMarginPct =
    snapshot.products.length > 0
      ? Math.round(
          (snapshot.products.reduce(
            (s, p) => s + (p.price - p.cost) / Math.max(1, p.price),
            0
          ) /
            snapshot.products.length) *
            100
        )
      : 15;

  const lowStock = snapshot.products
    .filter((p) => p.stock <= p.reorderLevel)
    .map((p) => `${p.name} (stock ${p.stock}/${p.reorderLevel})`)
    .slice(0, 6);

  const recentReviews = snapshot.reviews
    .slice(0, 5)
    .map((r) => `${r.rating}★: "${r.text}"`)
    .join(' | ');

  const catalogSample = snapshot.products
    .slice(0, 12)
    .map((p) => `${p.id}: ${p.name} (₹${p.price}, cost ₹${p.cost})`)
    .join('\n');

  const prompt = `You are the AI Boardroom for ${snapshot.shopProfile.name} (${snapshot.shopProfile.type} in ${snapshot.shopProfile.city}).
Language: ${snapshot.shopProfile.language} (simple, friendly, no jargon, currency ₹).

Real Shop Data:
- 14-day sales: ₹${totalSales14d} across ${snapshot.sales.length} bills
- Average gross margin: ~${avgMarginPct}%
- Pending customer dues: ₹${totalDues}
- Low/out of stock: ${lowStock.join(', ') || 'None'}
- Recent reviews: ${recentReviews}
- Sample products:\n${catalogSample}

Owner's Question: "${question}"

Simulate a 3-persona debate and a final Verdict:
1. CA Mehta (accountant): focuses on margins, cashflow, and unit economics.
2. Priya (marketer): focuses on customer reach, footfall, and WhatsApp growth.
3. Sharma Ji (angryCustomer): skeptical neighborhood customer focused on value, stock availability, and trust.
4. Verdict: clear recommendation, estimateLabel ("Estimate ..."), keyNumbers (2-3 bullets), assumptions (2-3 bullets), risks (2 bullets), suggestedNextAction, posterOfferSuggestion (short catchy offer text for a WhatsApp poster), and suggestedProductId (matching one of the product IDs above or null).`;

  const { data, fallbackReason } = await callGeminiWithRetry<BoardroomResult>(
    async (ai) => {
      const response = await ai.models.generateContent({
        model: MODELS.REASONING,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              accountant: {
                type: Type.OBJECT,
                properties: {
                  argument: { type: Type.STRING },
                  keyPoint: { type: Type.STRING },
                },
                required: ['argument', 'keyPoint'],
              },
              marketer: {
                type: Type.OBJECT,
                properties: {
                  argument: { type: Type.STRING },
                  keyPoint: { type: Type.STRING },
                },
                required: ['argument', 'keyPoint'],
              },
              angryCustomer: {
                type: Type.OBJECT,
                properties: {
                  argument: { type: Type.STRING },
                  keyPoint: { type: Type.STRING },
                },
                required: ['argument', 'keyPoint'],
              },
              verdict: {
                type: Type.OBJECT,
                properties: {
                  recommendation: { type: Type.STRING },
                  estimateLabel: { type: Type.STRING },
                  keyNumbers: { type: Type.ARRAY, items: { type: Type.STRING } },
                  assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  risks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  suggestedNextAction: { type: Type.STRING },
                  posterOfferSuggestion: { type: Type.STRING },
                  suggestedProductId: { type: Type.STRING, nullable: true },
                },
                required: [
                  'recommendation',
                  'estimateLabel',
                  'keyNumbers',
                  'assumptions',
                  'risks',
                  'suggestedNextAction',
                  'posterOfferSuggestion',
                ],
              },
            },
            required: ['accountant', 'marketer', 'angryCustomer', 'verdict'],
          },
        },
      });

      const raw = JSON.parse(response.text || '{}') as {
        accountant: { argument: string; keyPoint: string };
        marketer: { argument: string; keyPoint: string };
        angryCustomer: { argument: string; keyPoint: string };
        verdict: BoardroomResult['verdict'];
      };

      if (!raw.accountant || !raw.marketer || !raw.angryCustomer || !raw.verdict) {
        throw new Error('Incomplete boardroom response');
      }

      return {
        question,
        debate: [
          {
            persona: 'accountant',
            name: 'CA Mehta (AI Accountant)',
            role: 'Margins & Cashflow',
            argument: raw.accountant.argument,
            keyPoint: raw.accountant.keyPoint,
          },
          {
            persona: 'marketer',
            name: 'Priya (AI Marketer)',
            role: 'Reach & Footfall',
            argument: raw.marketer.argument,
            keyPoint: raw.marketer.keyPoint,
          },
          {
            persona: 'angryCustomer',
            name: 'Sharma Ji (Tough Customer)',
            role: 'Value & Trust',
            argument: raw.angryCustomer.argument,
            keyPoint: raw.angryCustomer.keyPoint,
          },
        ],
        verdict: raw.verdict,
        usedFallback: false,
      };
    },
    { demoMode, timeoutMs: 25000 }
  );

  if (data) return data;

  const fallback = getFallbackBoardroom(question);
  fallback.fallbackReason = fallbackReason;
  return fallback;
}
