export type PaymentStatus = 'cash' | 'upi' | 'credit';

export type ZoneId =
  | 'home'
  | 'see'
  | 'talk'
  | 'predict'
  | 'grow'
  | 'compete'
  | 'practise'
  | 'control';

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  reorderLevel: number;
  imageUrl?: string;
}

export interface SaleItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  total: number;
}

export interface Sale {
  id: string;
  items: SaleItem[];
  total: number;
  paymentStatus: PaymentStatus;
  customerId: string | null;
  customerName?: string | null;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  dueAmount: number;
  dueSince: string | null;
}

export interface Review {
  id: string;
  rating: number;
  text: string;
  source: string;
  date: string;
}

export interface ShopProfile {
  name: string;
  type: string;
  city: string;
  language: 'English' | 'Hinglish';
}

export interface ShopSnapshot {
  shopProfile: ShopProfile;
  products: Product[];
  sales: Sale[];
  customers: Customer[];
  reviews: Review[];
}

export interface HealthSubScore {
  key: 'salesTrend' | 'pendingDues' | 'stockHealth' | 'reviewSentiment';
  label: string;
  score: number; // 0-100
  weight: number;
  reason: string;
}

export interface HealthScoreResult {
  overall: number; // 0-100
  status: 'healthy' | 'watch' | 'attention';
  subScores: HealthSubScore[];
  reasons: string[];
  metrics: {
    thisWeekSales: number;
    lastWeekSales: number;
    totalDues: number;
    duesPctOfWeeklySales: number;
    lowStockCount: number;
    outOfStockCount: number;
    avgRating: number;
  };
}

export interface ShelfScanItem {
  name: string;
  estimatedCount: number;
  confidence: number;
  matchedProductId: string | null;
}

export interface VoiceBillRawItem {
  name: string;
  qty: number;
}

export interface VoiceBillParse {
  items: VoiceBillRawItem[];
  customerName: string | null;
  paymentType: PaymentStatus;
  transcript?: string;
}

export interface MatchedBillLine {
  rawName: string;
  productId: string | null;
  productName: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  matched: boolean;
  confidence: number;
}

export interface MatchedBill {
  lines: MatchedBillLine[];
  total: number;
  customerId: string | null;
  customerName: string | null;
  paymentType: PaymentStatus;
}

export interface BoardroomPersonaReply {
  persona: 'accountant' | 'marketer' | 'angryCustomer';
  name: string;
  role: string;
  argument: string;
  keyPoint: string;
}

export interface BoardroomVerdict {
  recommendation: string;
  estimateLabel: string;
  keyNumbers: string[];
  assumptions: string[];
  risks: string[];
  suggestedNextAction: string;
  posterOfferSuggestion: string;
  suggestedProductId: string | null;
}

export interface BoardroomResult {
  question: string;
  debate: BoardroomPersonaReply[];
  verdict: BoardroomVerdict;
  usedFallback?: boolean;
  fallbackReason?: string;
}

export type PosterStyle = 'festive' | 'minimal' | 'bold';

export interface PosterRequest {
  productId?: string | null;
  productName?: string;
  productImageBase64?: string;
  offerText: string;
  language: 'English' | 'Hinglish';
  style: PosterStyle;
  variants?: number;
}

export interface PosterVariant {
  id: string;
  imageDataUrl: string;
  caption: string;
}

export interface PosterResult {
  variants: PosterVariant[];
  usedFallback?: boolean;
  fallbackReason?: string;
}

export interface BriefingAction {
  title: string;
  reason: string;
  targetZone: ZoneId;
}

export interface BriefingResult {
  explanation: string;
  topThreeActions: BriefingAction[];
  usedFallback?: boolean;
  fallbackReason?: string;
}
