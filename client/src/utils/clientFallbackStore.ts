import {
  buildMatchedBill,
  calculateHealthScore,
  type BoardroomResult,
  type BriefingResult,
  type HealthScoreResult,
  type InvoiceLineItem,
  type InvoiceScanDraft,
  type PaymentStatus,
  type PosterRequest,
  type PosterResult,
  type Product,
  type Sale,
  type SaleItem,
  type ShelfScanItem,
  type ShopSnapshot,
  type SupplierInvoice,
  type VoiceBillParse,
} from '@biztwin/shared';

const STORAGE_KEY = 'ledgerlens_standalone_snapshot_v1';

function createStandaloneSeed(): ShopSnapshot {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const isoAgo = (d: number) => new Date(now - d * day).toISOString();
  const isoAhead = (d: number) => new Date(now + d * day).toISOString().slice(0, 10);

  const products: Product[] = [
    { id: 'p01', name: 'Maggi 2-Minute Noodles 70g', category: 'Snacks & Noodles', unit: '70g', price: 14, cost: 11, stock: 34, reorderLevel: 15, expiryDate: isoAhead(95), batchNumber: 'MG-2411' },
    { id: 'p02', name: 'Parle-G Gold Biscuits 100g', category: 'Biscuits', unit: '100g', price: 10, cost: 8, stock: 42, reorderLevel: 15, expiryDate: isoAhead(22), batchNumber: 'PG-0892' },
    { id: 'p03', name: 'Amul Taaza Toned Milk 500ml', category: 'Dairy', unit: '500ml', price: 27, cost: 24, stock: 6, reorderLevel: 12, expiryDate: isoAhead(2), batchNumber: 'AM-1204' },
    { id: 'p04', name: 'Amul Butter 100g', category: 'Dairy', unit: '100g', price: 58, cost: 51, stock: 14, reorderLevel: 6, expiryDate: isoAhead(18), batchNumber: 'AB-4410' },
    { id: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', category: 'Staples', unit: '5kg', price: 245, cost: 215, stock: 9, reorderLevel: 5, expiryDate: isoAhead(60), batchNumber: 'AA-7712' },
    { id: 'p06', name: 'Tata Salt 1kg', category: 'Staples', unit: '1kg', price: 28, cost: 23, stock: 26, reorderLevel: 10 },
    { id: 'p07', name: 'Fortune Sunlite Oil 1L', category: 'Oils', unit: '1L', price: 145, cost: 128, stock: 7, reorderLevel: 8, expiryDate: isoAhead(120), batchNumber: 'FO-9910' },
    { id: 'p08', name: 'India Gate Basmati Rice 1kg', category: 'Staples', unit: '1kg', price: 115, cost: 95, stock: 16, reorderLevel: 6 },
    { id: 'p09', name: 'Toor Dal 1kg', category: 'Staples', unit: '1kg', price: 165, cost: 142, stock: 11, reorderLevel: 6 },
    { id: 'p14', name: 'Haldiram Aloo Bhujia 200g', category: 'Snacks & Noodles', unit: '200g', price: 52, cost: 41, stock: 18, reorderLevel: 8, expiryDate: isoAhead(5), batchNumber: 'HB-5501' },
    { id: 'p15', name: 'Lays Classic Salted 50g', category: 'Snacks & Noodles', unit: '50g', price: 20, cost: 16, stock: 4, reorderLevel: 10 },
    { id: 'p27', name: 'Amul Dahi Cup 200g', category: 'Dairy', unit: '200g', price: 25, cost: 21, stock: 10, reorderLevel: 6, expiryDate: isoAhead(-1), batchNumber: 'AD-1198' },
    { id: 'p28', name: 'Brown Bread 400g', category: 'Dairy', unit: '400g', price: 45, cost: 36, stock: 0, reorderLevel: 6 },
  ];

  const customers = [
    { id: 'c01', name: 'Ramesh Verma', phone: '9829011223', dueAmount: 640, dueSince: isoAgo(9).slice(0, 10), dueDate: isoAhead(2) },
    { id: 'c02', name: 'Sunita Sharma', phone: '9829044556', dueAmount: 420, dueSince: isoAgo(5).slice(0, 10), dueDate: isoAhead(5) },
    { id: 'c03', name: 'Mahesh Choudhary', phone: '9828177889', dueAmount: 1150, dueSince: isoAgo(16).slice(0, 10), dueDate: isoAhead(-2) },
  ];

  const sales: Sale[] = [
    { id: 's01', items: [{ productId: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', qty: 4, price: 245, total: 980 }], total: 1415, paymentStatus: 'upi', customerId: null, createdAt: isoAgo(1) },
    { id: 's02', items: [{ productId: 'p01', name: 'Maggi 2-Minute Noodles 70g', qty: 8, price: 14, total: 112 }], total: 274, paymentStatus: 'cash', customerId: null, createdAt: isoAgo(2) },
    { id: 's03', items: [{ productId: 'p08', name: 'India Gate Basmati Rice 1kg', qty: 5, price: 115, total: 575 }], total: 1235, paymentStatus: 'upi', customerId: null, createdAt: isoAgo(9) },
  ];

  const reviews = [
    { id: 'r01', rating: 5, text: 'Fresh Amul milk every morning at 7 AM, very polite uncle.', source: 'Google', date: isoAgo(1).slice(0, 10) },
    { id: 'r02', rating: 4, text: 'Good stock of daily staples.', source: 'Google', date: isoAgo(3).slice(0, 10) },
    { id: 'r03', rating: 2, text: 'Brown bread was out of stock this week.', source: 'WhatsApp', date: isoAgo(4).slice(0, 10) },
  ];

  const purchaseRates = [
    { id: 'pr-01', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', supplierName: 'Mahaveer Wholesale Distributors', rate: 114, invoiceId: 'inv-old', date: isoAgo(25).slice(0, 10), isSample: true },
    { id: 'pr-02', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', supplierName: 'Mahaveer Wholesale Distributors', rate: 134, invoiceId: 'inv-new', date: isoAgo(2).slice(0, 10), isSample: true },
    { id: 'pr-03', productId: 'p09', productName: 'Toor Dal 1kg', unit: '1kg', supplierName: 'Jaipur Agro Traders', rate: 128, invoiceId: 'inv-old-2', date: isoAgo(18).slice(0, 10), isSample: true },
    { id: 'pr-04', productId: 'p09', productName: 'Toor Dal 1kg', unit: '1kg', supplierName: 'Jaipur Agro Traders', rate: 146, invoiceId: 'inv-new-2', date: isoAgo(1).slice(0, 10), isSample: true },
  ];

  return {
    shopProfile: {
      name: 'Gupta Kirana & General Store',
      type: 'Kirana & Daily Needs',
      city: 'Jaipur',
      language: 'Hinglish',
    },
    products,
    sales,
    customers,
    reviews,
    invoices: [],
    purchaseRates,
    priceAlertThresholdPct: 10,
  };
}

function loadSnapshot(): ShopSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as ShopSnapshot;
  } catch {
    // ignore
  }
  const seeded = createStandaloneSeed();
  saveSnapshot(seeded);
  return seeded;
}

function saveSnapshot(snap: ShopSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
  } catch {
    // ignore
  }
}

function withHealth(snap: ShopSnapshot): { snapshot: ShopSnapshot; health: HealthScoreResult } {
  return {
    snapshot: snap,
    health: calculateHealthScore(snap.products, snap.sales, snap.customers, snap.reviews),
  };
}

export const standaloneStore = {
  getSnapshot() {
    const snap = loadSnapshot();
    return {
      ...snap,
      health: calculateHealthScore(snap.products, snap.sales, snap.customers, snap.reviews),
      storageMode: 'local' as const,
    };
  },

  reset() {
    const seeded = createStandaloneSeed();
    saveSnapshot(seeded);
    return {
      ...seeded,
      health: calculateHealthScore(seeded.products, seeded.sales, seeded.customers, seeded.reviews),
      storageMode: 'local' as const,
    };
  },

  getHealthAndBriefing(): { health: HealthScoreResult; briefing: BriefingResult } {
    const snap = loadSnapshot();
    const health = calculateHealthScore(snap.products, snap.sales, snap.customers, snap.reviews);
    return {
      health,
      briefing: {
        explanation: `Static Frontend Mode: Health Score is ${health.overall}/100. Connect your Express backend URL for live Gemini AI calls.`,
        topThreeActions: [
          { title: 'Restock low-stock items', reason: 'Amul Milk & Brown Bread are running low.', targetZone: 'see' },
          { title: 'Follow up on pending dues', reason: `₹${health.metrics.totalDues} udhaar pending across customers.`, targetZone: 'control' },
          { title: 'Test a weekend combo offer', reason: 'Use AI Boardroom to check margins first.', targetZone: 'predict' },
        ],
        usedFallback: true,
        fallbackReason: 'Backend /api not connected on static Vercel host — running in standalone browser demo mode.',
      },
    };
  },

  updateStockBatch(updates: Array<{ productId: string; newStock: number }>) {
    const snap = loadSnapshot();
    for (const u of updates) {
      const p = snap.products.find((x) => x.id === u.productId);
      if (p) p.stock = Math.max(0, Math.round(u.newStock));
    }
    saveSnapshot(snap);
    return withHealth(snap);
  },

  createSale(payload: { items: SaleItem[]; paymentStatus: PaymentStatus; customerId: string | null; customerName?: string | null }) {
    const snap = loadSnapshot();
    const total = payload.items.reduce((s, i) => s + i.total, 0);
    const sale: Sale = {
      id: `s${Date.now()}`,
      items: payload.items,
      total,
      paymentStatus: payload.paymentStatus,
      customerId: payload.customerId,
      customerName: payload.customerName || null,
      createdAt: new Date().toISOString(),
    };
    for (const item of payload.items) {
      const p = snap.products.find((x) => x.id === item.productId);
      if (p) p.stock = Math.max(0, p.stock - item.qty);
    }
    if (payload.paymentStatus === 'credit' && payload.customerId) {
      const c = snap.customers.find((x) => x.id === payload.customerId);
      if (c) c.dueAmount += total;
    }
    snap.sales.unshift(sale);
    saveSnapshot(snap);
    return { sale, ...withHealth(snap) };
  },

  settleDue(customerId: string, amount: number) {
    const snap = loadSnapshot();
    const c = snap.customers.find((x) => x.id === customerId);
    if (c) c.dueAmount = Math.max(0, c.dueAmount - amount);
    saveSnapshot(snap);
    return withHealth(snap);
  },

  addReview(rating: number, text: string, source = 'Walk-in') {
    const snap = loadSnapshot();
    snap.reviews.unshift({ id: `r${Date.now()}`, rating, text, source, date: new Date().toISOString().slice(0, 10) });
    saveSnapshot(snap);
    return withHealth(snap);
  },

  shelfScan(): { items: ShelfScanItem[]; usedFallback: boolean; fallbackReason: string } {
    const snap = loadSnapshot();
    return {
      items: [
        { name: 'Maggi 2-Minute Noodles 70g', estimatedCount: 18, confidence: 0.94, matchedProductId: snap.products[0]?.id || null },
        { name: 'Parle-G Gold Biscuits 100g', estimatedCount: 24, confidence: 0.91, matchedProductId: snap.products[1]?.id || null },
        { name: 'Amul Taaza Toned Milk 500ml', estimatedCount: 5, confidence: 0.88, matchedProductId: snap.products[2]?.id || null },
      ],
      usedFallback: true,
      fallbackReason: 'Standalone browser mode (connect backend /api for live Gemini Vision).',
    };
  },

  voiceBill(textFallback?: string) {
    const snap = loadSnapshot();
    const parsed: VoiceBillParse = {
      items: [{ name: 'Maggi', qty: 2 }, { name: 'Parle-G', qty: 1 }, { name: 'Amul milk', qty: 1 }],
      customerName: 'Ramesh',
      paymentType: 'credit',
      transcript: textFallback || '2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar',
    };
    return {
      parsed,
      matchedBill: buildMatchedBill(parsed, snap.products, snap.customers),
      usedFallback: true,
      fallbackReason: 'Standalone browser mode (connect backend /api for live Gemini Audio).',
    };
  },

  boardroom(question: string): BoardroomResult {
    return {
      question,
      debate: [
        { persona: 'accountant', name: 'CA Mehta (AI Accountant)', role: 'Margins & Cashflow', argument: 'Avoid flat 20% discounts on low-margin staples. Bundle snacks & tea on ₹499+ bills.', keyPoint: 'Protect staple margins.' },
        { persona: 'marketer', name: 'Priya (AI Marketer)', role: 'Reach & Footfall', argument: 'A ₹499 weekend combo poster on WhatsApp brings 15+ families back.', keyPoint: 'Boost basket size.' },
        { persona: 'angryCustomer', name: 'Sharma Ji (Tough Customer)', role: 'Value & Trust', argument: 'Keep morning milk & bread in stock first!', keyPoint: 'Stock essentials first.' },
      ],
      verdict: {
        recommendation: 'Run a "Weekend Combo: 10% off Snacks & Tea above ₹499".',
        estimateLabel: 'Estimate (sample)',
        keyNumbers: ['+18% estimated weekend sales', '16.5% protected margin'],
        assumptions: ['Assumes staples excluded from discount'],
        risks: ['Dairy stockout risk'],
        suggestedNextAction: 'Create a WhatsApp poster.',
        posterOfferSuggestion: 'Weekend Special! 10% OFF on Snacks & Tea above ₹499',
        suggestedProductId: 'p01',
      },
      usedFallback: true,
      fallbackReason: 'Standalone browser mode (connect backend /api for live AI Boardroom).',
    };
  },

  generatePoster(payload: PosterRequest): PosterResult {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" rx="32" fill="#141B24"/><text x="400" y="260" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="bold" fill="#2EE6A6">Gupta Kirana Store</text><text x="400" y="380" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#F4F7FA">${payload.offerText.slice(0, 48).replace(/&/g, '&amp;')}</text></svg>`;
    const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    return {
      variants: [
        { id: 'v1', imageDataUrl: url, caption: payload.offerText },
        { id: 'v2', imageDataUrl: url, caption: payload.offerText },
      ],
      usedFallback: true,
      fallbackReason: 'Standalone browser mode (connect backend /api for live Nano Banana).',
    };
  },

  invoiceScan(): InvoiceScanDraft {
    return {
      supplierName: 'Mahaveer Wholesale Distributors',
      invoiceNumber: 'MWD-2026-1099',
      invoiceDate: new Date().toISOString().slice(0, 10),
      items: [
        { rawName: 'Fortune Sunlite Oil 1L', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', qty: 10, rate: 136, taxPct: 5, lineTotal: 1428, uncertain: false },
      ],
      subtotal: 1360,
      taxTotal: 68,
      total: 1428,
      computedTotal: 1428,
      totalMismatch: false,
      duplicateWarning: null,
      usedFallback: true,
      fallbackReason: 'Standalone browser mode (sample invoice).',
    };
  },

  confirmInvoice(payload: { supplierName: string; invoiceNumber: string; invoiceDate: string; items: InvoiceLineItem[]; subtotal: number; taxTotal: number; total: number }) {
    const snap = loadSnapshot();
    const invoice: SupplierInvoice = { id: `inv-${Date.now()}`, ...payload, computedTotal: payload.total, totalMismatch: false, confirmedAt: new Date().toISOString() };
    snap.invoices = [invoice, ...(snap.invoices || [])];
    for (const item of payload.items) {
      const p = snap.products.find((x) => x.id === item.productId);
      if (p) p.stock += item.qty;
    }
    saveSnapshot(snap);
    return { invoice, ...withHealth(snap) };
  },

  setPriceAlertThreshold(pct: number) {
    const snap = loadSnapshot();
    snap.priceAlertThresholdPct = pct;
    saveSnapshot(snap);
    return withHealth(snap);
  },

  updateProductExpiry(productId: string, patch: { expiryDate?: string | null; batchNumber?: string | null; removedFromSale?: boolean }) {
    const snap = loadSnapshot();
    const p = snap.products.find((x) => x.id === productId);
    if (p) Object.assign(p, patch);
    saveSnapshot(snap);
    return withHealth(snap);
  },

  recordCustomerLedger(customerId: string, payload: { type: 'credit' | 'payment'; amount: number }) {
    const snap = loadSnapshot();
    const c = snap.customers.find((x) => x.id === customerId);
    if (c) {
      c.dueAmount = payload.type === 'payment' ? Math.max(0, c.dueAmount - payload.amount) : c.dueAmount + payload.amount;
    }
    saveSnapshot(snap);
    return withHealth(snap);
  },
};
