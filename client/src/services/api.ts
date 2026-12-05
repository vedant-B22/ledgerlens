import type {
  BoardroomResult,
  BriefingResult,
  HealthScoreResult,
  MatchedBill,
  PaymentStatus,
  PosterRequest,
  PosterResult,
  Sale,
  SaleItem,
  ShelfScanItem,
  ShopSnapshot,
  VoiceBillParse,
} from '@biztwin/shared';

export interface SnapshotResponse extends ShopSnapshot {
  health: HealthScoreResult;
  storageMode: 'firebase' | 'local';
}

export interface HealthBriefingResponse {
  health: HealthScoreResult;
  briefing: BriefingResult | null;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const api = {
  getSnapshot: () => requestJson<SnapshotResponse>('/api/data/snapshot'),

  resetDemoData: () =>
    requestJson<SnapshotResponse>('/api/data/reset', { method: 'POST' }),

  getHealthAndBriefing: (demoMode: boolean) =>
    requestJson<HealthBriefingResponse>(
      `/api/health-score?demoMode=${demoMode ? 'true' : 'false'}`
    ),

  updateStockBatch: (updates: Array<{ productId: string; newStock: number }>) =>
    requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
      '/api/data/products/stock',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      }
    ),

  createSale: (payload: {
    items: SaleItem[];
    paymentStatus: PaymentStatus;
    customerId: string | null;
    customerName?: string | null;
  }) =>
    requestJson<{ sale: Sale; snapshot: ShopSnapshot; health: HealthScoreResult }>(
      '/api/data/sales',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    ),

  settleDue: (customerId: string, amount: number) =>
    requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
      `/api/data/customers/${customerId}/settle`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      }
    ),

  addReview: (rating: number, text: string, source = 'Walk-in') =>
    requestJson<{ snapshot: ShopSnapshot; health: HealthScoreResult }>(
      '/api/data/reviews',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, text, source }),
      }
    ),

  shelfScan: (payload: {
    imageBase64?: string;
    mimeType?: string;
    demoMode: boolean;
  }) =>
    requestJson<{
      items: ShelfScanItem[];
      usedFallback?: boolean;
      fallbackReason?: string;
    }>('/api/ai/shelf-scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  voiceBill: (payload: {
    audioBase64?: string;
    mimeType?: string;
    textFallback?: string;
    demoMode: boolean;
  }) =>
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

  boardroom: (question: string, demoMode: boolean) =>
    requestJson<BoardroomResult>('/api/ai/boardroom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, demoMode }),
    }),

  generatePoster: (payload: PosterRequest & { demoMode: boolean }) =>
    requestJson<PosterResult>('/api/ai/poster', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
