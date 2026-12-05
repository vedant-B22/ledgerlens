import React, { useState } from 'react';
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import type { ShelfScanItem } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';

function createSampleShelfDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="#fef3c7"/>
    <rect x="20" y="150" width="600" height="14" fill="#92400e"/>
    <rect x="20" y="310" width="600" height="14" fill="#92400e"/>
    <rect x="45" y="70" width="75" height="80" rx="8" fill="#eab308"/><text x="82" y="115" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#1f2937">Maggi</text>
    <rect x="135" y="70" width="75" height="80" rx="8" fill="#eab308"/><text x="172" y="115" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#1f2937">Maggi</text>
    <rect x="240" y="80" width="85" height="70" rx="8" fill="#f59e0b"/><text x="282" y="120" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#1f2937">Parle-G</text>
    <rect x="355" y="55" width="70" height="95" rx="8" fill="#2563eb"/><text x="390" y="108" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#fff">Amul Milk</text>
    <rect x="455" y="65" width="85" height="85" rx="8" fill="#dc2626"/><text x="497" y="112" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#fff">Lays</text>
    <text x="320" y="235" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="bold" fill="#78350f">Sample Kirana Shelf Photo</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export const ShelfScanZone: React.FC = () => {
  const {
    snapshot,
    demoMode,
    updateFromMutation,
    showToast,
    liveDemoStep,
    setLiveDemoStep,
    setActiveZone,
  } = useBizTwin();

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<ShelfScanItem[]>([]);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  if (!snapshot) return null;

  const runScan = async (imageBase64?: string, mimeType?: string) => {
    setScanning(true);
    setConfirmed(false);
    setFallbackNotice(null);
    try {
      const res = await api.shelfScan({ imageBase64, mimeType, demoMode });
      setItems(res.items);
      if (res.usedFallback && res.fallbackReason) {
        setFallbackNotice(res.fallbackReason);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Shelf scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPreviewUrl(dataUrl);
      runScan(dataUrl, file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const handleSampleShelf = () => {
    const sample = createSampleShelfDataUrl();
    setPreviewUrl(sample);
    // In sample mode, trigger scan (uses Gemini if key exists & PNG/JPEG, or clean fallback)
    runScan(undefined, undefined);
  };

  const updateItem = (idx: number, patch: Partial<ShelfScanItem>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleConfirmStock = async () => {
    const updates = items
      .filter((i) => i.matchedProductId)
      .map((i) => ({
        productId: i.matchedProductId!,
        newStock: i.estimatedCount,
      }));

    if (updates.length === 0) {
      showToast('Match at least one item to a store product first.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateStockBatch(updates);
      updateFromMutation(res.snapshot, res.health);
      setConfirmed(true);
      showToast('Shelf stock updated! Health Score recalculated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update stock');
    } finally {
      setSaving(false);
    }
  };

  const lowStockAlerts = items.filter((item) => {
    if (!item.matchedProductId) return false;
    const prod = snapshot.products.find((p) => p.id === item.matchedProductId);
    return prod ? item.estimatedCount <= prod.reorderLevel : false;
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-teal-700" />
              Shelf Scan (Gemini Vision)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Upload or snap a shelf photo. Counts are labeled <strong>Estimated</strong> for you to review.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
            Images processed only for counting
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm cursor-pointer shadow-sm transition">
            <Upload className="w-4 h-4" />
            Upload / Snap Shelf Photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <button
            onClick={handleSampleShelf}
            disabled={scanning}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-sm transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Try Sample Kirana Shelf
          </button>
        </div>

        {previewUrl && (
          <div className="mt-4">
            <img
              src={previewUrl}
              alt="Shelf preview"
              className="max-h-56 rounded-xl border border-slate-200 object-contain bg-slate-50"
            />
          </div>
        )}
      </div>

      {scanning && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 animate-pulse">
          <div className="h-5 bg-slate-200 rounded w-1/3" />
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
        </div>
      )}

      {!scanning && items.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Review Estimated Shelf Counts
              </h3>
              <p className="text-xs text-slate-500">
                Edit any count before confirming stock update.
              </p>
            </div>
            {lowStockAlerts.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {lowStockAlerts.length} Low-Stock Alert{lowStockAlerts.length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {fallbackNotice && (
            <div className="text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-3 py-2.5">Detected Item</th>
                  <th className="px-3 py-2.5">Matched Store Product</th>
                  <th className="px-3 py-2.5">Estimated Count</th>
                  <th className="px-3 py-2.5">Confidence</th>
                  <th className="px-3 py-2.5">Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => {
                  const matchedProd = snapshot.products.find(
                    (p) => p.id === item.matchedProductId
                  );
                  const isLow = matchedProd
                    ? item.estimatedCount <= matchedProd.reorderLevel
                    : false;

                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {item.name}
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={item.matchedProductId || ''}
                          onChange={(e) =>
                            updateItem(idx, {
                              matchedProductId: e.target.value || null,
                            })
                          }
                          className="w-full max-w-[240px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          <option value="">-- Unmatched --</option>
                          {snapshot.products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (was {p.stock})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            value={item.estimatedCount}
                            onChange={(e) =>
                              updateItem(idx, {
                                estimatedCount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold"
                          />
                          <span className="text-[11px] font-semibold text-slate-400">
                            est.
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs font-semibold text-slate-600">
                        {Math.round(item.confidence * 100)}%
                      </td>
                      <td className="px-3 py-2.5">
                        {isLow ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                            Low (min {matchedProd?.reorderLevel})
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              onClick={handleConfirmStock}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Updating Stock...' : 'Confirm & Update Stock'}
            </button>

            {confirmed && (
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-emerald-700">
                  Stock &amp; Health Score updated!
                </span>
                {liveDemoStep === 1 && (
                  <button
                    onClick={() => {
                      setLiveDemoStep(2);
                      setActiveZone('talk');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Next: Voice Billing <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
