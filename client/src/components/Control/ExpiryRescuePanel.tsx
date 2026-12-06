import React, { useState } from 'react';
import {
  Clock,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Camera,
  Image as ImageIcon,
  Save,
} from 'lucide-react';
import type { Product } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export const ExpiryRescuePanel: React.FC = () => {
  const {
    snapshot,
    demoMode,
    updateFromMutation,
    showToast,
    setPosterPrefill,
    setActiveZone,
  } = useBizTwin();

  const [selectedProductId, setSelectedProductId] = useState<string>('p03');
  const [expiryInput, setExpiryInput] = useState<string>('');
  const [batchInput, setBatchInput] = useState<string>('');
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!snapshot) return null;

  const productsWithExpiry = snapshot.products
    .filter((p) => Boolean(p.expiryDate))
    .map((p) => ({ product: p, days: daysUntil(p.expiryDate!) }))
    .sort((a, b) => a.days - b.days);

  const expiredItems = productsWithExpiry.filter((x) => x.days < 0);
  const within7Days = productsWithExpiry.filter((x) => x.days >= 0 && x.days <= 7);
  const within30Days = productsWithExpiry.filter((x) => x.days > 7 && x.days <= 30);

  const handlePhotoRead = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReadingPhoto(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.readExpiryPhoto({
          imageBase64: reader.result as string,
          mimeType: file.type || 'image/jpeg',
          demoMode,
        });
        setExpiryInput(res.expiryDate);
        setBatchInput(res.batchNumber);
        showToast('Expiry & batch read from photo — please confirm below.');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to read photo');
      } finally {
        setReadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveExpiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !expiryInput) return;
    setSaving(true);
    try {
      const res = await api.updateProductExpiry(selectedProductId, {
        expiryDate: expiryInput,
        batchNumber: batchInput || null,
        removedFromSale: daysUntil(expiryInput) < 0 ? undefined : false,
      });
      updateFromMutation(res.snapshot, res.health);
      showToast('Expiry date & batch saved!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save expiry');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRemoved = async (prod: Product) => {
    try {
      const res = await api.updateProductExpiry(prod.id, {
        removedFromSale: !prod.removedFromSale,
      });
      updateFromMutation(res.snapshot, res.health);
      showToast(
        prod.removedFromSale
          ? `${prod.name} restored to sale.`
          : `${prod.name} marked "Remove from sale".`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update product');
    }
  };

  const handleClearancePoster = (prod: Product, discountPct: number) => {
    const offerPrice = Math.round(prod.price * (1 - discountPct / 100));
    setPosterPrefill({
      productId: prod.id,
      offerText: `Freshness Clearance! ${prod.name} at ₹${offerPrice} (${discountPct}% OFF — Today Only!)`,
    });
    setActiveZone('grow');
  };

  const renderBucket = (
    title: string,
    items: Array<{ product: Product; days: number }>,
    tone: 'danger' | 'warning' | 'info'
  ) => {
    const borderCls =
      tone === 'danger'
        ? 'border-[#FF5C6C]/50'
        : tone === 'warning'
          ? 'border-[#FFB020]/50'
          : 'border-[#7C6CFF]/40';

    return (
      <div className={`rounded-[16px] bg-[#141B24] border p-4 space-y-3 ${borderCls}`}>
        <div className="flex items-center justify-between">
          <h4 className="font-heading font-bold text-sm text-[#F4F7FA]">{title}</h4>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#0B0F14] border border-[#243041] text-[#F4F7FA] tabular-nums">
            {items.length}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-[#93A1B3] py-2">No items in this window.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map(({ product, days }) => {
              const isExpired = days < 0;
              const discountPct = days <= 7 ? 25 : 15;
              const clearancePrice = Math.round(product.price * (1 - discountPct / 100));
              const unitMargin = clearancePrice - product.cost;
              const totalRecovery = clearancePrice * product.stock;

              return (
                <div
                  key={product.id}
                  className="rounded-[12px] bg-[#0B0F14] border border-[#243041] p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-[#F4F7FA]">
                        {product.name}
                      </div>
                      <div className="text-xs text-[#93A1B3] tabular-nums">
                        Batch: {product.batchNumber || '—'} • Exp: {product.expiryDate} • Stock: {product.stock}
                      </div>
                    </div>

                    {isExpired ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FF5C6C]/15 text-[#FF5C6C] text-xs font-bold">
                        Expired ({Math.abs(days)}d ago)
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFB020]/15 text-[#FFB020] text-xs font-bold tabular-nums">
                        {days === 0 ? 'Expires today' : `${days}d left`}
                      </span>
                    )}
                  </div>

                  {isExpired ? (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[#FF5C6C] flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Do not sell expired stock
                      </span>
                      <button
                        onClick={() => handleMarkRemoved(product)}
                        className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-bold cursor-pointer ${
                          product.removedFromSale
                            ? 'bg-[#2EE6A6]/15 text-[#2EE6A6] border border-[#2EE6A6]/30'
                            : 'bg-[#FF5C6C] text-[#F4F7FA]'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        {product.removedFromSale ? 'Removed from sale ✓' : 'Remove from sale'}
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-[10px] bg-[#141B24] border border-[#243041] p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs tabular-nums">
                        <div className="font-bold text-[#2EE6A6]">
                          Suggested: {discountPct}% OFF → ₹{clearancePrice} (MRP ₹{product.price})
                        </div>
                        <div className="text-[#93A1B3]">
                          Margin impact: {unitMargin >= 0 ? `+₹${unitMargin}` : `-₹${Math.abs(unitMargin)}`}/unit vs cost ₹{product.cost} • Recovers ₹{totalRecovery}
                        </div>
                      </div>
                      <button
                        onClick={() => handleClearancePoster(product, discountPct)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#7C6CFF] text-[#F4F7FA] text-xs font-bold cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Clearance Poster
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Add/Update Expiry Form */}
      <form
        onSubmit={handleSaveExpiry}
        className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-bold text-[#F4F7FA] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#2EE6A6]" />
              Expiry Rescue — Log Batch &amp; Expiry
            </h3>
            <p className="text-xs text-[#93A1B3]">
              Enter manually or read from a pack photo, then confirm.
            </p>
          </div>
          <label className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-xs font-bold text-[#F4F7FA] cursor-pointer">
            <Camera className="w-4 h-4 text-[#2EE6A6]" />
            {readingPhoto ? 'Reading Photo...' : 'Read Expiry from Photo'}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoRead}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-xs"
          >
            {snapshot.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={expiryInput}
            onChange={(e) => setExpiryInput(e.target.value)}
            required
            className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-xs"
          />

          <input
            type="text"
            value={batchInput}
            onChange={(e) => setBatchInput(e.target.value)}
            placeholder="Batch # (e.g. AM-1204)"
            className="min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-xs"
          />

          <button
            type="submit"
            disabled={saving || !expiryInput}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#2EE6A6] text-[#0B0F14] text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Confirm &amp; Save
          </button>
        </div>
      </form>

      {/* Summary Buckets */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[12px] bg-[#141B24] border border-[#FF5C6C]/40 p-3 text-center">
          <div className="font-heading text-2xl font-bold text-[#FF5C6C] tabular-nums">
            {expiredItems.length}
          </div>
          <div className="text-xs text-[#93A1B3]">Expired</div>
        </div>
        <div className="rounded-[12px] bg-[#141B24] border border-[#FFB020]/40 p-3 text-center">
          <div className="font-heading text-2xl font-bold text-[#FFB020] tabular-nums">
            {within7Days.length}
          </div>
          <div className="text-xs text-[#93A1B3]">Expiring ≤ 7d</div>
        </div>
        <div className="rounded-[12px] bg-[#141B24] border border-[#7C6CFF]/40 p-3 text-center">
          <div className="font-heading text-2xl font-bold text-[#7C6CFF] tabular-nums">
            {within30Days.length}
          </div>
          <div className="text-xs text-[#93A1B3]">Expiring ≤ 30d</div>
        </div>
      </div>

      {renderBucket('Expired — Remove from Sale', expiredItems, 'danger')}
      {renderBucket('Expiring in 7 Days — Urgent Clearance', within7Days, 'warning')}
      {renderBucket('Expiring in 30 Days — Early Offer', within30Days, 'info')}
    </div>
  );
};
