import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import admin from 'firebase-admin';
import type {
  Customer,
  InvoiceLineItem,
  PaymentStatus,
  Product,
  PurchaseRateEntry,
  Review,
  Sale,
  SaleItem,
  ShopProfile,
  ShopSnapshot,
  SupplierInvoice,
} from '@biztwin/shared';
import { env, isFirebaseConfigured } from '../config/env.js';
import { createSeedSnapshot } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_STORE_PATH = path.resolve(__dirname, '../../data-store.json');

export interface CreateSaleInput {
  items: SaleItem[];
  paymentStatus: PaymentStatus;
  customerId: string | null;
  customerName?: string | null;
}

class DataService {
  private firestore: admin.firestore.Firestore | null = null;
  private localData: ShopSnapshot;
  private mode: 'firebase' | 'local';

  constructor() {
    this.localData = this.loadLocalOrSeed();
    if (isFirebaseConfigured()) {
      try {
        if (!admin.apps.length) {
          admin.initializeApp({
            credential: admin.credential.cert({
              projectId: env.firebaseProjectId,
              clientEmail: env.firebaseClientEmail,
              privateKey: env.firebasePrivateKey,
            }),
            storageBucket: env.firebaseStorageBucket || undefined,
          });
        }
        this.firestore = admin.firestore();
        this.mode = 'firebase';
        console.log('[DataService] Connected to Firebase Firestore');
      } catch (err) {
        console.warn('[DataService] Firebase init failed, falling back to Local Mock mode:', err);
        this.firestore = null;
        this.mode = 'local';
      }
    } else {
      this.mode = 'local';
      console.log('[DataService] Firebase not configured — running in Local Mock-Data mode');
    }
  }

  getMode(): 'firebase' | 'local' {
    return this.mode;
  }

