import React, { useRef, useState } from 'react';
import {
  Mic,
  Square,
  Sparkles,
  CheckCircle2,
  Printer,
  MessageCircle,
  AlertTriangle,
  ArrowRight,
  Plus,
  Trash2,
  ShieldCheck,
  Receipt,
} from 'lucide-react';
import type { MatchedBill, MatchedBillLine, PaymentStatus, Sale } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export const VoiceBillingZone: React.FC = () => {
  const {
    snapshot,
    demoMode,
    updateFromMutation,
    showToast,
    liveDemoStep,
    setLiveDemoStep,
    setActiveZone,
  } = useBizTwin();

  const [recording, setRecording] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [textInput, setTextInput] = useState(
    '2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar'
  );
  const [transcript, setTranscript] = useState<string>('');
  const [bill, setBill] = useState<MatchedBill | null>(null);
  const [savedSale, setSavedSale] = useState<Sale | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  if (!snapshot) return null;

  const parseOrder = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    textFallback?: string;
  }) => {
    setParsing(true);
    setSavedSale(null);
    setFallbackNotice(null);
    try {
      const res = await api.voiceBill({ ...payload, demoMode });
      setBill(res.matchedBill);
      setTranscript(res.parsed.transcript || payload.textFallback || '');
      if (res.usedFallback && res.fallbackReason) {
        setFallbackNotice(res.fallbackReason);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to parse voice order');
    } finally {
      setParsing(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
          parseOrder({
            audioBase64: reader.result as string,
            mimeType,
          });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      showToast('Mic permission unavailable — use the Hinglish text/sample input below!');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const recalcBill = (lines: MatchedBillLine[], patch?: Partial<MatchedBill>) => {
    const total = lines.reduce((sum, l) => sum + l.lineTotal, 0);
    setBill((prev) => (prev ? { ...prev, ...patch, lines, total } : null));
  };

  const updateLineProduct = (idx: number, productId: string) => {
    if (!bill) return;
    const prod = snapshot.products.find((p) => p.id === productId);
    const updated = bill.lines.map((l, i) => {
      if (i !== idx) return l;
      if (!prod) {
        return { ...l, productId: null, matched: false, unitPrice: 0, lineTotal: 0 };
      }
      return {
        ...l,
        productId: prod.id,
        productName: prod.name,
        unitPrice: prod.price,
        lineTotal: prod.price * l.qty,
        matched: true,
      };
    });
    recalcBill(updated);
  };

  const updateLineQty = (idx: number, qty: number) => {
    if (!bill) return;
    const cleanQty = Math.max(1, Math.round(qty) || 1);
    const updated = bill.lines.map((l, i) =>
      i === idx ? { ...l, qty: cleanQty, lineTotal: cleanQty * l.unitPrice } : l
    );
    recalcBill(updated);
  };

  const removeLine = (idx: number) => {
    if (!bill) return;
    recalcBill(bill.lines.filter((_, i) => i !== idx));
  };

  const addEmptyLine = () => {
    if (!bill || snapshot.products.length === 0) return;
    const first = snapshot.products[0];
    recalcBill([
      ...bill.lines,
      {
        rawName: first.name,
        productId: first.id,
        productName: first.name,
        qty: 1,
        unitPrice: first.price,
        lineTotal: first.price,
        matched: true,
        confidence: 1,
      },
    ]);
  };

  const handleConfirmSale = async () => {
    if (!bill) return;
    const validLines = bill.lines.filter((l) => l.productId && l.qty > 0);
    if (validLines.length === 0) {
      showToast('Add at least one matched product to save the bill.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.createSale({
        items: validLines.map((l) => ({
          productId: l.productId!,
          name: l.productName,
          qty: l.qty,
          price: l.unitPrice,
          total: l.lineTotal,
        })),
        paymentStatus: bill.paymentType,
        customerId: bill.customerId,
        customerName: bill.customerName,
      });
      updateFromMutation(res.snapshot, res.health);
      setSavedSale(res.sale);
      showToast('Bill saved! Stock & Health Score updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save bill');
    } finally {
      setSaving(false);
    }
  };

  const shareText = savedSale
    ? `*${snapshot.shopProfile.name}*\nBill #${savedSale.id.slice(-6)}\n${savedSale.items
        .map((i) => `• ${i.qty}× ${i.name} = ₹${i.total}`)
        .join('\n')}\n*Total: ₹${savedSale.total}* (${savedSale.paymentStatus.toUpperCase()}${
        savedSale.customerName ? ` - ${savedSale.customerName}` : ''
      })\nThank you!`
    : '';

  return (
    <div className="space-y-4">
      <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-6 shadow-lg space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-heading text-xl font-bold text-[#F4F7FA] flex items-center gap-2">
              <Mic className="w-5 h-5 text-[#2EE6A6]" />
              Voice Billing (Gemini Audio)
            </h2>
            <p className="text-xs sm:text-sm text-[#93A1B3] mt-0.5">
              Speak in Hinglish or English — e.g. &ldquo;2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar&rdquo;.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#93A1B3] bg-[#0B0F14] border border-[#243041] px-3 py-1.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2EE6A6]" />
            Raw audio is never stored
          </span>
        </div>

        {/* Large Mic Button + Waveform */}
        <div className="flex flex-col items-center justify-center py-4 rounded-[16px] bg-[#0B0F14] border border-[#243041] gap-4 px-4">
          <button
            onClick={recording ? stopRecording : startRecording}
            disabled={parsing}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition duration-200 cursor-pointer shadow-lg ${
              recording
                ? 'bg-[#FF5C6C] text-[#F4F7FA] shadow-[#FF5C6C]/30 scale-105'
                : 'bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] shadow-[#2EE6A6]/25'
            }`}
            aria-label={recording ? 'Stop recording' : 'Tap to speak order'}
          >
            {recording ? <Square className="w-7 h-7" /> : <Mic className="w-8 h-8" />}
          </button>

          {/* Animated Waveform */}
          <div className="flex items-center gap-1.5 h-7" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
              <span
                key={bar}
                className={`w-1.5 rounded-full transition-all ${
                  recording || parsing
                    ? 'h-6 bg-[#2EE6A6] animate-wave-bar'
                    : 'h-2 bg-[#243041]'
                }`}
                style={{ animationDelay: `${bar * 90}ms` }}
              />
            ))}
          </div>

          <div className="text-xs font-medium text-[#93A1B3]">
            {recording
              ? 'Listening... Tap square to stop & parse'
              : parsing
                ? 'Parsing order with Gemini...'
                : 'Tap mic to speak, or type Hinglish order below'}
          </div>

          <div className="w-full max-w-xl flex gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Or type Hinglish order..."
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[#243041] bg-[#141B24] text-[#F4F7FA] text-sm"
            />
            <button
              onClick={() => parseOrder({ textFallback: textInput })}
              disabled={parsing || !textInput.trim()}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#7C6CFF] hover:bg-[#7C6CFF]/90 text-[#F4F7FA] font-bold text-sm transition duration-200 cursor-pointer shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              Parse
            </button>
          </div>
        </div>
      </div>

      {parsing && (
        <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-6 space-y-3 animate-pulse">
          <div className="h-5 bg-[#243041] rounded w-1/3" />
          <div className="h-24 bg-[#0B0F14] rounded-[12px]" />
        </div>
      )}

      {!parsing && bill && !savedSale && (
        <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-6 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-[#243041]">
            <div>
              <h3 className="font-heading text-base font-bold text-[#F4F7FA] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#2EE6A6]" />
                Receipt Preview (Editable)
              </h3>
              {transcript && (
                <p className="text-xs text-[#93A1B3] italic mt-0.5">
                  Heard: &ldquo;{transcript}&rdquo;
                </p>
              )}
            </div>
            <button
              onClick={addEmptyLine}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Item
            </button>
          </div>

          {fallbackNotice && (
            <div className="text-xs bg-[#FFB020]/10 text-[#FFB020] border border-[#FFB020]/30 rounded-[12px] px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          <div className="space-y-2">
            {bill.lines.map((line, idx) => (
              <div
                key={idx}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-[12px] bg-[#0B0F14] border border-[#243041]"
              >
                <select
                  value={line.productId || ''}
                  onChange={(e) => updateLineProduct(idx, e.target.value)}
                  className="flex-1 min-w-[180px] min-h-[44px] px-3 py-2 rounded-[10px] border border-[#243041] text-sm bg-[#141B24] text-[#F4F7FA]"
                >
                  <option value="">-- Select Product --</option>
                  {snapshot.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.price})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={line.qty}
                  onChange={(e) => updateLineQty(idx, Number(e.target.value))}
                  className="w-16 min-h-[44px] px-2.5 py-2 rounded-[10px] border border-[#243041] text-sm font-bold text-center bg-[#141B24] text-[#F4F7FA] tabular-nums"
                />
                <div className="w-20 text-right font-heading font-bold text-[#F4F7FA] text-sm tabular-nums">
                  ₹{line.lineTotal}
                </div>
                <button
                  onClick={() => removeLine(idx)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#93A1B3] hover:text-[#FF5C6C] cursor-pointer"
                  title="Remove line"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-[#93A1B3] mb-1.5">
                Payment Mode
              </label>
              <div className="flex gap-2">
                {(['cash', 'upi', 'credit'] as PaymentStatus[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBill({ ...bill, paymentType: mode })}
                    className={`flex-1 min-h-[44px] py-2 rounded-[12px] text-xs font-bold uppercase border cursor-pointer transition duration-200 ${
                      bill.paymentType === mode
                        ? 'bg-[#2EE6A6] text-[#0B0F14] border-[#2EE6A6]'
                        : 'bg-[#0B0F14] text-[#93A1B3] border-[#243041]'
                    }`}
                  >
                    {mode === 'credit' ? 'Udhaar' : mode}
                  </button>
                ))}
              </div>
            </div>

            {bill.paymentType === 'credit' && (
              <div>
                <label className="block text-xs font-semibold text-[#93A1B3] mb-1.5">
                  Customer (for Udhaar)
                </label>
                <select
                  value={bill.customerId || ''}
                  onChange={(e) => {
                    const cust = snapshot.customers.find(
                      (c) => c.id === e.target.value
                    );
                    setBill({
                      ...bill,
                      customerId: cust ? cust.id : null,
                      customerName: cust ? cust.name : bill.customerName,
                    });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] text-sm bg-[#0B0F14] text-[#F4F7FA]"
                >
                  <option value="">
                    {bill.customerName
                      ? `New: ${bill.customerName}`
                      : '-- Select Customer --'}
                  </option>
                  {snapshot.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Due: ₹{c.dueAmount})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-dashed border-[#243041]">
            <div className="font-heading text-2xl font-bold text-[#F4F7FA] tabular-nums">
              Total: ₹{bill.total.toLocaleString('en-IN')}
            </div>
            <button
              onClick={handleConfirmSale}
              disabled={saving}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Saving Bill...' : 'Confirm & Save Bill'}
            </button>
          </div>
        </div>
      )}

      {savedSale && (
        <div className="rounded-[16px] bg-[#141B24] border border-[#2EE6A6]/50 p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#2EE6A6] font-bold">
              <CheckCircle2 className="w-5 h-5" />
              Bill Saved! Stock &amp; Health Score Updated
            </div>
            <span className="text-xs text-[#93A1B3] tabular-nums">
              #{savedSale.id.slice(-6)}
            </span>
          </div>

          {/* Receipt-style preview */}
          <div className="bg-[#0B0F14] rounded-[12px] p-4 border border-dashed border-[#243041] text-sm space-y-2">
            <div className="font-heading font-bold text-[#F4F7FA] text-center border-b border-dashed border-[#243041] pb-2">
              {snapshot.shopProfile.name}
            </div>
            {savedSale.items.map((item, i) => (
              <div key={i} className="flex justify-between text-[#F4F7FA]/90">
                <span>
                  {item.qty}× {item.name}
                </span>
                <span className="font-semibold tabular-nums">₹{item.total}</span>
              </div>
            ))}
            <div className="border-t border-dashed border-[#243041] pt-2 flex justify-between font-heading font-bold text-base text-[#2EE6A6] tabular-nums">
              <span>
                Total ({savedSale.paymentStatus.toUpperCase()}
                {savedSale.customerName ? ` • ${savedSale.customerName}` : ''})
              </span>
              <span>₹{savedSale.total}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => window.print()}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Bill
            </button>
            <a
              href={buildWhatsAppUrl(shareText)}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] text-sm font-bold"
            >
              <MessageCircle className="w-4 h-4" />
              Share on WhatsApp
            </a>
            {liveDemoStep === 2 && (
              <button
                onClick={() => {
                  setLiveDemoStep(3);
                  setActiveZone('predict');
                }}
                className="ml-auto min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#7C6CFF] text-[#F4F7FA] font-bold text-sm cursor-pointer"
              >
                Next: AI Boardroom <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
