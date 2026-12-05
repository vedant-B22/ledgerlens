import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateHealthScore } from '../src/healthScore.js';
import type { Customer, Product, Review, Sale } from '../src/types.js';

const now = new Date('2026-12-05T10:00:00Z');
const dayMs = 24 * 60 * 60 * 1000;

const sampleProducts: Product[] = [
  { id: 'p1', name: 'Maggi', category: 'Noodles', price: 14, cost: 11, stock: 20, reorderLevel: 10 },
  { id: 'p2', name: 'Parle-G', category: 'Biscuits', price: 10, cost: 8, stock: 5, reorderLevel: 10 },
  { id: 'p3', name: 'Amul Milk', category: 'Dairy', price: 27, cost: 24, stock: 0, reorderLevel: 8 },
  { id: 'p4', name: 'Tata Salt', category: 'Staples', price: 28, cost: 23, stock: 30, reorderLevel: 10 },
];

const sampleSales: Sale[] = [
  {
    id: 's1',
    items: [{ productId: 'p1', name: 'Maggi', qty: 10, price: 14, total: 140 }],
    total: 5000,
    paymentStatus: 'upi',
    customerId: null,
    createdAt: new Date(now.getTime() - 2 * dayMs).toISOString(),
  },
  {
    id: 's2',
    items: [{ productId: 'p4', name: 'Tata Salt', qty: 10, price: 28, total: 280 }],
    total: 4000,
    paymentStatus: 'cash',
    customerId: null,
    createdAt: new Date(now.getTime() - 10 * dayMs).toISOString(),
  },
];

const sampleCustomers: Customer[] = [
  { id: 'c1', name: 'Ramesh', phone: '9876543210', dueAmount: 900, dueSince: '2026-11-28' },
];

const sampleReviews: Review[] = [
  { id: 'r1', rating: 5, text: 'Great store!', source: 'Google', date: '2026-12-01' },
  { id: 'r2', rating: 4, text: 'Fresh milk.', source: 'Google', date: '2026-12-02' },
];

test('calculateHealthScore computes 0-100 score and 4 sub-scores', () => {
  const result = calculateHealthScore(
    sampleProducts,
    sampleSales,
    sampleCustomers,
    sampleReviews,
    now
  );

  assert.ok(result.overall >= 0 && result.overall <= 100);
  assert.equal(result.subScores.length, 4);
  assert.equal(result.metrics.thisWeekSales, 5000);
  assert.equal(result.metrics.lastWeekSales, 4000);
  assert.equal(result.metrics.totalDues, 900);
  assert.equal(result.metrics.duesPctOfWeeklySales, 18);
  assert.equal(result.metrics.lowStockCount, 1);
  assert.equal(result.metrics.outOfStockCount, 1);
  assert.equal(result.metrics.avgRating, 4.5);

  const duesSub = result.subScores.find((s) => s.key === 'pendingDues');
  assert.ok(duesSub?.reason.includes('18% of weekly sales'));
});

test('calculateHealthScore drops when dues spike and stock depletes', () => {
  const baseline = calculateHealthScore(
    sampleProducts,
    sampleSales,
    sampleCustomers,
    sampleReviews,
    now
  );

  const worseCustomers: Customer[] = [
    { id: 'c1', name: 'Ramesh', phone: '9876543210', dueAmount: 4500, dueSince: '2026-11-28' },
  ];
  const worseProducts = sampleProducts.map((p) => ({ ...p, stock: 0 }));

  const degraded = calculateHealthScore(
    worseProducts,
    sampleSales,
    worseCustomers,
    sampleReviews,
    now
  );

  assert.ok(degraded.overall < baseline.overall);
  assert.equal(degraded.metrics.outOfStockCount, 4);
});