  private loadLocalOrSeed(): ShopSnapshot {
    try {
      if (fs.existsSync(LOCAL_STORE_PATH)) {
        const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as ShopSnapshot;
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted local file
    }
    const seeded = createSeedSnapshot();
    this.saveLocal(seeded);
    return seeded;
  }

  private saveLocal(snapshot: ShopSnapshot): void {
    try {
      fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(snapshot, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[DataService] Failed to persist local store:', err);
    }
  }

  async getSnapshot(): Promise<ShopSnapshot> {
    if (this.mode === 'firebase' && this.firestore) {
      const db = this.firestore;
      const [prodSnap, salesSnap, custSnap, revSnap, invSnap, rateSnap, profileDoc] =
        await Promise.all([
          db.collection('products').get(),
          db.collection('sales').orderBy('createdAt', 'desc').get(),
          db.collection('customers').get(),
          db.collection('reviews').orderBy('date', 'desc').get(),
          db.collection('invoices').orderBy('confirmedAt', 'desc').get(),
          db.collection('purchaseRates').orderBy('date', 'desc').get(),
          db.collection('shopProfile').doc('default').get(),
        ]);

      if (prodSnap.empty) {
        await this.resetDemoData();
        return this.getSnapshot();
      }

      const profileData = profileDoc.data() as
        | (ShopProfile & { priceAlertThresholdPct?: number })
        | undefined;

      return {
        shopProfile: profileData || createSeedSnapshot().shopProfile,
        products: prodSnap.docs.map((d) => d.data() as Product),
        sales: salesSnap.docs.map((d) => d.data() as Sale),
        customers: custSnap.docs.map((d) => d.data() as Customer),
        reviews: revSnap.docs.map((d) => d.data() as Review),
        invoices: invSnap.docs.map((d) => d.data() as SupplierInvoice),
        purchaseRates: rateSnap.docs.map((d) => d.data() as PurchaseRateEntry),
        priceAlertThresholdPct: profileData?.priceAlertThresholdPct ?? 10,
      };
    }

    return structuredClone(this.localData);
  }

  async resetDemoData(): Promise<ShopSnapshot> {
    const seeded = createSeedSnapshot();

    if (this.mode === 'firebase' && this.firestore) {
      const db = this.firestore;
      const collections = ['products', 'sales', 'customers', 'reviews', 'invoices', 'purchaseRates'];
      for (const col of collections) {
        const snap = await db.collection(col).get();
        const batch = db.batch();
        snap.docs.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
      }

      const writeBatch = db.batch();
      seeded.products.forEach((p) => writeBatch.set(db.collection('products').doc(p.id), p));
      seeded.sales.forEach((s) => writeBatch.set(db.collection('sales').doc(s.id), s));
      seeded.customers.forEach((c) => writeBatch.set(db.collection('customers').doc(c.id), c));
      seeded.reviews.forEach((r) => writeBatch.set(db.collection('reviews').doc(r.id), r));
      (seeded.invoices || []).forEach((inv) => writeBatch.set(db.collection('invoices').doc(inv.id), inv));
      (seeded.purchaseRates || []).forEach((pr) => writeBatch.set(db.collection('purchaseRates').doc(pr.id), pr));
      writeBatch.set(db.collection('shopProfile').doc('default'), {
        ...seeded.shopProfile,
        priceAlertThresholdPct: seeded.priceAlertThresholdPct ?? 10,
      });
      await writeBatch.commit();
      return seeded;
    }

    this.localData = seeded;
    this.saveLocal(this.localData);
    return structuredClone(this.localData);
  }

  async updateProductStockBatch(
    updates: Array<{ productId: string; newStock: number }>
  ): Promise<Product[]> {
    const snapshot = await this.getSnapshot();
    const updatedProducts: Product[] = [];

    for (const u of updates) {
      const target = snapshot.products.find((p) => p.id === u.productId);
      if (!target) continue;
      target.stock = Math.max(0, Math.round(u.newStock));
      updatedProducts.push(target);
    }

    if (this.mode === 'firebase' && this.firestore) {
      const batch = this.firestore.batch();
      for (const p of updatedProducts) {
        batch.update(this.firestore.collection('products').doc(p.id), { stock: p.stock });
      }
      await batch.commit();
    } else {
      this.localData.products = snapshot.products;
      this.saveLocal(this.localData);
    }

    return updatedProducts;
  }

  async createSale(input: CreateSaleInput): Promise<{ sale: Sale; snapshot: ShopSnapshot }> {
    const snapshot = await this.getSnapshot();
    const total = input.items.reduce((sum, item) => sum + item.total, 0);

    let customerId = input.customerId;
    let customerName = input.customerName || null;

    // If credit sale & customerName provided without id, create or match customer
    if (input.paymentStatus === 'credit' && !customerId && customerName) {
      const existing = snapshot.customers.find(
        (c) => c.name.toLowerCase() === customerName!.toLowerCase()
      );
      if (existing) {
        customerId = existing.id;
        customerName = existing.name;
      } else {
        const newCust: Customer = {
          id: `c${Date.now()}`,
          name: customerName,
          phone: '',
          dueAmount: 0,
          dueSince: new Date().toISOString().slice(0, 10),
        };
        snapshot.customers.push(newCust);
        customerId = newCust.id;
      }
    }

    const sale: Sale = {
      id: `s${Date.now()}`,
      items: input.items,
      total,
      paymentStatus: input.paymentStatus,
      customerId,
      customerName,
      createdAt: new Date().toISOString(),
    };

    // Decrement product stock
    for (const item of input.items) {
      if (!item.productId) continue;
      const prod = snapshot.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.qty);
      }
    }

    // Increment customer due if credit
    if (input.paymentStatus === 'credit' && customerId) {
      const cust = snapshot.customers.find((c) => c.id === customerId);
      if (cust) {
        cust.dueAmount += total;
        if (!cust.dueSince) {
          cust.dueSince = new Date().toISOString().slice(0, 10);
        }
      }
    }

    snapshot.sales.unshift(sale);

    if (this.mode === 'firebase' && this.firestore) {
      const db = this.firestore;
      const batch = db.batch();
      batch.set(db.collection('sales').doc(sale.id), sale);
      for (const item of input.items) {
        if (!item.productId) continue;
        const prod = snapshot.products.find((p) => p.id === item.productId);
        if (prod) {
          batch.update(db.collection('products').doc(prod.id), { stock: prod.stock });
        }
      }
      if (input.paymentStatus === 'credit' && customerId) {
        const cust = snapshot.customers.find((c) => c.id === customerId);
        if (cust) {
          batch.set(db.collection('customers').doc(cust.id), cust);
        }
      }
      await batch.commit();
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }

    return { sale, snapshot };
  }

  async settleCustomerDue(customerId: string, amount: number): Promise<Customer | null> {
    const snapshot = await this.getSnapshot();
    const cust = snapshot.customers.find((c) => c.id === customerId);
    if (!cust) return null;

    cust.dueAmount = Math.max(0, cust.dueAmount - Math.max(0, amount));
    if (cust.dueAmount === 0) {
      cust.dueSince = null;
    }

    if (this.mode === 'firebase' && this.firestore) {
      await this.firestore.collection('customers').doc(cust.id).update({
        dueAmount: cust.dueAmount,
        dueSince: cust.dueSince,
      });
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }
    return cust;
  }

  async addReview(input: { rating: number; text: string; source?: string }): Promise<Review> {
    const snapshot = await this.getSnapshot();
    const review: Review = {
      id: `r${Date.now()}`,
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      text: input.text.trim(),
      source: input.source || 'Walk-in',
      date: new Date().toISOString().slice(0, 10),
    };
    snapshot.reviews.unshift(review);

    if (this.mode === 'firebase' && this.firestore) {
      await this.firestore.collection('reviews').doc(review.id).set(review);
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }
    return review;
  }

