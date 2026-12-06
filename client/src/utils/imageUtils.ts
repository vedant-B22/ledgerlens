export type CropPreset = 'full' | 'square' | 'landscape';

/**
 * Loads an image/blob URL, applies rotation (0, 90, 180, 270), optional crop preset,
 * and compresses to JPEG (max 1280px) to save mobile bandwidth while keeping text sharp.
 * Note: createImageBitmap / <img> respects EXIF orientation automatically in modern browsers.
 */
export async function processImageForUpload(
  dataUrl: string,
  options: { rotation?: number; crop?: CropPreset; maxDim?: number; quality?: number } = {}
): Promise<string> {
  const rotation = ((options.rotation ?? 0) % 360 + 360) % 360;
  const crop = options.crop ?? 'full';
  const maxDim = options.maxDim ?? 1280;
  const quality = options.quality ?? 0.82;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image'));
    el.src = dataUrl;
  });

  // Compute source crop region
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth || img.width;
  let sh = img.naturalHeight || img.height;

  if (crop === 'square') {
    const side = Math.min(sw, sh);
    sx = Math.round((sw - side) / 2);
    sy = Math.round((sh - side) / 2);
    sw = side;
    sh = side;
  } else if (crop === 'landscape') {
    const targetRatio = 4 / 3;
    const currentRatio = sw / sh;
    if (currentRatio > targetRatio) {
      const newW = Math.round(sh * targetRatio);
      sx = Math.round((sw - newW) / 2);
      sw = newW;
    } else {
      const newH = Math.round(sw / targetRatio);
      sy = Math.round((sh - newH) / 2);
      sh = newH;
    }
  }

  const rotated = rotation === 90 || rotation === 270;
  const outW = rotated ? sh : sw;
  const outH = rotated ? sw : sh;
  const scale = Math.min(1, maxDim / Math.max(outW, outH));
  const finalW = Math.max(1, Math.round(outW * scale));
  const finalH = Math.max(1, Math.round(outH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = finalW;
  canvas.height = finalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.translate(finalW / 2, finalH / 2);
  ctx.rotate((rotation * Math.PI) / 180);

  const drawW = rotated ? finalH : finalW;
  const drawH = rotated ? finalW : finalH;
  ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);

  return canvas.toDataURL('image/jpeg', quality);
}
