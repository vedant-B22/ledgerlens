import React, { useState } from 'react';
import { Package, Users, Receipt, Star, CheckCircle2, MessageCircle, Plus, TrendingUp, Clock } from 'lucide-react';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { PriceWatchPanel } from './PriceWatchPanel';
import { ExpiryRescuePanel } from './ExpiryRescuePanel';

export const ControlZone: React.FC = () => {
  const { snapshot, updateFromMutation, showToast } = useBizTwin();
  const [tab, setTab] = useState<'inventory' | 'priceWatch' | 'expiry' | 'dues' | 'sales' | 'reviews'>('inventory');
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#F4F7FA]">Control Center</h2>
          <p className="text-xs text-[#93A1B3]">
            Live inventory, credit book, sales history, and reviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-[#141B24] border border-[#243041] p-1 rounded-[12px]">
          {[
            { id: 'inventory', label: 'Stock', icon: Package },
            { id: 'priceWatch', label: 'Price Watch', icon: TrendingUp },
            { id: 'expiry', label: 'Expiry Rescue', icon: Clock },
            { id: 'dues', label: 'Credit Book', icon: Users },
            { id: 'sales', label: 'Sales', icon: Receipt },
            { id: 'reviews', label: 'Reviews', icon: Star },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-bold transition duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#2EE6A6] text-[#0B0F14]'
                    : 'text-[#93A1B3] hover:text-[#F4F7FA]'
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {snapshot.products.map((p) => {
            const isOut = p.stock <= 0;
            const isLow = p.stock > 0 && p.stock <= p.reorderLevel;
            return (
              <div
                key={p.id}
                className="bg-[#141B24] rounded-[16px] border border-[#243041] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {p.imageUrl && (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-11 h-11 rounded-[10px] object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#F4F7FA] truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-[#93A1B3]">
                      {p.category} • ₹{p.price}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <div className="font-heading text-lg font-bold text-[#F4F7FA] tabular-nums">
                    {p.stock}
                  </div>
                  {p.removedFromSale ? (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FF5C6C]/15 text-[#FF5C6C]">
                      Removed
                    </span>
                  ) : isOut ? (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FF5C6C]/15 text-[#FF5C6C]">
                      Out
                    </span>
                  ) : isLow ? (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FFB020]/15 text-[#FFB020]">
                      Low ({p.reorderLevel})
                    </span>
                  ) : (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#2EE6A6]/15 text-[#2EE6A6]">
                      OK
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'priceWatch' && <PriceWatchPanel />}

      {tab === 'expiry' && <ExpiryRescuePanel />}

      {tab === 'dues' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {snapshot.customers.map((c) => {
            const reminderText = `Namaste ${c.name} ji, ${snapshot.shopProfile.name} se yaad dilana tha ki aapka ₹${c.dueAmount} udhaar baaki hai. Kripya UPI ya cash se clear kar dein. Dhanyavaad!`;
            return (
              <div
                key={c.id}
                className="bg-[#141B24] rounded-[16px] border border-[#243041] p-4 flex items-center justify-between gap-3 shadow-md"
              >
                <div>
                  <div className="font-heading font-bold text-[#F4F7FA]">{c.name}</div>
                  <div className="text-xs text-[#93A1B3]">
                    {c.phone || 'No phone'} •{' '}
                    {c.dueSince ? `Due since ${c.dueSince}` : 'Clear'}
                  </div>
                  <div className="mt-1.5 font-heading text-lg font-bold text-[#FFB020] tabular-nums">
                    ₹{c.dueAmount.toLocaleString('en-IN')}
                  </div>
                </div>
                {c.dueAmount > 0 && (
                  <div className="flex flex-col gap-2">
                    <a
                      href={buildWhatsAppUrl(reminderText, c.phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[12px] bg-[#2EE6A6] text-[#0B0F14] text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Remind
                    </a>
                    <button
                      onClick={() => handleSettle(c.id, c.dueAmount)}
                      disabled={settlingId === c.id}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] text-xs font-semibold cursor-pointer"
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
        <div className="bg-[#141B24] rounded-[16px] border border-[#243041] divide-y divide-[#243041] shadow-md">
          {snapshot.sales.slice(0, 20).map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-[#F4F7FA]">
                  {s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                </div>
                <div className="text-xs text-[#93A1B3] mt-0.5">
                  {new Date(s.createdAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                  {s.customerName ? ` • ${s.customerName}` : ''}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-heading font-bold text-[#F4F7FA] tabular-nums">
                  ₹{s.total}
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    s.paymentStatus === 'credit'
                      ? 'bg-[#FFB020]/15 text-[#FFB020]'
                      : s.paymentStatus === 'upi'
                        ? 'bg-[#7C6CFF]/15 text-[#7C6CFF]'
                        : 'bg-[#2EE6A6]/15 text-[#2EE6A6]'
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
            className="bg-[#141B24] rounded-[16px] border border-[#243041] p-4 shadow-md space-y-3"
          >
            <div className="text-sm font-bold text-[#F4F7FA]">
              Add New Customer Review (updates Health Score live)
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] text-sm bg-[#0B0F14] text-[#F4F7FA]"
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
                className="flex-1 min-w-[200px] min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm"
              />
              <button
                type="submit"
                disabled={submittingReview || !reviewText.trim()}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#2EE6A6] text-[#0B0F14] text-sm font-bold disabled:opacity-50 cursor-pointer"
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
                className="bg-[#141B24] rounded-[16px] border border-[#243041] p-4 shadow-md"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[#FFB020] font-bold text-sm">
                    {'★'.repeat(r.rating)}
                    {'☆'.repeat(5 - r.rating)}
                  </span>
                  <span className="text-xs text-[#93A1B3]">
                    {r.source} • {r.date}
                  </span>
                </div>
                <p className="text-sm text-[#F4F7FA]/90">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
