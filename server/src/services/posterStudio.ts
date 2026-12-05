import type { PosterRequest, PosterResult, PosterVariant } from '@biztwin/shared';
import { MODELS } from '../config/models.config.js';
import { callGeminiWithRetry } from './geminiClient.js';
import { makePosterSvgVariant } from './fallbackData.js';

export async function generatePosters(
  req: PosterRequest,
  shopName: string,
  demoMode = false
): Promise<PosterResult> {
  const count = Math.max(2, Math.min(3, req.variants || 2));
  const title = req.productName || 'Weekend Special';

  const { data, fallbackReason } = await callGeminiWithRetry<PosterVariant[]>(
    async (ai) => {
      const variants: PosterVariant[] = [];

      for (let i = 0; i < count; i++) {
        const prompt = `Create a vibrant, clean WhatsApp-ready retail promotional poster (square 1:1) for an Indian neighborhood kirana shop named "${shopName}".
Product / Theme: ${title}
Offer headline: "${req.offerText}"
Language: ${req.language}
Visual Style: ${req.style} (Variant ${i + 1} of ${count} — make the layout distinct).
Include clear readable text for the offer, ₹ symbol if prices/discounts are shown, and a warm welcoming shop feel.`;

        const parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        > = [];

        if (
          req.productImageBase64 &&
          !req.productImageBase64.startsWith('data:image/svg+xml')
        ) {
          const clean = req.productImageBase64.replace(/^data:[^;]+;base64,/, '');
          const mimeMatch = req.productImageBase64.match(/^data:([^;]+);base64,/);
          parts.push({
            inlineData: {
              mimeType: mimeMatch ? mimeMatch[1] : 'image/png',
              data: clean,
            },
          });
        }
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
          model: MODELS.IMAGE,
          contents: [{ role: 'user', parts }],
          config: {
            responseModalities: ['IMAGE'],
          },
        });

        const candidateParts = response.candidates?.[0]?.content?.parts || [];
        const imgPart = candidateParts.find((p) => p.inlineData?.data);
        if (!imgPart?.inlineData?.data) {
          throw new Error('Image model returned no image data');
        }

        const mime = imgPart.inlineData.mimeType || 'image/png';
        variants.push({
          id: `poster-${i}-${Date.now()}`,
          imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
          caption: `${title} — ${req.offerText}`,
        });
      }

      return variants;
    },
    { demoMode, timeoutMs: 45000 }
  );

  if (data && data.length > 0) {
    return { variants: data, usedFallback: false };
  }

  const fallbackVariants: PosterVariant[] = Array.from({ length: count }, (_, i) =>
    makePosterSvgVariant(title, req.offerText, req.style, req.language, i)
  );

  return {
    variants: fallbackVariants,
    usedFallback: true,
    fallbackReason,
  };
}