  async confirmInvoice(input: {
    supplierName: string;
    invoiceNumber: string;
    invoiceDate: string;
    items: InvoiceLineItem[];
    subtotal: number;
    taxTotal: number;
    total: number;
  }): Promise<{ invoice: SupplierInvoice; snapshot: ShopSnapshot }> {
    const snapshot = await this.getSnapshot();
    const computedTotal =
      Math.round(input.items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;

    const invoice: SupplierInvoice = {
      id: `inv-${Date.now()}`,
      supplierName: input.supplierName.trim(),
      invoiceNumber: input.invoiceNumber.trim(),
      invoiceDate: input.invoiceDate,
      items: input.items,
      subtotal: input.subtotal,
      taxTotal: input.taxTotal,
      total: input.total,
      computedTotal,
      totalMismatch: Math.abs(computedTotal - input.total) > 1,
      confirmedAt: new Date().toISOString(),
    };

    const newRates: PurchaseRateEntry[] = [];
    for (const item of input.items) {
      if (!item.productId) continue;
      const prod = snapshot.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock += Math.max(0, Math.round(item.qty));
        if (item.rate > 0) {
          prod.cost = item.rate;
        }
        newRates.push({
          id: `pr-${Date.now()}-${prod.id}`,
          productId: prod.id,
          productName: prod.name,
          unit: item.unit || prod.unit || 'unit',
          supplierName: invoice.supplierName,
          rate: item.rate,
          invoiceId: invoice.id,
          date: invoice.invoiceDate,
        });
      }
    }

    snapshot.invoices = [invoice, ...(snapshot.invoices || [])];
    snapshot.purchaseRates = [...newRates, ...(snapshot.purchaseRates || [])];

    if (this.mode === 'firebase' && this.firestore) {
      const db = this.firestore;
      const batch = db.batch();
      batch.set(db.collection('invoices').doc(invoice.id), invoice);
      for (const r of newRates) {
        batch.set(db.collection('purchaseRates').doc(r.id), r);
      }
      for (const item of input.items) {
        if (!item.productId) continue;
        const prod = snapshot.products.find((p) => p.id === item.productId);
        if (prod) {
          batch.update(db.collection('products').doc(prod.id), {
            stock: prod.stock,
            cost: prod.cost,
          });
        }
      }
      await batch.commit();
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }

    return { invoice, snapshot };
  }

  async setPriceAlertThreshold(pct: number): Promise<ShopSnapshot> {
    const snapshot = await this.getSnapshot();
    const clean = Math.max(1, Math.min(100, Math.round(pct)));
    snapshot.priceAlertThresholdPct = clean;

    if (this.mode === 'firebase' && this.firestore) {
      await this.firestore
        .collection('shopProfile')
        .doc('default')
        .set({ priceAlertThresholdPct: clean }, { merge: true });
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }
    return snapshot;
  }

  async updateProductExpiry(
    productId: string,
    patch: { expiryDate?: string | null; batchNumber?: string | null; removedFromSale?: boolean }
  ): Promise<ShopSnapshot> {
    const snapshot = await this.getSnapshot();
    const prod = snapshot.products.find((p) => p.id === productId);
    if (prod) {
      if (patch.expiryDate !== undefined) prod.expiryDate = patch.expiryDate;
      if (patch.batchNumber !== undefined) prod.batchNumber = patch.batchNumber;
      if (patch.removedFromSale !== undefined) prod.removedFromSale = patch.removedFromSale;
    }

    if (this.mode === 'firebase' && this.firestore && prod) {
      await this.firestore.collection('products').doc(prod.id).update({
        expiryDate: prod.expiryDate ?? null,
        batchNumber: prod.batchNumber ?? null,
        removedFromSale: Boolean(prod.removedFromSale),
      });
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }
    return snapshot;
  }

  async recordCustomerCreditOrPayment(
    customerId: string,
    input: { type: 'credit' | 'payment'; amount: number; dueDate?: string | null; note?: string }
  ): Promise<ShopSnapshot> {
    const snapshot = await this.getSnapshot();
    const cust = snapshot.customers.find((c) => c.id === customerId);
    if (!cust) throw new Error('Customer not found');

    const amt = Math.max(0, Math.round(input.amount));
    if (input.type === 'payment') {
      cust.dueAmount = Math.max(0, cust.dueAmount - amt);
      cust.payments = [
        {
          id: `pay-${Date.now()}`,
          amount: amt,
          date: new Date().toISOString().slice(0, 10),
          note: input.note || 'Part payment',
        },
        ...(cust.payments || []),
      ];
      if (cust.dueAmount === 0) {
        cust.dueSince = null;
      }
    } else {
      cust.dueAmount += amt;
      if (!cust.dueSince) cust.dueSince = new Date().toISOString().slice(0, 10);
      if (input.dueDate !== undefined) cust.dueDate = input.dueDate;
    }
    if (input.dueDate !== undefined) {
      cust.dueDate = input.dueDate;
    }

    if (this.mode === 'firebase' && this.firestore) {
      await this.firestore.collection('customers').doc(cust.id).set(cust, { merge: true });
    } else {
      this.localData = snapshot;
      this.saveLocal(this.localData);
    }
    return snapshot;
  }
}

export const dataService = new DataService();
