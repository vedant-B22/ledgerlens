import type {
  Customer,
  MatchedBill,
  MatchedBillLine,
  Product,
  VoiceBillParse,
} from './types.js';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((t) => t.length > 0);
}

/**
 * Computes a 0..1 similarity score between a spoken/raw query and a catalog name.
 */
export function scoreNameMatch(query: string, candidate: string): number {
  const qNorm = normalize(query);
  const cNorm = normalize(candidate);
  if (!qNorm || !cNorm) return 0;
  if (qNorm === cNorm) return 1.0;
  if (cNorm.includes(qNorm)) {
    return 0.85 + (qNorm.length / cNorm.length) * 0.14;
  }

  const qTokens = tokenize(query);
  const cTokens = tokenize(candidate);
  if (qTokens.length === 0 || cTokens.length === 0) return 0;

  let matchedTokens = 0;
  for (const qt of qTokens) {
    const exact = cTokens.some((ct) => ct === qt);
    if (exact) {
      matchedTokens += 1;
      continue;
    }
    const prefix = cTokens.some(
      (ct) => ct.startsWith(qt) || (qt.length >= 3 && qt.startsWith(ct))
    );
    if (prefix) {
      matchedTokens += 0.8;
    }
  }

  const recall = matchedTokens / qTokens.length;
  const precision = matchedTokens / cTokens.length;
  return Math.min(0.95, recall * 0.75 + precision * 0.25);
}

export function findBestProductMatch(
  rawName: string,
  products: Product[],
  minScore = 0.4
): { product: Product | null; confidence: number } {
  let bestProduct: Product | null = null;
  let bestScore = 0;

  for (const product of products) {
    const score = scoreNameMatch(rawName, product.name);
    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  if (bestScore < minScore) {
    return { product: null, confidence: Math.round(bestScore * 100) / 100 };
  }
  return {
    product: bestProduct,
    confidence: Math.round(bestScore * 100) / 100,
  };
}

export function findBestCustomerMatch(
  customerName: string | null,
  customers: Customer[],
  minScore = 0.45
): Customer | null {
  if (!customerName || !customerName.trim()) return null;

  let best: Customer | null = null;
  let bestScore = 0;
  for (const customer of customers) {
    const score = scoreNameMatch(customerName, customer.name);
    if (score > bestScore) {
      bestScore = score;
      best = customer;
    }
  }
  return bestScore >= minScore ? best : null;
}

/**
 * Converts a Gemini VoiceBillParse into an editable MatchedBill with prices & totals.
 */
export function buildMatchedBill(
  parsed: VoiceBillParse,
  products: Product[],
  customers: Customer[]
): MatchedBill {
  const lines: MatchedBillLine[] = parsed.items.map((item) => {
    const qty = Math.max(1, Math.round(Number(item.qty) || 1));
    const { product, confidence } = findBestProductMatch(item.name, products);

    if (product) {
      return {
        rawName: item.name,
        productId: product.id,
        productName: product.name,
        qty,
        unitPrice: product.price,
        lineTotal: qty * product.price,
        matched: true,
        confidence,
      };
    }

    return {
      rawName: item.name,
      productId: null,
      productName: item.name,
      qty,
      unitPrice: 0,
      lineTotal: 0,
      matched: false,
      confidence,
    };
  });

  const total = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const matchedCustomer = findBestCustomerMatch(parsed.customerName, customers);

  return {
    lines,
    total,
    customerId: matchedCustomer ? matchedCustomer.id : null,
    customerName: matchedCustomer
      ? matchedCustomer.name
      : parsed.customerName || null,
    paymentType: parsed.paymentType || 'cash',
  };
}
