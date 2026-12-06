import { Router } from 'express';
import { dataService } from '../data/dataService.js';
import { analyzeShelfImage } from '../services/shelfScan.js';
import { parseVoiceBill } from '../services/voiceBilling.js';
import { runBoardroomDebate } from '../services/boardroom.js';
import { generatePosters } from '../services/posterStudio.js';
import { scanSupplierInvoice } from '../services/invoiceScan.js';
import { callGeminiWithRetry } from '../services/geminiClient.js';
import { MODELS } from '../config/models.config.js';
import { Type } from '@google/genai';

export const aiRoutes = Router();

aiRoutes.post('/shelf-scan', async (req, res) => {
  try {
    const { imageBase64, mimeType, demoMode } = req.body || {};
    const snapshot = await dataService.getSnapshot();
    const result = await analyzeShelfImage(
      imageBase64,
      mimeType,
      snapshot.products,
      Boolean(demoMode)
    );
    res.json(result);
  } catch (err) {
    console.error('Shelf scan error:', err);
    res.status(500).json({ error: 'Shelf scan failed' });
  }
});

aiRoutes.post('/voice-bill', async (req, res) => {
  try {
    const { audioBase64, mimeType, textFallback, demoMode } = req.body || {};
    const snapshot = await dataService.getSnapshot();
    const result = await parseVoiceBill(
      { audioBase64, mimeType, textFallback, demoMode: Boolean(demoMode) },
      snapshot.products,
      snapshot.customers
    );
    res.json(result);
  } catch (err) {
    console.error('Voice billing error:', err);
    res.status(500).json({ error: 'Voice billing failed' });
  }
});

aiRoutes.post('/boardroom', async (req, res) => {
  try {
    const { question, demoMode } = req.body || {};
    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'Question is required' });
      return;
    }
    const snapshot = await dataService.getSnapshot();
    const result = await runBoardroomDebate(question, snapshot, Boolean(demoMode));
    res.json(result);
  } catch (err) {
    console.error('Boardroom error:', err);
    res.status(500).json({ error: 'AI Boardroom failed' });
  }
});

aiRoutes.post('/poster', async (req, res) => {
  try {
    const {
      productId,
      productName,
      productImageBase64,
      offerText,
      language,
      style,
      variants,
      demoMode,
    } = req.body || {};
    if (!offerText || typeof offerText !== 'string') {
      res.status(400).json({ error: 'Offer text is required' });
      return;
    }
    const snapshot = await dataService.getSnapshot();
    const prod = productId
      ? snapshot.products.find((p) => p.id === productId)
      : undefined;

    const result = await generatePosters(
      {
        productId,
        productName: productName || prod?.name || 'Special Combo',
        productImageBase64: productImageBase64 || prod?.imageUrl,
        offerText,
        language: language || snapshot.shopProfile.language,
        style: style || 'festive',
        variants: variants || 2,
      },
      snapshot.shopProfile.name,
      Boolean(demoMode)
    );
    res.json(result);
  } catch (err) {
    console.error('Poster generation error:', err);
    res.status(500).json({ error: 'Poster generation failed' });
  }
});

aiRoutes.post('/invoice-scan', async (req, res) => {
  try {
    const { imageBase64, mimeType, demoMode } = req.body || {};
    const snapshot = await dataService.getSnapshot();
    const draft = await scanSupplierInvoice(
      imageBase64,
      mimeType,
      snapshot.products,
      snapshot.invoices || [],
      Boolean(demoMode)
    );
    res.json(draft);
  } catch (err) {
    console.error('Invoice scan error:', err);
    res.status(500).json({ error: 'Invoice scan failed' });
  }
});

aiRoutes.post('/expiry-read', async (req, res) => {
  try {
    const { imageBase64, mimeType, demoMode } = req.body || {};
    const { data, fallbackReason } = await callGeminiWithRetry<{
      expiryDate: string;
      batchNumber: string;
    }>(
      async (ai) => {
        if (!imageBase64) throw new Error('No photo uploaded');
        const clean = imageBase64.replace(/^data:[^;]+;base64,/, '');
        const response = await ai.models.generateContent({
          model: MODELS.VISION,
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: mimeType || 'image/jpeg', data: clean } },
                {
                  text: 'Read the Expiry Date (YYYY-MM-DD) and Batch / Lot Number from this product package photo.',
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                expiryDate: { type: Type.STRING },
                batchNumber: { type: Type.STRING },
              },
              required: ['expiryDate', 'batchNumber'],
            },
          },
        });
        return JSON.parse(response.text || '{}');
      },
      { demoMode: Boolean(demoMode), timeoutMs: 20000 }
    );

    if (data?.expiryDate) {
      res.json({ ...data, usedFallback: false });
      return;
    }

    const inFiveDays = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    res.json({
      expiryDate: inFiveDays,
      batchNumber: 'B-2026-EXP',
      usedFallback: true,
      fallbackReason,
    });
  } catch (err) {
    console.error('Expiry photo read error:', err);
    res.status(500).json({ error: 'Failed to read expiry from photo' });
  }
});
