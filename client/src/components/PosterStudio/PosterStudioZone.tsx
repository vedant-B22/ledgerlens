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
  Copy,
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
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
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
      setSelectedIdx(0);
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

  const activeVariant = variants[selectedIdx] || variants[0] || null;

  return (
    <div className="space-y-4">
      {/* Desktop: Controls beside Large Preview | Mobile: Controls above Large Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Controls Panel */}
        <div className="lg:col-span-5 rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5 shadow-lg space-y-4">
          <div>
            <h2 className="font-heading text-xl font-bold text-[#F4F7FA] flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#FFB020]" />
              Poster Studio (Nano Banana)
            </h2>
            <p className="text-xs text-[#93A1B3] mt-0.5">
              Turn any product or Boardroom decision into WhatsApp-ready offer posters.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
              Pick Store Product
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setUploadedImage(null);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-[12px] border border-[#243041] text-sm bg-[#0B0F14] text-[#F4F7FA]"
            >
              {snapshot.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (₹{p.price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
              Or Upload Custom Photo
            </label>
            <label className="min-h-[44px] inline-flex w-full items-center justify-center gap-2 px-3 py-2 rounded-[12px] border border-dashed border-[#243041] hover:border-[#2EE6A6] text-xs font-semibold text-[#F4F7FA] cursor-pointer bg-[#0B0F14]">
              <Upload className="w-4 h-4 text-[#2EE6A6]" />
              {uploadedImage ? 'Custom Photo Selected ✓' : 'Upload Product Photo'}
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
              Offer Text
            </label>
            <input
              type="text"
              value={offerText}
              onChange={(e) => setOfferText(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[#243041] bg-[#0B0F14] text-[#F4F7FA] text-sm"
              placeholder="e.g. Weekend Special: 10% OFF on Maggi & Tea!"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
              Style
            </label>
            <div className="flex gap-2">
              {(['festive', 'minimal', 'bold'] as PosterStyle[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={`flex-1 min-h-[44px] py-2 rounded-[12px] text-xs font-bold capitalize border cursor-pointer ${
                    style === s
                      ? 'bg-[#2EE6A6] text-[#0B0F14] border-[#2EE6A6]'
                      : 'bg-[#0B0F14] text-[#93A1B3] border-[#243041]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
                Language
              </label>
              <div className="flex gap-1.5">
                {(['Hinglish', 'English'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`flex-1 min-h-[44px] py-2 rounded-[12px] text-xs font-bold border cursor-pointer ${
                      language === lang
                        ? 'bg-[#7C6CFF] text-[#F4F7FA] border-[#7C6CFF]'
                        : 'bg-[#0B0F14] text-[#93A1B3] border-[#243041]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#93A1B3] mb-1">
                Variants
              </label>
              <div className="flex gap-1.5">
                {[2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setVariantCount(n)}
                    className={`flex-1 min-h-[44px] py-2 rounded-[12px] text-xs font-bold border cursor-pointer tabular-nums ${
                      variantCount === n
                        ? 'bg-[#2EE6A6] text-[#0B0F14] border-[#2EE6A6]'
                        : 'bg-[#0B0F14] text-[#93A1B3] border-[#243041]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={handleGenerate}
              disabled={generating || !offerText.trim()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Designing...' : 'Generate Posters'}
            </button>

            {variants.length > 0 && (
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] font-semibold text-sm cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Regenerate
              </button>
            )}
          </div>
        </div>

        {/* Large Preview Panel */}
        <div className="lg:col-span-7 rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5 shadow-lg space-y-4">
          {fallbackNotice && (
            <div className="text-xs bg-[#FFB020]/10 text-[#FFB020] border border-[#FFB020]/30 rounded-[12px] px-3.5 py-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          {generating ? (
            <div className="aspect-square max-h-[460px] mx-auto bg-[#0B0F14] border border-[#243041] rounded-[16px] animate-pulse flex items-center justify-center text-sm text-[#93A1B3]">
              Creating your posters...
            </div>
          ) : activeVariant ? (
            <div className="space-y-4">
              <img
                src={activeVariant.imageDataUrl}
                alt={activeVariant.caption}
                className="w-full max-h-[460px] aspect-square mx-auto rounded-[16px] object-contain border border-[#243041] bg-[#0B0F14]"
              />

              {/* Variant Selector Thumbnails */}
              <div className="flex items-center justify-center gap-2">
                {variants.map((v, idx) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedIdx(idx)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-[10px] text-xs font-bold border cursor-pointer transition ${
                      selectedIdx === idx
                        ? 'bg-[#7C6CFF] text-[#F4F7FA] border-[#7C6CFF]'
                        : 'bg-[#0B0F14] text-[#93A1B3] border-[#243041]'
                    }`}
                  >
                    Variant {idx + 1}
                  </button>
                ))}
              </div>

              {/* Caption Box with Copy */}
              <div className="rounded-[12px] bg-[#0B0F14] border border-[#243041] p-3 flex items-center justify-between gap-3">
                <div className="text-xs text-[#F4F7FA]/90 min-w-0">
                  <span className="block text-[10px] font-bold uppercase text-[#93A1B3] mb-0.5">
                    Ready Caption
                  </span>
                  <span className="line-clamp-2">
                    {snapshot.shopProfile.name}: {offerText} — Visit today or order on WhatsApp!
                  </span>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      `${snapshot.shopProfile.name}: ${offerText} — Visit today or order on WhatsApp!`
                    );
                    showToast('Poster caption copied!');
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] bg-[#141B24] hover:bg-[#243041] border border-[#243041] text-xs font-bold text-[#F4F7FA] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#2EE6A6]" />
                  Copy
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleDownload(activeVariant, selectedIdx)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] text-sm font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
                <a
                  href={buildWhatsAppUrl(
                    `${snapshot.shopProfile.name}: ${offerText} — Visit today or order on WhatsApp!`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] text-sm font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Share on WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <div className="aspect-square max-h-[420px] mx-auto rounded-[16px] border border-dashed border-[#243041] bg-[#0B0F14]/60 flex flex-col items-center justify-center text-center p-6">
              <ImageIcon className="w-10 h-10 text-[#93A1B3] mb-2" />
              <div className="font-heading font-bold text-[#F4F7FA]">
                Large Poster Preview
              </div>
              <p className="text-xs text-[#93A1B3] mt-1 max-w-xs">
                Pick a product, enter your offer, and click &ldquo;Generate Posters&rdquo; to preview and share.
              </p>
            </div>
          )}

          {liveDemoStep === 4 && variants.length > 0 && (
            <div className="rounded-[12px] bg-[#2EE6A6]/10 border border-[#2EE6A6]/35 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#2EE6A6] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Live Demo Complete!
              </div>
              <button
                onClick={() => {
                  setLiveDemoStep(null);
                  setActiveZone('home');
                }}
                className="min-h-[44px] px-4 py-2 rounded-[12px] bg-[#2EE6A6] text-[#0B0F14] text-xs font-bold cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
