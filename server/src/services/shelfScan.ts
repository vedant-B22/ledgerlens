import { Type } from '@google/genai';
import type { Product, ShelfScanItem } from '@biztwin/shared';
import { MODELS } from '../config/models.config.js';
import { callGeminiWithRetry } from './geminiClient.js';
import { getFallbackShelfScan } from './fallbackData.js';

export async function analyzeShelfImage(
  imageBase64: string | undefined,
  mimeType: string | undefined,
  products: Product[],
  demoMode = false
): Promise<{
  items: ShelfScanItem[];
  usedFallback?: boolean;
  fallbackReason?: string;
}> {
  const catalogSummary = products
    .map((p) => `${p.id}: ${p.name} (${p.category})`)
    .join('\n');

  const prompt = `You are a kirana store shelf-counting assistant.
Inspect the shelf image and identify visible retail products and their estimated count on the shelf.
Match each item to the closest product ID from this store catalog if possible, otherwise set matchedProductId to null.

Store Catalog:
${catalogSummary}

Return a JSON array of objects with: name, estimatedCount (integer >= 0), confidence (0 to 1), matchedProductId (string or null).`;

  const { data, fallbackReason } = await callGeminiWithRetry<ShelfScanItem[]>(
    async (ai) => {
      if (!imageBase64) {
        throw new Error('No image uploaded');
      }
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      const response = await ai.models.generateContent({
        model: MODELS.VISION,
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || 'image/jpeg',
                  data: cleanBase64,
                },
              },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                estimatedCount: { type: Type.INTEGER },
                confidence: { type: Type.NUMBER },
                matchedProductId: { type: Type.STRING, nullable: true },
              },
              required: ['name', 'estimatedCount', 'confidence'],
            },
          },
        },
      });

      const parsed = JSON.parse(response.text || '[]') as ShelfScanItem[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('No shelf items detected');
      }
      return parsed.map((item) => ({
        name: item.name,
        estimatedCount: Math.max(0, Math.round(Number(item.estimatedCount) || 0)),
        confidence: Math.max(0, Math.min(1, Number(item.confidence) || 0.8)),
        matchedProductId: item.matchedProductId || null,
      }));
    },
    { demoMode, timeoutMs: 25000 }
  );

  if (data) {
    return { items: data, usedFallback: false };
  }

  return {
    items: getFallbackShelfScan(products),
    usedFallback: true,
    fallbackReason,
  };
}
