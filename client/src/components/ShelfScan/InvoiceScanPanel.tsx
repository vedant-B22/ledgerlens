import React, { useState } from 'react';
import {
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ScanLine,
} from 'lucide-react';
import type { InvoiceLineItem, InvoiceScanDraft } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';
import { CameraCaptureCard, type CapturedPhoto } from '../Common/CameraCaptureCard';

export const InvoiceScanPanel: React.FC = () => {
  const { snapshot, demoMode, updateFromMutation, showToast } = useBizTwin();
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [draft, setDraft] = useState<InvoiceScanDraft | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  if (!snapshot) return null;

  const runScan = async (imageBase64?: string, mimeType?: string) => {
    if (!navigator.onLine && !demoMode) {
      setScanError('You are offline. AI invoice extraction needs internet.');
      return;
    }
    setScanning(true);
    setConfirmed(false);
    setScanError(null);
    try {
      const res = await api.invoiceScan({ imageBase64, mimeType, demoMode });
      setDraft(res);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Invoice scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleAnalyzePhotos = (photos: CapturedPhoto[]) => {
    const first = photos[0];
    if (!first) return;
    void runScan(first.processedUrl, first.mimeType);
  };

  const handleSample = () => {
    void runScan(undefined, undefined);
  };

  const updateItem = (idx: number, patch: Partial<InvoiceLineItem>) => {
    if (!draft) return;
    const items = draft.items.map((item, i) => {
      if (i !== idx) return item;
      const merged = { ...item, ...patch };
      merged.lineTotal =
        Math.round(merged.qty * merged.rate * (1 + merged.taxPct / 100) * 100) / 100;
      return merged;
    });
    const subtotal =
      Math.round(items.reduce((s, i) => s + i.qty * i.rate, 0) * 100) / 100;
    const computedTotal =
      Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
    const taxTotal = Math.round((computedTotal - subtotal) * 100) / 100;

    setDraft({
      ...draft,
      items,
      subtotal,
      taxTotal,
      computedTotal,
      totalMismatch: Math.abs(computedTotal - draft.total) > 1,
    });
  };

  const handleConfirm = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await api.confirmInvoice({
        supplierName: draft.supplierName,
        invoiceNumber: draft.invoiceNumber,
        invoiceDate: draft.invoiceDate,
        items: draft.items,
        subtotal: draft.subtotal,
        taxTotal: draft.taxTotal,
        total: draft.total,
      });
      updateFromMutation(res.snapshot, res.health);
      setConfirmed(true);
      showToast('Invoice confirmed! Stock & Price Watch updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to confirm invoice');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold text-[#F4F7FA] flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-[#2EE6A6]" />
          Invoice Scan (Supplier Bills)
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#93A1B3] bg-[#141B24] border border-[#243041] px-3 py-1.5 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2EE6A6]" />
          Duplicate &amp; total checks active
        </span>
      </div>

      <CameraCaptureCard
        title="Capture Supplier Bill"
        subtitle="Extract supplier, date, items, rates & tax. Stock updates only after confirmation."
        allowMultiple={false}
        scanning={scanning}
        error={scanError}
        onAnalyze={handleAnalyzePhotos}
        onSample={handleSample}
        sampleLabel="Try Sample Supplier Bill"
      />

      {scanning && (
        <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-6 space-y-3 animate-pulse">
          <div className="flex items-center gap-2 text-sm text-[#2EE6A6] font-semibold">
            <ScanLine className="w-4 h-4" />
            Extracting supplier, rates &amp; tax...
          </div>
          <div className="h-14 bg-[#0B0F14] rounded-[12px]" />
          <div className="h-14 bg-[#0B0F14] rounded-[12px]" />
        </div>
      )}

      {!scanning && draft && (
        <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-6 shadow-lg space-y-4">
          {draft.duplicateWarning && (
            <div className="rounded-[12px] bg-[#FF5C6C]/15 border border-[#FF5C6C]/40 px-4 py-3 text-xs sm:text-sm text-[#FF5C6C] font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{draft.duplicateWarning}</span>
            </div>
          )}

          {draft.totalMismatch && (
            <div className="rounded-[12px] bg-[#FFB020]/15 border border-[#FFB020]/40 px-4 py-3 text-xs sm:text-sm text-[#FFB020] font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                Total mismatch: Computed ₹{draft.computedTotal.toFixed(2)} vs Printed ₹{draft.total.toFixed(2)}. Please verify line rates.
              </span>
            </div>
          )}

          {draft.usedFallback && draft.fallbackReason && (
            <div className="text-xs bg-[#FFB020]/10 text-[#FFB020] border border-[#FFB020]/30 rounded-[12px] px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{draft.fallbackReason}</span>
            </div>
          )}

          {/* Header Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
                Supplier
              </label>
              <input
                type="text"
                value={draft.supplierName}
                onChange={(e) => setDraft({ ...draft, supplierName: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
                Invoice #
              </label>
              <input
                type="text"
                value={draft.invoiceNumber}
                onChange={(e) => setDraft({ ...draft, invoiceNumber: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
                Invoice Date
              </label>
              <input
                type="date"
                value={draft.invoiceDate}
                onChange={(e) => setDraft({ ...draft, invoiceDate: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm"
              />
            </div>
          </div>

          {/* Editable Line Items */}
          <div className="space-y-2.5">
            {draft.items.map((item, idx) => (
              <div
                key={idx}
                className={`rounded-[12px] p-3.5 border space-y-2 ${
                  item.uncertain
                    ? 'bg-[#FFB020]/10 border-[#FFB020]/50'
                    : 'bg-[#0B0F14] border-[#243041]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F4F7FA]">
                    {item.rawName}
                  </span>
                  {item.uncertain && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFB020]/20 text-[#FFB020]">
                      Uncertain value — please check
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
                  <select
                    value={item.productId || ''}
                    onChange={(e) => {
                      const prod = snapshot.products.find((p) => p.id === e.target.value);
                      updateItem(idx, {
                        productId: prod?.id || null,
                        productName: prod?.name || item.rawName,
                        uncertain: false,
                      });
                    }}
                    className="col-span-2 min-h-[44px] px-2.5 py-2 rounded-[10px] border border-[#243041] bg-[#141B24] text-[#F4F7FA] text-xs"
                  >
                    <option value="">-- Match Product --</option>
                    {snapshot.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) =>
                      updateItem(idx, { qty: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="min-h-[44px] px-2.5 py-2 rounded-[10px] border border-[#243041] bg-[#141B24] text-[#F4F7FA] text-xs font-bold tabular-nums"
                    title="Quantity"
                  />

                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={item.rate}
                    onChange={(e) =>
                      updateItem(idx, {
                        rate: Math.max(0, Number(e.target.value) || 0),
                        uncertain: false,
                      })
                    }
                    className="min-h-[44px] px-2.5 py-2 rounded-[10px] border border-[#243041] bg-[#141B24] text-[#F4F7FA] text-xs font-bold tabular-nums"
                    title="Rate ₹"
                  />

                  <div className="text-right font-heading font-bold text-sm text-[#F4F7FA] tabular-nums">
                    ₹{item.lineTotal.toFixed(2)}
                    <span className="block text-[10px] text-[#93A1B3]">
                      +{item.taxPct}% GST
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#243041]">
            <div className="text-xs sm:text-sm text-[#93A1B3] tabular-nums space-y-0.5">
              <div>
                Subtotal: ₹{draft.subtotal.toFixed(2)} • Tax: ₹{draft.taxTotal.toFixed(2)}
              </div>
              <div className="font-heading text-lg font-bold text-[#F4F7FA]">
                Printed Total: ₹{draft.total.toFixed(2)}
              </div>
            </div>

            {confirmed ? (
              <div className="inline-flex items-center gap-2 text-[#2EE6A6] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Confirmed! Stock &amp; Price Watch Updated
              </div>
            ) : (
              <button
                onClick={handleConfirm}
                disabled={saving}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-sm disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving ? 'Confirming...' : 'Confirm & Update Stock'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
