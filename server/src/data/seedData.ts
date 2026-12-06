import type {
  Customer,
  Product,
  PurchaseRateEntry,
  Review,
  Sale,
  ShopProfile,
  ShopSnapshot,
  SupplierInvoice,
} from '@biztwin/shared';

function makeProductThumb(label: string, bg: string, fg = '#ffffff'): string {
  const safe = label.slice(0, 14).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" rx="24" fill="${bg}"/><circle cx="80" cy="64" r="30" fill="rgba(255,255,255,0.2)"/><text x="80" y="72" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="bold" fill="${fg}">${safe.slice(0, 2).toUpperCase()}</text><text x="80" y="128" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="600" fill="${fg}">${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createSeedSnapshot(now: Date = new Date()): ShopSnapshot {
  const dayMs = 24 * 60 * 60 * 1000;
  const isoDaysAgo = (days: number, hour = 11) => {
    const d = new Date(now.getTime() - days * dayMs);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };

  const shopProfile: ShopProfile = {
    name: 'Gupta Kirana & General Store',
    type: 'Kirana & Daily Needs',
    city: 'Jaipur',
    language: 'Hinglish',
  };

  const isoDaysFromNow = (days: number) => {
    const d = new Date(now.getTime() + days * dayMs);
    return d.toISOString().slice(0, 10);
  };

  const products: Product[] = [
    { id: 'p01', name: 'Maggi 2-Minute Noodles 70g', category: 'Snacks & Noodles', unit: '70g', price: 14, cost: 11, stock: 34, reorderLevel: 15, expiryDate: isoDaysFromNow(95), batchNumber: 'MG-2411', imageUrl: makeProductThumb('Maggi', '#EAB308', '#1F2937') },
    { id: 'p02', name: 'Parle-G Gold Biscuits 100g', category: 'Biscuits', unit: '100g', price: 10, cost: 8, stock: 42, reorderLevel: 15, expiryDate: isoDaysFromNow(22), batchNumber: 'PG-0892', imageUrl: makeProductThumb('Parle-G', '#F59E0B', '#1F2937') },
    { id: 'p03', name: 'Amul Taaza Toned Milk 500ml', category: 'Dairy', unit: '500ml', price: 27, cost: 24, stock: 6, reorderLevel: 12, expiryDate: isoDaysFromNow(2), batchNumber: 'AM-1204', imageUrl: makeProductThumb('Amul Milk', '#2563EB') },
    { id: 'p04', name: 'Amul Butter 100g', category: 'Dairy', unit: '100g', price: 58, cost: 51, stock: 14, reorderLevel: 6, expiryDate: isoDaysFromNow(18), batchNumber: 'AB-4410', imageUrl: makeProductThumb('Butter', '#FBBF24', '#1F2937') },
    { id: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', category: 'Staples', unit: '5kg', price: 245, cost: 215, stock: 9, reorderLevel: 5, expiryDate: isoDaysFromNow(60), batchNumber: 'AA-7712', imageUrl: makeProductThumb('Atta 5kg', '#D97706') },
    { id: 'p06', name: 'Tata Salt 1kg', category: 'Staples', unit: '1kg', price: 28, cost: 23, stock: 26, reorderLevel: 10, imageUrl: makeProductThumb('Tata Salt', '#0EA5E9') },
    { id: 'p07', name: 'Fortune Sunlite Oil 1L', category: 'Oils', unit: '1L', price: 145, cost: 128, stock: 7, reorderLevel: 8, expiryDate: isoDaysFromNow(120), batchNumber: 'FO-9910', imageUrl: makeProductThumb('Fortune Oil', '#F97316') },
    { id: 'p08', name: 'India Gate Basmati Rice 1kg', category: 'Staples', unit: '1kg', price: 115, cost: 95, stock: 16, reorderLevel: 6, imageUrl: makeProductThumb('Basmati', '#10B981') },
    { id: 'p09', name: 'Toor Dal 1kg', category: 'Staples', unit: '1kg', price: 165, cost: 142, stock: 11, reorderLevel: 6, imageUrl: makeProductThumb('Toor Dal', '#CA8A04') },
    { id: 'p10', name: 'Sugar (Cheeni) 1kg', category: 'Staples', unit: '1kg', price: 46, cost: 40, stock: 22, reorderLevel: 10, imageUrl: makeProductThumb('Sugar', '#64748B') },
    { id: 'p11', name: 'Brooke Bond Red Label Tea 250g', category: 'Beverages', unit: '250g', price: 140, cost: 118, stock: 12, reorderLevel: 6, expiryDate: isoDaysFromNow(140), batchNumber: 'RL-3021', imageUrl: makeProductThumb('Red Label', '#DC2626') },
    { id: 'p12', name: 'Nescafe Classic Coffee 50g', category: 'Beverages', unit: '50g', price: 175, cost: 148, stock: 5, reorderLevel: 5, imageUrl: makeProductThumb('Nescafe', '#78350F') },
    { id: 'p13', name: 'Britannia Good Day Cashew 100g', category: 'Biscuits', unit: '100g', price: 25, cost: 20, stock: 24, reorderLevel: 10, expiryDate: isoDaysFromNow(25), batchNumber: 'GD-1182', imageUrl: makeProductThumb('Good Day', '#EA580C') },
    { id: 'p14', name: 'Haldiram Aloo Bhujia 200g', category: 'Snacks & Noodles', unit: '200g', price: 52, cost: 41, stock: 18, reorderLevel: 8, expiryDate: isoDaysFromNow(5), batchNumber: 'HB-5501', imageUrl: makeProductThumb('Bhujia', '#B91C1C') },
    { id: 'p15', name: 'Lays Classic Salted 50g', category: 'Snacks & Noodles', unit: '50g', price: 20, cost: 16, stock: 4, reorderLevel: 10, imageUrl: makeProductThumb('Lays', '#EAB308', '#1F2937') },
    { id: 'p16', name: 'Kurkure Masala Munch 75g', category: 'Snacks & Noodles', unit: '75g', price: 20, cost: 16, stock: 19, reorderLevel: 10, imageUrl: makeProductThumb('Kurkure', '#F97316') },
    { id: 'p17', name: 'Coca-Cola 750ml', category: 'Beverages', unit: '750ml', price: 40, cost: 33, stock: 15, reorderLevel: 8, imageUrl: makeProductThumb('Coke', '#DC2626') },
    { id: 'p18', name: 'Frooti Mango Drink 200ml', category: 'Beverages', unit: '200ml', price: 10, cost: 8, stock: 30, reorderLevel: 12, imageUrl: makeProductThumb('Frooti', '#F59E0B') },
    { id: 'p19', name: 'Surf Excel Easy Wash 500g', category: 'Home Care', unit: '500g', price: 68, cost: 56, stock: 13, reorderLevel: 6, imageUrl: makeProductThumb('Surf Excel', '#1D4ED8') },
    { id: 'p20', name: 'Vim Dishwash Bar 200g', category: 'Home Care', unit: '200g', price: 20, cost: 16, stock: 21, reorderLevel: 8, imageUrl: makeProductThumb('Vim Bar', '#65A30D') },
    { id: 'p21', name: 'Harpic Toilet Cleaner 500ml', category: 'Home Care', unit: '500ml', price: 98, cost: 80, stock: 8, reorderLevel: 5, imageUrl: makeProductThumb('Harpic', '#1E40AF') },
    { id: 'p22', name: 'Dettol Original Soap 125g', category: 'Personal Care', unit: '125g', price: 42, cost: 34, stock: 17, reorderLevel: 8, imageUrl: makeProductThumb('Dettol', '#15803D') },
    { id: 'p23', name: 'Colgate Strong Teeth 100g', category: 'Personal Care', unit: '100g', price: 65, cost: 52, stock: 14, reorderLevel: 6, imageUrl: makeProductThumb('Colgate', '#B91C1C') },
    { id: 'p24', name: 'Clinic Plus Shampoo 175ml', category: 'Personal Care', unit: '175ml', price: 110, cost: 88, stock: 9, reorderLevel: 5, imageUrl: makeProductThumb('Clinic+', '#0284C7') },
    { id: 'p25', name: 'Parachute Coconut Oil 200ml', category: 'Personal Care', unit: '200ml', price: 85, cost: 70, stock: 11, reorderLevel: 5, imageUrl: makeProductThumb('Parachute', '#0369A1') },
    { id: 'p26', name: 'Cadbury Dairy Milk 50g', category: 'Snacks & Noodles', unit: '50g', price: 45, cost: 36, stock: 3, reorderLevel: 8, imageUrl: makeProductThumb('Dairy Milk', '#5B21B6') },
    { id: 'p27', name: 'Amul Dahi Cup 200g', category: 'Dairy', unit: '200g', price: 25, cost: 21, stock: 10, reorderLevel: 6, expiryDate: isoDaysFromNow(-1), batchNumber: 'AD-1198', imageUrl: makeProductThumb('Amul Dahi', '#2563EB') },
    { id: 'p28', name: 'Brown Bread 400g', category: 'Dairy', unit: '400g', price: 45, cost: 36, stock: 0, reorderLevel: 6, imageUrl: makeProductThumb('Bread', '#92400E') },
    { id: 'p29', name: 'Everest Garam Masala 100g', category: 'Staples', unit: '100g', price: 82, cost: 66, stock: 12, reorderLevel: 5, imageUrl: makeProductThumb('Masala', '#991B1B') },
    { id: 'p30', name: 'Kissan Fresh Tomato Ketchup 500g', category: 'Snacks & Noodles', unit: '500g', price: 115, cost: 92, stock: 7, reorderLevel: 4, imageUrl: makeProductThumb('Ketchup', '#DC2626') },
  ];

  const customers: Customer[] = [
    { id: 'c01', name: 'Ramesh Verma', phone: '9829011223', dueAmount: 640, dueSince: isoDaysAgo(9).slice(0, 10), dueDate: isoDaysFromNow(2), payments: [{ id: 'pay01', amount: 200, date: isoDaysAgo(4).slice(0, 10), note: 'Part UPI (Sample)' }] },
    { id: 'c02', name: 'Sunita Sharma', phone: '9829044556', dueAmount: 420, dueSince: isoDaysAgo(5).slice(0, 10), dueDate: isoDaysFromNow(5), payments: [] },
    { id: 'c03', name: 'Mahesh Choudhary', phone: '9828177889', dueAmount: 1150, dueSince: isoDaysAgo(16).slice(0, 10), dueDate: isoDaysFromNow(-2), payments: [{ id: 'pay02', amount: 350, date: isoDaysAgo(7).slice(0, 10), note: 'Cash part payment (Sample)' }] },
    { id: 'c04', name: 'Anita Agarwal', phone: '9829233441', dueAmount: 290, dueSince: isoDaysAgo(3).slice(0, 10), dueDate: isoDaysFromNow(7), payments: [] },
    { id: 'c05', name: 'Vikram Singh', phone: '9784512340', dueAmount: 530, dueSince: isoDaysAgo(11).slice(0, 10), dueDate: isoDaysFromNow(-1), payments: [] },
    { id: 'c06', name: 'Pooja Meena', phone: '9660088776', dueAmount: 185, dueSince: isoDaysAgo(2).slice(0, 10), dueDate: isoDaysFromNow(8), payments: [] },
  ];

  const sales: Sale[] = [
    // Last 7 days (this week)
    { id: 's01', items: [{ productId: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', qty: 4, price: 245, total: 980 }, { productId: 'p07', name: 'Fortune Sunlite Oil 1L', qty: 3, price: 145, total: 435 }], total: 1415, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(0, 10) },
    { id: 's02', items: [{ productId: 'p01', name: 'Maggi 2-Minute Noodles 70g', qty: 8, price: 14, total: 112 }, { productId: 'p03', name: 'Amul Taaza Toned Milk 500ml', qty: 6, price: 27, total: 162 }], total: 274, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(0, 14) },
    { id: 's03', items: [{ productId: 'p08', name: 'India Gate Basmati Rice 1kg', qty: 5, price: 115, total: 575 }, { productId: 'p09', name: 'Toor Dal 1kg', qty: 4, price: 165, total: 660 }], total: 1235, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(1, 12) },
    { id: 's04', items: [{ productId: 'p11', name: 'Brooke Bond Red Label Tea 250g', qty: 4, price: 140, total: 560 }, { productId: 'p10', name: 'Sugar (Cheeni) 1kg', qty: 6, price: 46, total: 276 }], total: 836, paymentStatus: 'credit', customerId: 'c02', customerName: 'Sunita Sharma', createdAt: isoDaysAgo(1, 18) },
    { id: 's05', items: [{ productId: 'p19', name: 'Surf Excel Easy Wash 500g', qty: 6, price: 68, total: 408 }, { productId: 'p21', name: 'Harpic Toilet Cleaner 500ml', qty: 4, price: 98, total: 392 }], total: 800, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(2, 11) },
    { id: 's06', items: [{ productId: 'p14', name: 'Haldiram Aloo Bhujia 200g', qty: 8, price: 52, total: 416 }, { productId: 'p17', name: 'Coca-Cola 750ml', qty: 10, price: 40, total: 400 }], total: 816, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(2, 19) },
    { id: 's07', items: [{ productId: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', qty: 5, price: 245, total: 1225 }, { productId: 'p04', name: 'Amul Butter 100g', qty: 5, price: 58, total: 290 }], total: 1515, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(3, 13) },
    { id: 's08', items: [{ productId: 'p24', name: 'Clinic Plus Shampoo 175ml', qty: 4, price: 110, total: 440 }, { productId: 'p25', name: 'Parachute Coconut Oil 200ml', qty: 4, price: 85, total: 340 }], total: 780, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(4, 16) },
    { id: 's09', items: [{ productId: 'p12', name: 'Nescafe Classic Coffee 50g', qty: 3, price: 175, total: 525 }, { productId: 'p26', name: 'Cadbury Dairy Milk 50g', qty: 8, price: 45, total: 360 }], total: 885, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(5, 17) },
    { id: 's10', items: [{ productId: 'p09', name: 'Toor Dal 1kg', qty: 6, price: 165, total: 990 }, { productId: 'p07', name: 'Fortune Sunlite Oil 1L', qty: 5, price: 145, total: 725 }], total: 1715, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(6, 11) },

    // Prior 7 days (last week)
    { id: 's11', items: [{ productId: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', qty: 3, price: 245, total: 735 }, { productId: 'p08', name: 'India Gate Basmati Rice 1kg', qty: 4, price: 115, total: 460 }], total: 1195, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(8, 12) },
    { id: 's12', items: [{ productId: 'p07', name: 'Fortune Sunlite Oil 1L', qty: 4, price: 145, total: 580 }, { productId: 'p06', name: 'Tata Salt 1kg', qty: 10, price: 28, total: 280 }], total: 860, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(8, 18) },
    { id: 's13', items: [{ productId: 'p23', name: 'Colgate Strong Teeth 100g', qty: 6, price: 65, total: 390 }, { productId: 'p22', name: 'Dettol Original Soap 125g', qty: 8, price: 42, total: 336 }], total: 726, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(9, 10) },
    { id: 's14', items: [{ productId: 'p01', name: 'Maggi 2-Minute Noodles 70g', qty: 15, price: 14, total: 210 }, { productId: 'p02', name: 'Parle-G Gold Biscuits 100g', qty: 20, price: 10, total: 200 }], total: 410, paymentStatus: 'credit', customerId: 'c01', customerName: 'Ramesh Verma', createdAt: isoDaysAgo(9, 17) },
    { id: 's15', items: [{ productId: 'p09', name: 'Toor Dal 1kg', qty: 5, price: 165, total: 825 }, { productId: 'p10', name: 'Sugar (Cheeni) 1kg', qty: 8, price: 46, total: 368 }], total: 1193, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(10, 11) },
    { id: 's16', items: [{ productId: 'p14', name: 'Haldiram Aloo Bhujia 200g', qty: 6, price: 52, total: 312 }, { productId: 'p30', name: 'Kissan Fresh Tomato Ketchup 500g', qty: 4, price: 115, total: 460 }], total: 772, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(11, 15) },
    { id: 's17', items: [{ productId: 'p11', name: 'Brooke Bond Red Label Tea 250g', qty: 5, price: 140, total: 700 }, { productId: 'p13', name: 'Britannia Good Day Cashew 100g', qty: 12, price: 25, total: 300 }], total: 1000, paymentStatus: 'upi', customerId: null, createdAt: isoDaysAgo(12, 12) },
    { id: 's18', items: [{ productId: 'p05', name: 'Aashirvaad Shudh Chakki Atta 5kg', qty: 4, price: 245, total: 980 }, { productId: 'p29', name: 'Everest Garam Masala 100g', qty: 6, price: 82, total: 492 }], total: 1472, paymentStatus: 'cash', customerId: null, createdAt: isoDaysAgo(13, 14) },
  ];

  const reviews: Review[] = [
    { id: 'r01', rating: 5, text: 'Fresh Amul milk every morning at 7 AM, very polite uncle.', source: 'Google', date: isoDaysAgo(1).slice(0, 10) },
    { id: 'r02', rating: 5, text: 'Best kirana shop in our colony. Quick UPI billing.', source: 'Google', date: isoDaysAgo(2).slice(0, 10) },
    { id: 'r03', rating: 4, text: 'Good stock of daily staples, sometimes bread runs out by evening.', source: 'Google', date: isoDaysAgo(3).slice(0, 10) },
    { id: 'r04', rating: 2, text: 'Brown bread and Lays were out of stock twice this week.', source: 'WhatsApp', date: isoDaysAgo(4).slice(0, 10) },
    { id: 'r05', rating: 5, text: 'Home delivery within 20 mins on WhatsApp order. Super helpful!', source: 'Google', date: isoDaysAgo(5).slice(0, 10) },
    { id: 'r06', rating: 4, text: 'Fair prices on atta and dal, clean shop.', source: 'Justdial', date: isoDaysAgo(6).slice(0, 10) },
    { id: 'r07', rating: 5, text: 'Always has Maggi, biscuits and cold drinks chilled.', source: 'Google', date: isoDaysAgo(7).slice(0, 10) },
    { id: 'r08', rating: 3, text: 'Evening rush takes a bit long at the counter.', source: 'Google', date: isoDaysAgo(8).slice(0, 10) },
    { id: 'r09', rating: 5, text: 'Trusted neighborhood store for 10+ years.', source: 'Google', date: isoDaysAgo(9).slice(0, 10) },
    { id: 'r10', rating: 4, text: 'Good discounts on bulk rice and oil.', source: 'Justdial', date: isoDaysAgo(10).slice(0, 10) },
    { id: 'r11', rating: 5, text: 'Very convenient khata/udhaar system for regular families.', source: 'WhatsApp', date: isoDaysAgo(11).slice(0, 10) },
    { id: 'r12', rating: 4, text: 'Nice collection of Haldiram snacks.', source: 'Google', date: isoDaysAgo(12).slice(0, 10) },
    { id: 'r13', rating: 2, text: 'Waiting for Fortune oil 1L restock since yesterday.', source: 'WhatsApp', date: isoDaysAgo(12).slice(0, 10) },
    { id: 'r14', rating: 5, text: 'Polite staff and genuine MRP products.', source: 'Google', date: isoDaysAgo(13).slice(0, 10) },
    { id: 'r15', rating: 4, text: 'Great for quick morning essentials.', source: 'Google', date: isoDaysAgo(14).slice(0, 10) },
  ];

  const invoices: SupplierInvoice[] = [
    {
      id: 'inv-sample-01',
      supplierName: 'Mahaveer Wholesale Distributors',
      invoiceNumber: 'MWD-2026-1042',
      invoiceDate: isoDaysAgo(12).slice(0, 10),
      items: [
        { rawName: 'Fortune Sunlite Oil 1L', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', qty: 12, rate: 118, taxPct: 5, lineTotal: 1486.8 },
        { rawName: 'Aashirvaad Atta 5kg', productId: 'p05', productName: 'Aashirvaad Shudh Chakki Atta 5kg', unit: '5kg', qty: 10, rate: 205, taxPct: 5, lineTotal: 2152.5 },
      ],
      subtotal: 3466,
      taxTotal: 173.3,
      total: 3639.3,
      computedTotal: 3639.3,
      totalMismatch: false,
      confirmedAt: isoDaysAgo(12),
      isSample: true,
    },
  ];

  const purchaseRates: PurchaseRateEntry[] = [
    { id: 'pr-01', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', supplierName: 'Mahaveer Wholesale Distributors', rate: 114, invoiceId: 'inv-old-01', date: isoDaysAgo(25).slice(0, 10), isSample: true },
    { id: 'pr-02', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', supplierName: 'Mahaveer Wholesale Distributors', rate: 118, invoiceId: 'inv-sample-01', date: isoDaysAgo(12).slice(0, 10), isSample: true },
    { id: 'pr-03', productId: 'p07', productName: 'Fortune Sunlite Oil 1L', unit: '1L', supplierName: 'Mahaveer Wholesale Distributors', rate: 134, invoiceId: 'inv-sample-02', date: isoDaysAgo(2).slice(0, 10), isSample: true },
    { id: 'pr-04', productId: 'p05', productName: 'Aashirvaad Shudh Chakki Atta 5kg', unit: '5kg', supplierName: 'Mahaveer Wholesale Distributors', rate: 205, invoiceId: 'inv-sample-01', date: isoDaysAgo(12).slice(0, 10), isSample: true },
    { id: 'pr-05', productId: 'p05', productName: 'Aashirvaad Shudh Chakki Atta 5kg', unit: '5kg', supplierName: 'Mahaveer Wholesale Distributors', rate: 215, invoiceId: 'inv-sample-02', date: isoDaysAgo(2).slice(0, 10), isSample: true },
    { id: 'pr-06', productId: 'p09', productName: 'Toor Dal 1kg', unit: '1kg', supplierName: 'Jaipur Agro Traders', rate: 128, invoiceId: 'inv-old-02', date: isoDaysAgo(18).slice(0, 10), isSample: true },
    { id: 'pr-07', productId: 'p09', productName: 'Toor Dal 1kg', unit: '1kg', supplierName: 'Jaipur Agro Traders', rate: 146, invoiceId: 'inv-sample-03', date: isoDaysAgo(1).slice(0, 10), isSample: true },
  ];

  return {
    shopProfile,
    products,
    sales,
    customers,
    reviews,
    invoices,
    purchaseRates,
    priceAlertThresholdPct: 10,
  };
}
