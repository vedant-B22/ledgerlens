import type {
  BoardroomResult,
  BriefingResult,
  HealthScoreResult,
  InvoiceLineItem,
  InvoiceScanDraft,
  MatchedBill,
  PaymentStatus,
  PosterRequest,
  PosterResult,
  Sale,
  SaleItem,
  ShelfScanItem,
  ShopSnapshot,
  SupplierInvoice,
  VoiceBillParse,
} from '@biztwin/shared';
import { standaloneStore } from '../utils/clientFallbackStore';

export interface SnapshotResponse extends ShopSnapshot {
  health: HealthScoreResult;
  storageMode: 'firebase' | 'local';
}

export interface HealthBriefingResponse {
  health: HealthScoreResult;
  briefing: BriefingResult | null;
}

class ApiNotFoundError extends Error {}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (res.status === 404) {
    throw new ApiNotFoundError('API route not found');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

async function withStandaloneFallback<T>(fn: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return fallback();
    }
    throw err;
  }
}

export const api = {
  getSnapshot: () =>
    withStandaloneFallback(
      () => requestJson<SnapshotResponse>('/api/data/snapshot'),
      () => standaloneStore.getSnapshot()
    ),

  resetDemoData: () =>
    withStandaloneFallback(
      () => requestJson<SnapshotResponse>('/api/data/reset', { method: 'POST' }),
      () => standaloneStore.reset()
    ),

  getHealthAndBriefing: (demoMode: boolean) =>
    withStandaloneFallback(
      () =>
        requestJson<HealthBriefingResponse>(
          `/api/health-score?demoMode=${demoMode ? 'true' : 'false'}`
        ),
      () => standaloneStore.getHealthAndBriefing()
    ),

  updateStockBatch: (updates: Array<{ productId: string; newStock: number }>) =>
    withStandaloneFallback(
      () =>
        requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
          '/api/data/products/stock',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ updates }),
          }
        ),
      () => standaloneStore.updateStockBatch(updates)
    ),

  createSale: (payload: {
    items: SaleItem[];
    paymentStatus: PaymentStatus;
    customerId: string | null;
    customerName?: string | null;
  }) =>
    withStandaloneFallback(
      () =>
        requestJson<{ sale: Sale; snapshot: ShopSnapshot; health: HealthScoreResult }>(
          '/api/data/sales',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        ),
      () => standaloneStore.createSale(payload)
    ),

  settleDue: (customerId: string, amount: number) =>
    withStandaloneFallback(
      () =>
        requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
          `/api/data/customers/${customerId}/settle`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount }),
          }
        ),
      () => standaloneStore.settleDue(customerId, amount)
    ),

  addReview: (rating: number, text: string, source = 'Walk-in') =>
    withStandaloneFallback(
      () =>
        requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
          '/api/data/reviews',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating, text, source }),
          }
        ),
      () => standaloneStore.addReview(rating, text, source)
    ),

  shelfScan: (payload: {
    imageBase64?: string;
    mimeType?: string;
    demoMode: boolean;
  }) =>
    withStandaloneFallback(
      () =>
        requestJson<{
          items: ShelfScanItem[];
          usedFallback?: boolean;
          fallbackReason?: string;
        }>('/api/ai/shelf-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      () => standaloneStore.shelfScan()
    ),

  voiceBill: (payload: {
    audioBase64?: string;
    mimeType?: string;
    textFallback?: string;
    demoMode: boolean;
  }) =>
    withStandaloneFallback(
      () =>
        requestJson<{
          parsed: VoiceBillParse;
          matchedBill: MatchedBill;
          usedFallback?: boolean;
          fallbackReason?: string;
        }>('/api/ai/voice-bill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      () => standaloneStore.voiceBill(payload.textFallback)
    ),

  boardroom: (question: string, demoMode: boolean) =>
    withStandaloneFallback(
      () =>
        requestJson<BoardroomResult>('/api/ai/boardroom', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, demoMode }),
        }),
      () => standaloneStore.boardroom(question)
    ),

  generatePoster: (payload: PosterRequest & { demoMode: boolean }) =>
    withStandaloneFallback(
      () =>
        requestJson<PosterResult>('/api/ai/poster', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      () => standaloneStore.generatePoster(payload)
    ),

  invoiceScan: (payload: {
    imageBase64?: string;
    mimeType?: string;
    demoMode: boolean;
  }) =>
    withStandaloneFallback(
      () =>
        requestJson<InvoiceScanDraft>('/api/ai/invoice-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      () => standaloneStore.invoiceScan()
    ),

  confirmInvoice: (payload: {
    supplierName: string;
    invoiceNumber: string;
    invoiceDate: string;
    items: InvoiceLineItem[];
    subtotal: number;
    taxTotal: number;
    total: number;
  }) =>
    withStandaloneFallback(
      () =>
        requestJson<{
          invoice: SupplierInvoice;
          snapshot: ShopSnapshot;
          health: HealthScoreResult;
        }>('/api/data/invoices/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      () => standaloneStore.confirmInvoice(payload)
    ),

  setPriceAlertThreshold: (pct: number) =>
    withStandaloneFallback(
      () =>
        requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
          '/api/data/price-watch/threshold',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pct }),
          }
        ),
      () => standaloneStore.setPriceAlertThreshold(pct)
    ),

  updateProductExpiry: (
    productId: string,
    patch: { expiryDate?: string | null; batchNumber?: string | null; removedFromSale?: boolean }
  ) =>
    withStandaloneFallback(
      () =>
        requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
          `/api/data/products/${productId}/expiry`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
          }
        ),
      () => standaloneStore.updateProductExpiry(productId, patch)
    ),

  readExpiryPhoto: (payload: {
    imageBase64?: string;
    mimeType?: string;
    demoMode: boolean;
  }) =>
    withStandaloneFallback(
      () =>
        requestJson<{
          expiryDate: string;
          batchNumber: string;
          usedFallback?: boolean;
          fallbackReason?: string;
        }>('/api/ai/expiry-read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      () => ({
        expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        batchNumber: 'B-2026-EXP',
        usedFallback: true,
        fallbackReason: 'Standalone browser mode.',
      })
    ),

  recordCustomerLedger: (
    customerId: string,
    payload: { type: 'credit' | 'payment'; amount: number; dueDate?: string | null; note?: string }
  ) =>
    withStandaloneFallback(
      () =>
        requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
          `/api/data/customers/${customerId}/ledger`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        ),
      () => standaloneStore.recordCustomerLedger(customerId, payload)
    ),
};
