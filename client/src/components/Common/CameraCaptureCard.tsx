import React, { useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  RotateCw,
  Crop,
  RefreshCw,
  Trash2,
  Sun,
  Sparkles,
  AlertTriangle,
  Plus,
  Send,
} from 'lucide-react';
import { processImageForUpload, type CropPreset } from '../../utils/imageUtils';

export interface CapturedPhoto {
  id: string;
  rawUrl: string;
  processedUrl: string;
  rotation: number;
  crop: CropPreset;
  mimeType: string;
}

interface CameraCaptureCardProps {
  title: string;
  subtitle: string;
  allowMultiple?: boolean;
  scanning?: boolean;
  error?: string | null;
  onAnalyze: (photos: CapturedPhoto[]) => void;
  onSample?: () => void;
  sampleLabel?: string;
}

export const CameraCaptureCard: React.FC<CameraCaptureCardProps> = ({
  title,
  subtitle,
  allowMultiple = true,
  scanning = false,
  error = null,
  onAnalyze,
  onSample,
  sampleLabel = 'Try Sample',
}) => {
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [cameraPermissionHelp, setCameraPermissionHelp] = useState<boolean>(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const added: CapturedPhoto[] = [];
    for (const file of files) {
      const rawUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      const processedUrl = await processImageForUpload(rawUrl, {
        rotation: 0,
        crop: 'full',
      });
      added.push({
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        rawUrl,
        processedUrl,
        rotation: 0,
        crop: 'full',
        mimeType: 'image/jpeg',
      });
    }

    setPhotos((prev) => {
      const next = allowMultiple ? [...prev, ...added] : [added[0]];
      setActiveIdx(next.length - 1);
      return next;
    });
    setCameraPermissionHelp(false);
    e.target.value = '';
  };

  const activePhoto = photos[activeIdx] || null;

  const updateActiveTransform = async (patch: { rotation?: number; crop?: CropPreset }) => {
    if (!activePhoto) return;
    const nextRotation = patch.rotation ?? activePhoto.rotation;
    const nextCrop = patch.crop ?? activePhoto.crop;
    const processedUrl = await processImageForUpload(activePhoto.rawUrl, {
      rotation: nextRotation,
      crop: nextCrop,
    });
    setPhotos((prev) =>
      prev.map((p, idx) =>
        idx === activeIdx
          ? { ...p, rotation: nextRotation, crop: nextCrop, processedUrl }
          : p
      )
    );
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      setActiveIdx(Math.max(0, Math.min(idx, next.length - 1)));
      return next;
    });
  };

  const checkCameraPermission = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraPermissionHelp(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      stream.getTracks().forEach((t) => t.stop());
      setCameraPermissionHelp(false);
    } catch {
      setCameraPermissionHelp(true);
    }
  };

  return (
    <div className="rounded-[16px] bg-[#141B24] border border-[#243041] p-4 sm:p-5 space-y-4">
      <div>
        <h3 className="font-heading text-lg font-bold text-[#F4F7FA]">{title}</h3>
        <p className="text-sm text-[#93A1B3] mt-0.5">{subtitle}</p>
      </div>

      {/* Lighting & Blur Tips */}
      <div className="rounded-[12px] bg-[#0B0F14] border border-[#243041] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#93A1B3]">
        <Sun className="w-4 h-4 text-[#FFB020] shrink-0" />
        <span>
          <strong className="text-[#F4F7FA]">Tips:</strong> Good light • Hold steady to avoid blur • Keep items inside the frame
        </span>
      </div>

      {/* Primary Camera & Gallery Buttons (48px+ tap targets) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <label
          onClick={() => {
            // Non-blocking check in case browser blocks camera
            void checkCameraPermission();
          }}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-sm cursor-pointer transition"
        >
          <Camera className="w-5 h-5" />
          Take Photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFile}
            className="hidden"
          />
        </label>

        <label className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] font-semibold text-sm cursor-pointer transition">
          <ImageIcon className="w-5 h-5 text-[#7C6CFF]" />
          Choose from Gallery
          <input
            type="file"
            accept="image/*"
            multiple={allowMultiple}
            onChange={handleFile}
            className="hidden"
          />
        </label>

        {onSample && (
          <button
            type="button"
            onClick={onSample}
            disabled={scanning}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] bg-[#0B0F14] hover:bg-[#243041] border border-[#243041] text-[#F4F7FA] font-semibold text-sm cursor-pointer transition"
          >
            <Sparkles className="w-4 h-4 text-[#FFB020]" />
            {sampleLabel}
          </button>
        )}
      </div>

      {/* Camera Permission Denied Help */}
      {cameraPermissionHelp && (
        <div className="rounded-[12px] bg-[#FFB020]/10 border border-[#FFB020]/40 p-3.5 text-xs text-[#FFB020] space-y-1.5">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Camera access is blocked
          </div>
          <p className="text-[#F4F7FA]/90">
            Allow camera access in your phone browser settings (Lock icon → Permissions → Camera), or tap <strong>Choose from Gallery</strong> above to pick an existing photo.
          </p>
        </div>
      )}

      {/* Preview with Framing Guide, Rotate, Crop, Retake & Multi-Photo Queue */}
      {activePhoto && (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-[16px] border border-[#243041] bg-[#0B0F14]">
            <img
              src={activePhoto.processedUrl}
              alt={`Captured preview ${activeIdx + 1}`}
              className="w-full max-h-72 object-contain mx-auto"
            />
            {/* Framing Guide Reticle */}
            <div className="absolute inset-4 border border-dashed border-[#2EE6A6]/45 rounded-[12px] pointer-events-none" />
            {scanning && (
              <div className="absolute inset-0 bg-[#0B0F14]/45 pointer-events-none">
                <div className="absolute inset-x-0 h-0.5 bg-[#2EE6A6] shadow-[0_0_14px_#2EE6A6] animate-scan-line" />
              </div>
            )}
          </div>

          {/* Multi-photo thumbnails */}
          {allowMultiple && photos.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {photos.map((p, idx) => (
                <div key={p.id} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`w-14 h-14 rounded-[10px] overflow-hidden border-2 cursor-pointer ${
                      idx === activeIdx ? 'border-[#2EE6A6]' : 'border-[#243041]'
                    }`}
                  >
                    <img
                      src={p.processedUrl}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FF5C6C] text-[#F4F7FA] flex items-center justify-center text-xs cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <label className="w-14 h-14 shrink-0 rounded-[10px] border border-dashed border-[#243041] bg-[#0B0F14] flex items-center justify-center text-[#93A1B3] hover:text-[#2EE6A6] cursor-pointer">
                <Plus className="w-5 h-5" />
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* Rotate, Crop & Retake Controls (48px tap targets) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateActiveTransform({ rotation: (activePhoto.rotation + 90) % 360 })
              }
              className="min-h-[48px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-[#0B0F14] border border-[#243041] text-xs font-semibold text-[#F4F7FA] cursor-pointer"
            >
              <RotateCw className="w-4 h-4 text-[#2EE6A6]" />
              Rotate
            </button>

            <button
              type="button"
              onClick={() => {
                const nextCrop: CropPreset =
                  activePhoto.crop === 'full'
                    ? 'square'
                    : activePhoto.crop === 'square'
                      ? 'landscape'
                      : 'full';
                void updateActiveTransform({ crop: nextCrop });
              }}
              className="min-h-[48px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-[#0B0F14] border border-[#243041] text-xs font-semibold text-[#F4F7FA] cursor-pointer"
            >
              <Crop className="w-4 h-4 text-[#7C6CFF]" />
              Crop: {activePhoto.crop}
            </button>

            <button
              type="button"
              onClick={() => removePhoto(activeIdx)}
              className="min-h-[48px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-[#0B0F14] border border-[#243041] text-xs font-semibold text-[#93A1B3] hover:text-[#FF5C6C] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Retake
            </button>
          </div>

          {/* Error + Keep Photo + Retry */}
          {error && (
            <div className="rounded-[12px] bg-[#FF5C6C]/15 border border-[#FF5C6C]/40 p-3 text-xs text-[#FF5C6C] flex flex-wrap items-center justify-between gap-2">
              <span>{error} (Your photo is safely kept.)</span>
              <button
                type="button"
                onClick={() => onAnalyze(photos)}
                className="min-h-[48px] px-4 py-2 rounded-[10px] bg-[#FF5C6C] text-[#F4F7FA] font-bold text-xs cursor-pointer"
              >
                Retry Upload
              </button>
            </div>
          )}

          {/* Analyze Action */}
          <button
            type="button"
            onClick={() => onAnalyze(photos)}
            disabled={scanning}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[#2EE6A6] hover:bg-[#2EE6A6]/90 text-[#0B0F14] font-bold text-base disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {scanning
              ? `Analyzing ${photos.length} photo${photos.length > 1 ? 's' : ''}...`
              : `Analyze ${photos.length} Photo${photos.length > 1 ? 's' : ''}`}
          </button>
        </div>
      )}
    </div>
  );
};
