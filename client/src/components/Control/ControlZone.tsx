import React, { useState } from 'react';
import { Package, Users, Receipt, Star, CheckCircle2, MessageCircle, Plus } from 'lucide-react';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export const ControlZone: React.FC = () => {
  const { snapshot, updateFromMutation, showToast } = useBizTwin();
  const [tab, setTab] = useState<'inventory' | 'dues' | 'sales' | 'reviews'>('inventory');
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  if (!snapshot) return null;

  const handleSettle = async (customerId: string, amount: number) => {
    setSettlingId(customerId);
    try {
      const res = await api.settleDue(customerId, amount);
      updateFromMutation(res.snapshot, res.health);
      showToast(`Settled ₹${amount} due! Health Score updated.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to settle due');
    } finally {
      setSettlingId(null);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await api.addReview(reviewRating, reviewText);
      updateFromMutation(res.snapshot, res.health);
      setReviewText('');
      showToast('Review added! Health Score updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Control Center</h2>
          <p className="text-xs text-slate-500">
            Live inventory, customer udhaar, sales history, and reviews.
          </p>
        </div>
        <div className="flex gap-1.5 bg-slate-200/70 p-1 rounded-xl">
          {[
            { id: 'inventory', label: 'Stock', icon: Package },
            { id: 'dues', label: 'Dues', icon: Users },
            { id: 'sales', label: 'Sales', icon: Receipt },
            { id: 'reviews', label: 'Reviews', icon: Star },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshot.products.map((p) => {
                  const isOut = p.stock <= 0;
                  const isLow = p.stock > 0 && p.stock <= p.reorderLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-medium text-slate-900 flex items-center gap-2.5">
                        {p.imageUrl && (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-8 h-8 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <span>{p.name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs">{p.category}</td>
                      <td className="px-4 py-2.5 font-semibold">₹{p.price}</td>
                      <td className="px-4 py-2.5 font-bold">{p.stock}</td>
                      <td className="px-4 py-2.5">
                        {isOut ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                            Out of stock
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                            Low (min {p.reorderLevel})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'dues' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {snapshot.customers.map((c) => {
            const reminderText = `Namaste ${c.name} ji, ${snapshot.shopProfile.name} se yaad dilana tha ki aapka ₹${c.dueAmount} udhaar baaki hai. Kripya UPI ya cash se clear kar dein. Dhanyavaad!`;
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 shadow-sm"
              >
                <div>
                  <div className="font-bold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {c.phone || 'No phone'} •{' '}
                    {c.dueSince ? `Due since ${c.dueSince}` : 'Clear'}
                  </div>
                  <div className="mt-1.5 text-lg font-extrabold text-rose-600">
                    ₹{c.dueAmount.toLocaleString('en-IN')}
                  </div>
                </div>
                {c.dueAmount > 0 && (
                  <div className="flex flex-col gap-2">
                    <a
                      href={buildWhatsAppUrl(reminderText, c.phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Remind
                    </a>
                    <button
                      onClick={() => handleSettle(c.id, c.dueAmount)}
                      disabled={settlingId === c.id}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Paid
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'sales' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
          {snapshot.sales.slice(0, 20).map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-slate-900">
                  {s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {new Date(s.createdAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                  {s.customerName ? ` • ${s.customerName}` : ''}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-slate-900">₹{s.total}</div>
                <span
                  className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    s.paymentStatus === 'credit'
                      ? 'bg-amber-100 text-amber-800'
                      : s.paymentStatus === 'upi'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {s.paymentStatus}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddReview}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
          >
            <div className="text-sm font-bold text-slate-900">
              Add New Customer Review (updates Health Score live)
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} ★
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="e.g. Fresh milk and quick billing!"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={submittingReview || !reviewText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {snapshot.reviews.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-amber-500 font-bold text-sm">
                    {'★'.repeat(r.rating)}
                    {'☆'.repeat(5 - r.rating)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {r.source} • {r.date}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
