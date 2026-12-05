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
    setBill((prev) =>
      prev ? { ...prev, ...patch, lines, total } : null
    );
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
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Mic className="w-5 h-5 text-sky-700" />
              Voice Billing (Gemini Audio)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Speak in Hinglish or English — e.g. &ldquo;2 Maggi, 1 Parle-G aur ek Amul milk, Ramesh ko udhaar&rdquo;.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
            Raw audio is never stored
          </span>
        </div>

        {/* Mic + Quick Text Fallback */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            onClick={recording ? stopRecording : startRecording}
            disabled={parsing}
            className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl font-bold text-sm shadow-sm transition cursor-pointer ${
              recording
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                : 'bg-sky-700 hover:bg-sky-800 text-white'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-4 h-4" /> Stop Recording
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" /> Tap to Speak Order
              </>
            )}
          </button>

          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Or type Hinglish order..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              onClick={() => parseOrder({ textFallback: textInput })}
              disabled={parsing || !textInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-sm transition cursor-pointer shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              Parse
            </button>
          </div>
        </div>
      </div>

      {parsing && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 animate-pulse">
          <div className="h-5 bg-slate-200 rounded w-1/3" />
          <div className="h-24 bg-slate-100 rounded-xl" />
        </div>
      )}

      {!parsing && bill && !savedSale && (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Editable Bill Preview
              </h3>
              {transcript && (
                <p className="text-xs text-slate-500 italic">
                  Heard: &ldquo;{transcript}&rdquo;
                </p>
              )}
            </div>
            <button
              onClick={addEmptyLine}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Item
            </button>
          </div>

          {fallbackNotice && (
            <div className="text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          <div className="space-y-2">
            {bill.lines.map((line, idx) => (
              <div
                key={idx}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
              >
                <select
                  value={line.productId || ''}
                  onChange={(e) => updateLineProduct(idx, e.target.value)}
                  className="flex-1 min-w-[180px] px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
                  className="w-16 px-2.5 py-2 rounded-lg border border-slate-300 text-sm font-bold text-center bg-white"
                />
                <div className="w-20 text-right font-bold text-slate-900 text-sm">
                  ₹{line.lineTotal}
                </div>
                <button
                  onClick={() => removeLine(idx)}
                  className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Remove line"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Payment Type & Customer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Payment Mode
              </label>
              <div className="flex gap-2">
                {(['cash', 'upi', 'credit'] as PaymentStatus[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBill({ ...bill, paymentType: mode })}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase border cursor-pointer transition ${
                      bill.paymentType === mode
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {mode === 'credit' ? 'Udhaar (Credit)' : mode}
                  </button>
                ))}
              </div>
            </div>

            {bill.paymentType === 'credit' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <div className="text-xl font-extrabold text-slate-900">
              Total: ₹{bill.total.toLocaleString('en-IN')}
            </div>
            <button
              onClick={handleConfirmSale}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Saving Bill...' : 'Confirm & Save Bill'}
            </button>
          </div>
        </div>
      )}

      {savedSale && (
        <div className="rounded-2xl bg-white border-2 border-emerald-500 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-700 font-bold">
              <CheckCircle2 className="w-5 h-5" />
              Bill Saved! Stock &amp; Health Score Updated
            </div>
            <span className="text-xs text-slate-500">
              #{savedSale.id.slice(-6)}
            </span>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-sm space-y-1.5">
            <div className="font-bold text-slate-900">
              {snapshot.shopProfile.name}
            </div>
            {savedSale.items.map((item, i) => (
              <div key={i} className="flex justify-between text-slate-700">
                <span>
                  {item.qty}× {item.name}
                </span>
                <span className="font-semibold">₹{item.total}</span>
              </div>
            ))}
            <div className="border-t border-slate-300 pt-2 flex justify-between font-extrabold text-base text-slate-900">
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
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Bill
            </button>
            <a
              href={buildWhatsAppUrl(shareText)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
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
                className="ml-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm cursor-pointer"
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
