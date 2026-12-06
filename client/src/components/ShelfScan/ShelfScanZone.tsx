import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  ScanLine,
} from 'lucide-react';
import type { ShelfScanItem } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';
import { InvoiceScanPanel } from './InvoiceScanPanel';
import { CameraCaptureCard, type CapturedPhoto } from '../Common/CameraCaptureCard';

interface MergedShelfItem extends ShelfScanItem {
  possibleDuplicate?: boolean;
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

  const [mode, setMode] = useState<'shelf' | 'invoice'>('shelf');
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [items, setItems] = useState<MergedShelfItem[]>([]);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  if (!snapshot) return null;

  const mergeScanResults = (batches: ShelfScanItem[][]): MergedShelfItem[] => {
    const merged: MergedShelfItem[] = [];
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();

    for (const batch of batches) {
      for (const item of batch) {
        const keyId = item.matchedProductId || '';
        const keyName = item.name.trim().toLowerCase();
        const isDup =
          (keyId && seenIds.has(keyId)) || (!keyId && seenNames.has(keyName));
        if (keyId) seenIds.add(keyId);
        seenNames.add(keyName);
        merged.push({ ...item, possibleDuplicate: Boolean(isDup) });
      }
    }
    return merged;
  };

  const handleAnalyzePhotos = async (photos: CapturedPhoto[]) => {
    if (!navigator.onLine && !demoMode) {
      setScanError('You are offline. AI shelf analysis needs internet.');
      return;
    }
    setScanning(true);
    setConfirmed(false);
    setScanError(null);
    setFallbackNotice(null);
    try {
      const batches: ShelfScanItem[][] = [];
      let anyFallback: string | undefined;

      for (const photo of photos) {
        const res = await api.shelfScan({
          imageBase64: photo.processedUrl,
          mimeType: photo.mimeType,
          demoMode,
        });
        batches.push(res.items);
        if (res.usedFallback && res.fallbackReason) {
          anyFallback = res.fallbackReason;
        }
      }

      setItems(mergeScanResults(batches));
      if (anyFallback) setFallbackNotice(anyFallback);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Shelf scan upload failed');
    } finally {
      setScanning(false);
    }
  };

