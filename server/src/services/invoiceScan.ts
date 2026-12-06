import { Type } from '@google/genai';
import {
  findBestProductMatch,
  type InvoiceLineItem,
  type InvoiceScanDraft,
  type Product,
  type SupplierInvoice,
} from '@biztwin/shared';
import { MODELS } from '../config/models.config.js';
import { callGeminiWithRetry } from './geminiClient.js';

function getFallbackInvoiceDraft(products: Product[]): InvoiceScanDraft {
  const oil = products.find((p) => p.id === 'p07');
  const atta = products.find((p) => p.id === 'p05');
  const maggi = products.find((p) => p.id === 'p01');

  const items: InvoiceLineItem[] = [
    {
      rawName: 'Fortune Sunlite Refined Oil 1L',
      productId: oil?.id || null,
      productName: oil?.name || 'Fortune Sunlite Oil 1L',
      unit: '1L',
      qty: 10,
      rate: 136,
      taxPct: 5,
      lineTotal: 1428,
      uncertain: false,
    },
    {
      rawName: 'Aashirvaad Chakki Atta 5kg',
      productId: atta?.id || null,
      productName: atta?.name || 'Aashirvaad Shudh Chakki Atta 5kg',
      unit: '5kg',
      qty: 6,
      rate: 222,
      taxPct: 5,
      lineTotal: 1398.6,
      uncertain: true,
    },
    {
      rawName: 'Maggi Noodles 70g Pack',
      productId: maggi?.id || null,
      productName: maggi?.name || 'Maggi 2-Minute Noodles 70g',
      unit: '70g',
      qty: 24,
      rate: 11.5,
      taxPct: 12,
      lineTotal: 309.12,
      uncertain: false,
    },
  ];

  const subtotal = 10 * 136 + 6 * 222 + 24 * 11.5;
  const taxTotal = Math.round((3135.72 - subtotal) * 100) / 100;
  const computedTotal = Math.round((subtotal + taxTotal) * 100) / 100;
  // Intentional slight mismatch on sample bill so user sees mismatch highlighting
  const printedTotal = 3150;

  return {
    supplierName: 'Mahaveer Wholesale Distributors',
    invoiceNumber: 'MWD-2026-1099',
    invoiceDate: new Date().toISOString().slice(0, 10),
    items,
    subtotal: Math.round(subtotal * 100) / 100,
    taxTotal,
    total: printedTotal,
    computedTotal,
    totalMismatch: Math.abs(computedTotal - printedTotal) > 1,
    duplicateWarning: null,
    usedFallback: true,
  };
}

export function detectDuplicateInvoice(
  draft: { supplierName: string; invoiceNumber: string; invoiceDate: string; total: number },
  existingInvoices: SupplierInvoice[]
): string | null {
  const normSupplier = draft.supplierName.trim().toLowerCase();
  const normInv = draft.invoiceNumber.trim().toLowerCase();

  for (const inv of existingInvoices) {
    if (
      normInv &&
      inv.invoiceNumber.trim().toLowerCase() === normInv &&
      inv.supplierName.trim().toLowerCase() === normSupplier
    ) {
      return `Possible duplicate: Invoice #${inv.invoiceNumber} from ${inv.supplierName} was already confirmed on ${inv.invoiceDate}.`;
    }
    if (
      inv.supplierName.trim().toLowerCase() === normSupplier &&
      inv.invoiceDate === draft.invoiceDate &&
      Math.abs(inv.total - draft.total) < 1
    ) {
      return `Possible duplicate: Same supplier, date (${inv.invoiceDate}), and total (₹${inv.total}) already exists.`;
    }
  }
  return null;
}

