import type {
  Customer,
  HealthScoreResult,
  HealthSubScore,
  Product,
  Review,
  Sale,
} from './types.js';

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Computes a deterministic 0-100 Business Health Score from four sub-scores:
 * 1. Sales Trend (25%) - comparing last 7 days vs prior 7 days
 * 2. Pending Dues (25%) - total customer udhaar as % of weekly sales
 * 3. Stock Health (25%) - ratio of healthy-stock items vs low/out-of-stock
 * 4. Review Sentiment (25%) - average star rating across recent reviews
 */
export function calculateHealthScore(
  products: Product[],
  sales: Sale[],
  customers: Customer[],
  reviews: Review[],
  now: Date = new Date()
): HealthScoreResult {
  const msPerDay = 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();
  const sevenDaysAgo = nowMs - 7 * msPerDay;
  const fourteenDaysAgo = nowMs - 14 * msPerDay;

  // 1. Sales Trend
  let thisWeekSales = 0;
  let lastWeekSales = 0;

  for (const sale of sales) {
    const t = new Date(sale.createdAt).getTime();
    if (Number.isNaN(t)) continue;
    if (t >= sevenDaysAgo && t <= nowMs + msPerDay) {
      thisWeekSales += sale.total;
    } else if (t >= fourteenDaysAgo && t < sevenDaysAgo) {
      lastWeekSales += sale.total;
    }
  }

  let salesScore = 75;
  let salesReason = 'Steady weekly sales';
  if (lastWeekSales > 0) {
    const pctChange = ((thisWeekSales - lastWeekSales) / lastWeekSales) * 100;
    salesScore = clamp(75 + pctChange * 1.2);
    const absPct = Math.abs(Math.round(pctChange));
    if (pctChange >= 5) {
      salesReason = `Weekly sales are up ${absPct}% (₹${Math.round(thisWeekSales).toLocaleString('en-IN')} vs ₹${Math.round(lastWeekSales).toLocaleString('en-IN')})`;
    } else if (pctChange <= -5) {
      salesReason = `Weekly sales are down ${absPct}% (₹${Math.round(thisWeekSales).toLocaleString('en-IN')} vs ₹${Math.round(lastWeekSales).toLocaleString('en-IN')})`;
    } else {
      salesReason = `Weekly sales steady at ₹${Math.round(thisWeekSales).toLocaleString('en-IN')}`;
    }
  } else if (thisWeekSales > 0) {
    salesScore = 82;
    salesReason = `₹${Math.round(thisWeekSales).toLocaleString('en-IN')} in sales this week`;
  } else {
    salesScore = 40;
    salesReason = 'No sales recorded this week yet';
  }

  // 2. Pending Dues
  const totalDues = customers.reduce((sum, c) => sum + Math.max(0, c.dueAmount), 0);
  const weeklyBase = Math.max(thisWeekSales, lastWeekSales, 1000);
  const duesPctOfWeeklySales = Math.round((totalDues / weeklyBase) * 100);
  // 0% dues = 100, 20% = 80, 50% = 50, >=100% = 10
  const duesScore = clamp(100 - duesPctOfWeeklySales * 0.9, 10, 100);
  const customersWithDues = customers.filter((c) => c.dueAmount > 0).length;
  const duesReason =
    totalDues === 0
      ? 'No pending customer dues'
      : `Dues are ${duesPctOfWeeklySales}% of weekly sales (₹${Math.round(totalDues).toLocaleString('en-IN')} across ${customersWithDues} customers)`;

  // 3. Stock Health
  const totalProducts = products.length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;
  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock <= p.reorderLevel
  ).length;

  let stockScore = 100;
  let stockReason = 'All shelves well stocked';
  if (totalProducts > 0) {
    const healthyCount = totalProducts - outOfStockCount - lowStockCount;
    const penalty = (outOfStockCount * 2 + lowStockCount) / totalProducts;
    stockScore = clamp(100 - penalty * 100, 10, 100);

    if (outOfStockCount > 0 && lowStockCount > 0) {
      stockReason = `${outOfStockCount} out of stock & ${lowStockCount} below reorder level`;
    } else if (outOfStockCount > 0) {
      stockReason = `${outOfStockCount} item${outOfStockCount > 1 ? 's' : ''} out of stock`;
    } else if (lowStockCount > 0) {
      stockReason = `${lowStockCount} item${lowStockCount > 1 ? 's' : ''} below reorder level`;
    } else {
      stockReason = `${healthyCount}/${totalProducts} items above reorder level`;
    }
  }

  // 4. Review Sentiment
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 4.0;
  const reviewScore = clamp((avgRating / 5) * 100);
  const roundedRating = Math.round(avgRating * 10) / 10;
  const lowReviews = reviews.filter((r) => r.rating <= 2).length;
  const reviewReason =
    reviews.length === 0
      ? 'No customer reviews yet'
      : lowReviews > 0
        ? `Average ${roundedRating}/5 stars (${lowReviews} negative review${lowReviews > 1 ? 's' : ''} to address)`
        : `Average ${roundedRating}/5 stars across ${reviews.length} reviews`;

  const subScores: HealthSubScore[] = [
    {
      key: 'salesTrend',
      label: 'Sales Trend',
      score: salesScore,
      weight: 0.25,
      reason: salesReason,
    },
    {
      key: 'pendingDues',
      label: 'Pending Dues',
      score: duesScore,
      weight: 0.25,
      reason: duesReason,
    },
    {
      key: 'stockHealth',
      label: 'Stock Health',
      score: stockScore,
      weight: 0.25,
      reason: stockReason,
    },
    {
      key: 'reviewSentiment',
      label: 'Customer Reviews',
      score: reviewScore,
      weight: 0.25,
      reason: reviewReason,
    },
  ];

  const overall = clamp(
    subScores.reduce((sum, s) => sum + s.score * s.weight, 0)
  );

  const status: HealthScoreResult['status'] =
    overall >= 75 ? 'healthy' : overall >= 50 ? 'watch' : 'attention';

  return {
    overall,
    status,
    subScores,
    reasons: subScores.map((s) => s.reason),
    metrics: {
      thisWeekSales: Math.round(thisWeekSales),
      lastWeekSales: Math.round(lastWeekSales),
      totalDues: Math.round(totalDues),
      duesPctOfWeeklySales,
      lowStockCount,
      outOfStockCount,
      avgRating: roundedRating,
    },
  };
}