  const handleSampleShelf = async () => {
    setScanning(true);
    setConfirmed(false);
    setScanError(null);
    setFallbackNotice(null);
    try {
      const res = await api.shelfScan({ demoMode });
      setItems(res.items);
      if (res.usedFallback && res.fallbackReason) {
        setFallbackNotice(res.fallbackReason);
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Sample shelf scan failed');
    } finally {
      setScanning(false);
    }
  };

  const updateItem = (idx: number, patch: Partial<MergedShelfItem>) => {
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

  const duplicateCount = items.filter((i) => i.possibleDuplicate).length;

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher: Shelf Scan vs Invoice Scan */}
      <div className="flex gap-2 bg-[#141B24] border border-[#243041] p-1 rounded-[12px] w-full sm:w-fit">
        <button
          onClick={() => setMode('shelf')}
          className={`flex-1 sm:flex-initial min-h-[48px] px-4 py-2 rounded-[10px] text-sm font-bold transition cursor-pointer ${
            mode === 'shelf'
              ? 'bg-[#2EE6A6] text-[#0B0F14]'
              : 'text-[#93A1B3] hover:text-[#F4F7FA]'
          }`}
        >
          Shelf Scan
        </button>
        <button
          onClick={() => setMode('invoice')}
          className={`flex-1 sm:flex-initial min-h-[48px] px-4 py-2 rounded-[10px] text-sm font-bold transition cursor-pointer ${
            mode === 'invoice'
              ? 'bg-[#2EE6A6] text-[#0B0F14]'
              : 'text-[#93A1B3] hover:text-[#F4F7FA]'
          }`}
        >
          Invoice Scan
        </button>
      </div>

      {mode === 'invoice' ? (
        <InvoiceScanPanel />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-bold text-[#F4F7FA] flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#2EE6A6]" />
              Shelf Scan (Gemini Vision)
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#93A1B3] bg-[#141B24] border border-[#243041] px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2EE6A6]" />
              Processed in memory only
            </span>
          </div>

          <CameraCaptureCard
            title="Capture Shelf Photos"
            subtitle="Take 1 or more shelf photos. Rotate or crop before analyzing; counts are labeled Estimated."
            allowMultiple
            scanning={scanning}
            error={scanError}
            onAnalyze={handleAnalyzePhotos}
            onSample={handleSampleShelf}
            sampleLabel="Try Sample Shelf"
          />

          {scanning && (
            <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-6 space-y-3 animate-pulse">
              <div className="flex items-center gap-2 text-sm text-[#2EE6A6] font-semibold">
                <ScanLine className="w-4 h-4" />
                Counting shelf items...
              </div>
              <div className="h-14 bg-[#0B0F14] rounded-[12px] border border-[#243041]" />
              <div className="h-14 bg-[#0B0F14] rounded-[12px] border border-[#243041]" />
            </div>
          )}

          {!scanning && items.length > 0 && (
            <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5 shadow-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#F4F7FA]">
                    Editable Results (Estimated Counts)
                  </h3>
                  <p className="text-xs text-[#93A1B3]">
                    Review and edit counts before confirming stock update.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {duplicateCount > 0 && (
                    <span className="px-3 py-1 rounded-full bg-[#FFB020]/15 text-[#FFB020] text-xs font-bold">
                      {duplicateCount} possible duplicate{duplicateCount > 1 ? 's' : ''}
                    </span>
                  )}
                  {lowStockAlerts.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5C6C]/15 text-[#FF5C6C] text-xs font-bold tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {lowStockAlerts.length} Low-Stock
                    </span>
                  )}
                </div>
              </div>

              {fallbackNotice && (
                <div className="text-xs bg-[#FFB020]/10 text-[#FFB020] border border-[#FFB020]/30 rounded-[12px] px-3 py-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{fallbackNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {items.map((item, idx) => {
                  const matchedProd = snapshot.products.find(
                    (p) => p.id === item.matchedProductId
                  );
                  const isLow = matchedProd
                    ? item.estimatedCount <= matchedProd.reorderLevel
                    : false;

                  return (
                    <div
                      key={idx}
                      className={`rounded-[12px] bg-[#0B0F14] border p-3.5 space-y-3 ${
                        item.possibleDuplicate ? 'border-[#FFB020]/50' : 'border-[#243041]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-base text-[#F4F7FA]">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#93A1B3] tabular-nums">
                            Confidence: {Math.round(item.confidence * 100)}%
                            {item.possibleDuplicate && ' • Possible duplicate across photos'}
                          </div>
                        </div>
                        {isLow ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FF5C6C]/15 text-[#FF5C6C]">
                            Low (min {matchedProd?.reorderLevel})
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2EE6A6]/15 text-[#2EE6A6]">
                            OK
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          value={item.matchedProductId || ''}
                          onChange={(e) =>
                            updateItem(idx, {
                              matchedProductId: e.target.value || null,
                            })
                          }
                          className="flex-1 min-h-[48px] px-3 py-2 rounded-[10px] border border-[#243041] text-sm bg-[#141B24] text-[#F4F7FA]"
                        >
                          <option value="">-- Unmatched --</option>
                          {snapshot.products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (was {p.stock})
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={item.estimatedCount}
                            onChange={(e) =>
                              updateItem(idx, {
                                estimatedCount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-24 min-h-[48px] px-2.5 py-2 rounded-[10px] border border-[#243041] bg-[#141B24] text-[#F4F7FA] text-base font-bold text-center tabular-nums"
                          />
                          <span className="text-xs font-semibold text-[#93A1B3]">
                            est.
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button
                  onClick={handleConfirmStock}
                  disabled={saving}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-base disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {saving ? 'Updating Stock...' : 'Confirm & Update Stock'}
                </button>

                {confirmed && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#2EE6A6]">
                      Stock &amp; Health Score updated!
                    </span>
                    {liveDemoStep === 1 && (
                      <button
                        onClick={() => {
                          setLiveDemoStep(2);
                          setActiveZone('talk');
                        }}
                        className="min-h-[48px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#7C6CFF] text-[#F4F7FA] font-bold text-sm cursor-pointer"
                      >
                        Next: Voice Billing <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
