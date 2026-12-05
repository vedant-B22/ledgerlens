import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMatchedBill, findBestProductMatch } from '../src/billingParser.js';
import type { Customer, Product, VoiceBillParse } from '../src/types.js';

const products: Product[] = [
  { id: 'p1', name: 'Maggi 2-Minute Noodles 70g', category: 'Noodles', price: 14, cost: 11, stock: 40, reorderLevel: 10 },
  { id: 'p2', name: 'Parle-G Gold Biscuits 100g', category: 'Biscuits', price: 10, cost: 8, stock: 30, reorderLevel: 10 },
  { id: 'p3', name: 'Amul Taaza Toned Milk 500ml', category: 'Dairy', price: 27, cost: 24, stock: 18, reorderLevel: 8 },
  { id: 'p4', name: 'Aashirvaad Atta 5kg', category: 'Staples', price: 245, cost: 215, stock: 12, reorderLevel: 4 },
];

const customers: Customer[] = [
  { id: 'c1', name: 'Ramesh Verma', phone: '9876543210', dueAmount: 450, dueSince: '2026-11-25' },
  { id: 'c2', name: 'Sunita Devi', phone: '9822334455', dueAmount: 180, dueSince: '2026-11-30' },
];

test('findBestProductMatch matches partial Hinglish/short product names', () => {
  const m1 = findBestProductMatch('Maggi', products);
  assert.equal(m1.product?.id, 'p1');
  assert.ok(m1.confidence >= 0.8);

  const m2 = findBestProductMatch('Amul milk', products);
  assert.equal(m2.product?.id, 'p3');

  const m3 = findBestProductMatch('Parle-G', products);
  assert.equal(m3.product?.id, 'p2');
});

test('buildMatchedBill computes totals and links customer for credit', () => {
  const parsed: VoiceBillParse = {
    items: [
      { name: 'Maggi', qty: 2 },
      { name: 'Parle-G', qty: 1 },
      { name: 'Amul milk', qty: 1 },
    ],
    customerName: 'Ramesh',
    paymentType: 'credit',
  };

  const bill = buildMatchedBill(parsed, products, customers);
  assert.equal(bill.lines.length, 3);
  assert.equal(bill.lines[0].lineTotal, 28);
  assert.equal(bill.lines[1].lineTotal, 10);
  assert.equal(bill.lines[2].lineTotal, 27);
  assert.equal(bill.total, 65);
  assert.equal(bill.customerId, 'c1');
  assert.equal(bill.customerName, 'Ramesh Verma');
  assert.equal(bill.paymentType, 'credit');
});

test('buildMatchedBill handles unmatched items gracefully', () => {
  const parsed: VoiceBillParse = {
    items: [{ name: 'Imported Dragonfruit', qty: 2 }],
    customerName: null,
    paymentType: 'cash',
  };

  const bill = buildMatchedBill(parsed, products, customers);
  assert.equal(bill.lines[0].matched, false);
  assert.equal(bill.lines[0].productId, null);
  assert.equal(bill.total, 0);
});
