import { Router } from 'express';
import { calculateHealthScore } from '@biztwin/shared';
import { dataService } from '../data/dataService.js';

export const dataRoutes = Router();

dataRoutes.get('/snapshot', async (_req, res) => {
  try {
    const snapshot = await dataService.getSnapshot();
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({
      ...snapshot,
      health,
      storageMode: dataService.getMode(),
    });
  } catch (err) {
    console.error('Error fetching snapshot:', err);
    res.status(500).json({ error: 'Failed to load shop data' });
  }
});

dataRoutes.post('/reset', async (_req, res) => {
  try {
    const snapshot = await dataService.resetDemoData();
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({
      ...snapshot,
      health,
      storageMode: dataService.getMode(),
    });
  } catch (err) {
    console.error('Error resetting demo data:', err);
    res.status(500).json({ error: 'Failed to reset demo data' });
  }
});

dataRoutes.post('/products/stock', async (req, res) => {
  try {
    const updates = req.body?.updates;
    if (!Array.isArray(updates)) {
      res.status(400).json({ error: 'updates array is required' });
      return;
    }
    await dataService.updateProductStockBatch(updates);
    const snapshot = await dataService.getSnapshot();
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({ snapshot, health });
  } catch (err) {
    console.error('Error updating stock:', err);
    res.status(500).json({ error: 'Failed to update product stock' });
  }
});

dataRoutes.post('/sales', async (req, res) => {
  try {
    const { items, paymentStatus, customerId, customerName } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'At least one sale item is required' });
      return;
    }
    const result = await dataService.createSale({
      items,
      paymentStatus: paymentStatus || 'cash',
      customerId: customerId || null,
      customerName: customerName || null,
    });
    const health = calculateHealthScore(
      result.snapshot.products,
      result.snapshot.sales,
      result.snapshot.customers,
      result.snapshot.reviews
    );
    res.json({ sale: result.sale, snapshot: result.snapshot, health });
  } catch (err) {
    console.error('Error creating sale:', err);
    res.status(500).json({ error: 'Failed to save sale' });
  }
});

dataRoutes.post('/customers/:id/settle', async (req, res) => {
  try {
    const amount = Number(req.body?.amount || 0);
    if (amount <= 0) {
      res.status(400).json({ error: 'Positive amount is required' });
      return;
    }
    const customer = await dataService.settleCustomerDue(req.params.id, amount);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    const snapshot = await dataService.getSnapshot();
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({ customer, snapshot, health });
  } catch (err) {
    console.error('Error settling due:', err);
    res.status(500).json({ error: 'Failed to settle customer due' });
  }
});

dataRoutes.post('/reviews', async (req, res) => {
  try {
    const { rating, text, source } = req.body || {};
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Review text is required' });
      return;
    }
    const review = await dataService.addReview({
      rating: Number(rating || 5),
      text,
      source,
    });
    const snapshot = await dataService.getSnapshot();
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({ review, snapshot, health });
  } catch (err) {
    console.error('Error adding review:', err);
    res.status(500).json({ error: 'Failed to add review' });
  }
});

dataRoutes.post('/invoices/confirm', async (req, res) => {
  try {
    const { supplierName, invoiceNumber, invoiceDate, items, subtotal, taxTotal, total } =
      req.body || {};
    if (!supplierName || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Supplier name and invoice items are required' });
      return;
    }
    const result = await dataService.confirmInvoice({
      supplierName,
      invoiceNumber: invoiceNumber || `INV-${Date.now()}`,
      invoiceDate: invoiceDate || new Date().toISOString().slice(0, 10),
      items,
      subtotal: Number(subtotal) || 0,
      taxTotal: Number(taxTotal) || 0,
      total: Number(total) || 0,
    });
    const health = calculateHealthScore(
      result.snapshot.products,
      result.snapshot.sales,
      result.snapshot.customers,
      result.snapshot.reviews
    );
    res.json({ invoice: result.invoice, snapshot: result.snapshot, health });
  } catch (err) {
    console.error('Error confirming invoice:', err);
    res.status(500).json({ error: 'Failed to confirm invoice' });
  }
});

dataRoutes.post('/price-watch/threshold', async (req, res) => {
  try {
    const pct = Number(req.body?.pct || 10);
    const snapshot = await dataService.setPriceAlertThreshold(pct);
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({ snapshot, health });
  } catch (err) {
    console.error('Error updating price threshold:', err);
    res.status(500).json({ error: 'Failed to update threshold' });
  }
});

dataRoutes.post('/products/:id/expiry', async (req, res) => {
  try {
    const { expiryDate, batchNumber, removedFromSale } = req.body || {};
    const snapshot = await dataService.updateProductExpiry(req.params.id, {
      expiryDate,
      batchNumber,
      removedFromSale,
    });
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({ snapshot, health });
  } catch (err) {
    console.error('Error updating product expiry:', err);
    res.status(500).json({ error: 'Failed to update product expiry' });
  }
});

dataRoutes.post('/customers/:id/ledger', async (req, res) => {
  try {
    const { type, amount, dueDate, note } = req.body || {};
    if (!type || !['credit', 'payment'].includes(type)) {
      res.status(400).json({ error: 'Valid type (credit|payment) is required' });
      return;
    }
    const snapshot = await dataService.recordCustomerCreditOrPayment(req.params.id, {
      type,
      amount: Number(amount || 0),
      dueDate,
      note,
    });
    const health = calculateHealthScore(
      snapshot.products,
      snapshot.sales,
      snapshot.customers,
      snapshot.reviews
    );
    res.json({ snapshot, health });
  } catch (err) {
    console.error('Error updating customer ledger:', err);
    res.status(500).json({ error: 'Failed to update credit book' });
  }
});