export async function scanSupplierInvoice(
  imageBase64: string | undefined,
  mimeType: string | undefined,
  products: Product[],
  existingInvoices: SupplierInvoice[],
  demoMode = false
): Promise<InvoiceScanDraft> {
  const catalogNames = products.map((p) => `${p.id}: ${p.name} (${p.unit || ''})`).join('\n');

  const prompt = `You are a supplier invoice OCR and extraction assistant for an Indian kirana store.
Extract from this supplier bill image:
- supplierName (string)
- invoiceNumber (string)
- invoiceDate (YYYY-MM-DD)
- items: array of { rawName, unit, qty, rate, taxPct, lineTotal, uncertain (boolean if blurry/hard to read) }
- subtotal (number)
- taxTotal (number)
- total (number printed on bill)

Store catalog for reference:
${catalogNames}`;

  const { data, fallbackReason } = await callGeminiWithRetry<{
    supplierName: string;
    invoiceNumber: string;
    invoiceDate: string;
    items: Array<{
      rawName: string;
      unit?: string;
      qty: number;
      rate: number;
      taxPct?: number;
      lineTotal?: number;
      uncertain?: boolean;
    }>;
    subtotal?: number;
    taxTotal?: number;
    total: number;
  }>(
    async (ai) => {
      if (!imageBase64) throw new Error('No invoice image uploaded');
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
            type: Type.OBJECT,
            properties: {
              supplierName: { type: Type.STRING },
              invoiceNumber: { type: Type.STRING },
              invoiceDate: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    rawName: { type: Type.STRING },
                    unit: { type: Type.STRING },
                    qty: { type: Type.NUMBER },
                    rate: { type: Type.NUMBER },
                    taxPct: { type: Type.NUMBER },
                    lineTotal: { type: Type.NUMBER },
                    uncertain: { type: Type.BOOLEAN },
                  },
                  required: ['rawName', 'qty', 'rate'],
                },
              },
              subtotal: { type: Type.NUMBER },
              taxTotal: { type: Type.NUMBER },
              total: { type: Type.NUMBER },
            },
            required: ['supplierName', 'invoiceNumber', 'invoiceDate', 'items', 'total'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
        throw new Error('No items extracted from invoice');
      }
      return parsed;
    },
    { demoMode, timeoutMs: 28000 }
  );

  if (!data) {
    const fallback = getFallbackInvoiceDraft(products);
    fallback.duplicateWarning = detectDuplicateInvoice(fallback, existingInvoices);
    fallback.fallbackReason = fallbackReason;
    return fallback;
  }

  const mappedItems: InvoiceLineItem[] = data.items.map((item) => {
    const match = findBestProductMatch(item.rawName, products, 0.35);
    const qty = Math.max(1, Number(item.qty) || 1);
    const rate = Math.max(0, Number(item.rate) || 0);
    const taxPct = Math.max(0, Number(item.taxPct) || 0);
    const computedLine = Math.round(qty * rate * (1 + taxPct / 100) * 100) / 100;
    const lineTotal = item.lineTotal ? Number(item.lineTotal) : computedLine;
    return {
      rawName: item.rawName,
      productId: match.product?.id || null,
      productName: match.product?.name || item.rawName,
      unit: item.unit || match.product?.unit || 'unit',
      qty,
      rate,
      taxPct,
      lineTotal,
      uncertain: Boolean(item.uncertain) || !match.product,
    };
  });

  const subtotal =
    data.subtotal ??
    Math.round(mappedItems.reduce((s, i) => s + i.qty * i.rate, 0) * 100) / 100;
  const computedTotal =
    Math.round(mappedItems.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
  const taxTotal =
    data.taxTotal ?? Math.round((computedTotal - subtotal) * 100) / 100;
  const printedTotal = Number(data.total) || computedTotal;
  const totalMismatch = Math.abs(computedTotal - printedTotal) > 1;

  const draft: InvoiceScanDraft = {
    supplierName: data.supplierName || 'Unknown Supplier',
    invoiceNumber: data.invoiceNumber || `INV-${Date.now().toString().slice(-4)}`,
    invoiceDate: data.invoiceDate || new Date().toISOString().slice(0, 10),
    items: mappedItems,
    subtotal,
    taxTotal,
    total: printedTotal,
    computedTotal,
    totalMismatch,
    duplicateWarning: null,
    usedFallback: false,
  };

  draft.duplicateWarning = detectDuplicateInvoice(draft, existingInvoices);
  return draft;
}
