import React, { useEffect, useState } from 'react';
import { TrendingUp, AlertTriangle, CheckCircle2, Sliders } from 'lucide-react';
import type { PurchaseRateEntry } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';

interface GroupedRateSeries {
  key: string;
  productId: string;
  productName: string;
  unit: string;
  supplierName: string;
  entries: PurchaseRateEntry[];
  firstRate: number;
  latestRate: number;
  pctChange: number;
  sellingPrice: number;
  oldMarginPct: number;
  newMarginPct: number;
  isAlert: boolean;
  hasSample: boolean;
}

export const PriceWatchPanel: React.FC = () => {
  const { snapshot, updateFromMutation, showToast } = useBizTwin();
  const [thresholdInput, setThresholdInput] = useState<number>(
    snapshot?.priceAlertThresholdPct ?? 10
  );
  const [savingThreshold, setSavingThreshold] = useState(false);

  useEffect(() => {
    setThresholdInput(snapshot?.priceAlertThresholdPct ?? 10);
  }, [snapshot?.priceAlertThresholdPct]);

  if (!snapshot) return null;

  const threshold = snapshot.priceAlertThresholdPct ?? 10;
  const rates = snapshot.purchaseRates || [];

  // Group by productId + unit + supplierName
  const map = new Map<string, PurchaseRateEntry[]>();
  for (const r of rates) {
    const key = `${r.productId}__${r.unit}__${r.supplierName}`;
    const list = map.get(key) || [];
    list.push(r);
    map.set(key, list);
  }

  const series: GroupedRateSeries[] = [];
  for (const [key, list] of map.entries()) {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    const prod = snapshot.products.find((p) => p.id === first.productId);
    const sellingPrice = prod?.price || latest.rate;
    const pctChange =
      first.rate > 0
        ? Math.round(((latest.rate - first.rate) / first.rate) * 1000) / 10
        : 0;
    const oldMarginPct =
      sellingPrice > 0
        ? Math.round(((sellingPrice - first.rate) / sellingPrice) * 1000) / 10
        : 0;
    const newMarginPct =
      sellingPrice > 0
        ? Math.round(((sellingPrice - latest.rate) / sellingPrice) * 1000) / 10
        : 0;

    series.push({
      key,
      productId: first.productId,
      productName: first.productName,
      unit: first.unit,
      supplierName: first.supplierName,
      entries: sorted,
      firstRate: first.rate,
      latestRate: latest.rate,
      pctChange,
      sellingPrice,
      oldMarginPct,
      newMarginPct,
      isAlert: pctChange >= threshold,
      hasSample: sorted.some((e) => e.isSample),
    });
  }

  series.sort((a, b) => b.pctChange - a.pctChange);
  const alertCount = series.filter((s) => s.isAlert).length;

  const handleSaveThreshold = async () => {
    setSavingThreshold(true);
    try {
      const res = await api.setPriceAlertThreshold(thresholdInput);
      updateFromMutation(res.snapshot, res.health);
      showToast(`Price alert threshold set to ${thresholdInput}%`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save threshold');
    } finally {
      setSavingThreshold(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Threshold Control */}
      <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-base font-bold text-[#F4F7FA] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#FFB020]" />
            Supplier Price Watch
          </h3>
          <p className="text-xs text-[#93A1B3] mt-0.5">
            Tracks purchase rates from confirmed invoices for the same product, unit &amp; supplier.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#93A1B3]" />
          <label className="text-xs font-semibold text-[#93A1B3]" htmlFor="pw-threshold">
            Alert above
          </label>
          <input
            id="pw-threshold"
            type="number"
            min={1}
            max={100}
            value={thresholdInput}
            onChange={(e) => setThresholdInput(Number(e.target.value) || 1)}
            className="w-16 min-h-[44px] px-2.5 py-1.5 rounded-[10px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm font-bold text-center tabular-nums"
          />
          <span className="text-xs text-[#93A1B3]">%</span>
          <button
            onClick={handleSaveThreshold}
            disabled={savingThreshold}
            className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-[#2EE6A6] text-[#0B0F14] text-xs font-bold cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>

      {alertCount > 0 && (
        <div className="rounded-[12px] bg-[#FF5C6C]/15 border border-[#FF5C6C]/40 px-4 py-3 text-xs sm:text-sm text-[#FF5C6C] font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">
            {alertCount} item{alertCount > 1 ? 's' : ''} rose by {threshold}% or more — check margin impact below.
          </span>
        </div>
      )}

      {series.length === 0 ? (
        <div className="rounded-[16px] bg-[#141B24] border border-dashed border-[#243041] p-8 text-center text-sm text-[#93A1B3]">
          Confirm a supplier invoice in the See → Invoice Scan tab to start tracking purchase rates.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {series.map((s) => (
            <div
              key={s.key}
              className={`rounded-[16px] bg-[#141B24] border p-4 space-y-3 ${
                s.isAlert ? 'border-[#FF5C6C]/60' : 'border-[#243041]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-heading font-bold text-sm text-[#F4F7FA]">
                      {s.productName}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0B0F14] border border-[#243041] text-[#93A1B3]">
                      {s.unit}
                    </span>
                    {s.hasSample && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#7C6CFF]/15 text-[#7C6CFF] font-semibold">
                        Sample
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#93A1B3] mt-0.5">{s.supplierName}</div>
                </div>

                {s.isAlert ? (
                  <span className="px-2.5 py-1 rounded-full bg-[#FF5C6C]/15 text-[#FF5C6C] text-xs font-bold tabular-nums shrink-0">
                    +{s.pctChange}% Alert
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2EE6A6]/15 text-[#2EE6A6] text-xs font-bold tabular-nums shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    {s.pctChange > 0 ? `+${s.pctChange}%` : `${s.pctChange}%`}
                  </span>
                )}
              </div>

              {/* Margin Impact */}
              <div className="rounded-[12px] bg-[#0B0F14] border border-[#243041] p-3 flex items-center justify-between text-xs tabular-nums">
                <div>
                  <span className="text-[#93A1B3] block">Selling MRP: ₹{s.sellingPrice}</span>
                  <span className="text-[#F4F7FA] font-semibold">
                    Rate: ₹{s.firstRate} → ₹{s.latestRate}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[#93A1B3] block">Margin Impact</span>
                  <span
                    className={`font-bold ${
                      s.newMarginPct < s.oldMarginPct ? 'text-[#FFB020]' : 'text-[#2EE6A6]'
                    }`}
                  >
                    {s.oldMarginPct}% → {s.newMarginPct}%
                  </span>
                </div>
              </div>

              {/* Price History */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#93A1B3] uppercase tracking-wider">
                  Price History
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-2.5 py-1 rounded-[8px] bg-[#0B0F14] border border-[#243041] text-xs tabular-nums"
                    >
                      <span className="text-[#93A1B3]">{entry.date}:</span>{' '}
                      <span className="font-bold text-[#F4F7FA]">₹{entry.rate}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
