import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Sparkles,
  Download,
  MessageCircle,
  RefreshCw,
  Upload,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type { PosterStyle, PosterVariant } from '@biztwin/shared';
import { useBizTwin } from '../../context/BizTwinContext';
import { api } from '../../services/api';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export const PosterStudioZone: React.FC = () => {
  const {
    snapshot,
    demoMode,
    posterPrefill,
    setPosterPrefill,
    showToast,
    liveDemoStep,
    setLiveDemoStep,
    setActiveZone,
  } = useBizTwin();

  const [selectedProductId, setSelectedProductId] = useState<string>('p01');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [offerText, setOfferText] = useState<string>(
    'Weekend Special! 10% OFF on Snacks & Tea on orders above ₹499'
  );
  const [language, setLanguage] = useState<'Hinglish' | 'English'>('Hinglish');
  const [style, setStyle] = useState<PosterStyle>('festive');
  const [variantCount, setVariantCount] = useState<number>(2);
  const [generating, setGenerating] = useState(false);
  const [variants, setVariants] = useState<PosterVariant[]>([]);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  useEffect(() => {
    if (posterPrefill) {
      setOfferText(posterPrefill.offerText);
      if (posterPrefill.productId) {
        setSelectedProductId(posterPrefill.productId);
      }
      setPosterPrefill(null);
    }
  }, [posterPrefill, setPosterPrefill]);

  if (!snapshot) return null;

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!offerText.trim()) return;
    setGenerating(true);
    setFallbackNotice(null);
    try {
      const res = await api.generatePoster({
        productId: uploadedImage ? null : selectedProductId,
        productImageBase64: uploadedImage || undefined,
        offerText: offerText.trim(),
        language,
        style,
        variants: variantCount,
        demoMode,
      });
      setVariants(res.variants);
      if (res.usedFallback && res.fallbackReason) {
        setFallbackNotice(res.fallbackReason);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Poster generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = (v: PosterVariant, idx: number) => {
    const link = document.createElement('a');
    link.href = v.imageDataUrl;
    const ext = v.imageDataUrl.includes('svg') ? 'svg' : 'png';
    link.download = `ledgerlens-poster-${idx + 1}.${ext}`;
    link.click();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-amber-600" />
            Poster Studio (Nano Banana)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Turn any product or Boardroom decision into 2–3 WhatsApp-ready offer posters.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Pick Store Product
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setUploadedImage(null);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {snapshot.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (₹{p.price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Or Upload Custom Photo
            </label>
            <label className="inline-flex w-full items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-teal-600 text-sm font-medium text-slate-700 cursor-pointer bg-slate-50">
              <Upload className="w-4 h-4" />
              {uploadedImage ? 'Custom Photo Selected ✓' : 'Upload Product Photo'}
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Offer Text
          </label>
          <input
            type="text"
            value={offerText}
            onChange={(e) => setOfferText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            placeholder="e.g. Weekend Special: 10% OFF on Maggi & Tea!"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Style
            </label>
            <div className="flex gap-1.5">
              {(['festive', 'minimal', 'bold'] as PosterStyle[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                    style === s
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Language
            </label>
            <div className="flex gap-1.5">
              {(['Hinglish', 'English'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    language === lang
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Variants
            </label>
            <div className="flex gap-1.5">
              {[2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setVariantCount(n)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    variantCount === n
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {n} Posters
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            onClick={handleGenerate}
            disabled={generating || !offerText.trim()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Designing Posters...' : 'Generate Posters'}
          </button>

          {variants.length > 0 && (
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Regenerate
            </button>
          )}
        </div>
      </div>

      {generating && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-pulse">
          <div className="aspect-square bg-slate-200 rounded-2xl" />
          <div className="aspect-square bg-slate-200 rounded-2xl" />
        </div>
      )}

      {!generating && variants.length > 0 && (
        <div className="space-y-4">
          {fallbackNotice && (
            <div className="text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-3.5 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {variants.map((v, idx) => (
              <div
                key={v.id}
                className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm space-y-3"
              >
                <img
                  src={v.imageDataUrl}
                  alt={v.caption}
                  className="w-full aspect-square rounded-xl object-cover border border-slate-100"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownload(v, idx)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      `${snapshot.shopProfile.name}: ${offerText} — Visit today or order on WhatsApp!`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>

          {liveDemoStep === 4 && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Live Demo Complete! Shelf Scan → Voice Sale → Boardroom → Poster Studio
              </div>
              <button
                onClick={() => {
                  setLiveDemoStep(null);
                  setActiveZone('home');
                }}
                className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Back to Home Dashboard
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
