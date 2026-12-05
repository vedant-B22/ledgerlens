import { Type } from '@google/genai';
import type { BriefingResult, HealthScoreResult, ShopSnapshot } from '@biztwin/shared';
import { MODELS } from '../config/models.config.js';
import { callGeminiWithRetry } from './geminiClient.js';
import { getFallbackBriefing } from './fallbackData.js';

export async function generateMorningBriefing(
  snapshot: ShopSnapshot,
  health: HealthScoreResult,
  demoMode = false
): Promise<BriefingResult> {
  const lowStockNames = snapshot.products
    .filter((p) => p.stock <= p.reorderLevel)
    .map((p) => `${p.name} (stock: ${p.stock}, reorder: ${p.reorderLevel})`)
    .slice(0, 8);

  const topDues = snapshot.customers
    .filter((c) => c.dueAmount > 0)
    .sort((a, b) => b.dueAmount - a.dueAmount)
    .slice(0, 4)
    .map((c) => `${c.name}: ₹${c.dueAmount} (since ${c.dueSince || 'recent'})`);

  const prompt = `You are Ledgerlens, a friendly AI advisor for ${snapshot.shopProfile.name} (${snapshot.shopProfile.type} in ${snapshot.shopProfile.city}).
Language preference: ${snapshot.shopProfile.language}. Use simple, warm, jargon-free language (mix simple English and Hinglish if Hinglish is preferred). Currency is ₹.

Current Business Health Score: ${health.overall}/100 (${health.status}).
Sub-scores:
${health.subScores.map((s) => `- ${s.label}: ${s.score}/100 — ${s.reason}`).join('\n')}

Low/Out of stock items: ${lowStockNames.join(', ') || 'None'}
Top pending dues: ${topDues.join(', ') || 'None'}

Write:
1. "explanation": A 2-sentence plain-language summary of how the shop is doing today.
2. "topThreeActions": Exactly 3 concrete, practical things the shop owner should do today, each with a short title, a 1-sentence reason, and targetZone ("see" for shelf/stock, "talk" for billing, "predict" for boardroom decisions, "grow" for posters/offers, "control" for dues/inventory).`;

  const { data, fallbackReason } = await callGeminiWithRetry<BriefingResult>(
    async (ai) => {
      const response = await ai.models.generateContent({
        model: MODELS.BRIEFING,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              explanation: { type: Type.STRING },
              topThreeActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    targetZone: {
                      type: Type.STRING,
                      enum: ['see', 'talk', 'predict', 'grow', 'control'],
                    },
                  },
                  required: ['title', 'reason', 'targetZone'],
                },
              },
            },
            required: ['explanation', 'topThreeActions'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as BriefingResult;
      if (!parsed.explanation || !Array.isArray(parsed.topThreeActions)) {
        throw new Error('Invalid briefing JSON from Gemini');
      }
      return {
        explanation: parsed.explanation,
        topThreeActions: parsed.topThreeActions.slice(0, 3),
        usedFallback: false,
      };
    },
    { demoMode, timeoutMs: 18000 }
  );

  if (data) return data;

  const fallback = getFallbackBriefing(health);
  fallback.fallbackReason = fallbackReason;
  return fallback;
}
