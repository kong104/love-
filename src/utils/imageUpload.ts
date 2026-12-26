/**
 * Client-side photo compression helper.
 * Turns any phone gallery/camera image into a crisp, compact JPEG data URI
 * so it displays instantly and fits cleanly inside localStorage and Firestore.
 */
export interface CompressedImageResult {
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export async function compressImageFileToDataUrl(
  file: File,
  options: { maxDimension?: number; maxBytes?: number } = {}
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a photo file (JPG, PNG, or WebP).');
  }

  const maxDimension = options.maxDimension ?? 720;
  const maxBytes = options.maxBytes ?? 110_000;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    let targetW = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    let targetH = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not process image on this browser.');
    }

    const render = (w: number, h: number, quality: number) => {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', quality);
    };

    const qualities = [0.82, 0.72, 0.62, 0.52];
    let dataUrl = '';
    for (const q of qualities) {
      dataUrl = render(targetW, targetH, q);
      if (dataUrl.length <= maxBytes) break;
    }

    if (dataUrl.length > maxBytes) {
      targetW = Math.max(1, Math.round(targetW * 0.72));
      targetH = Math.max(1, Math.round(targetH * 0.72));
      dataUrl = render(targetW, targetH, 0.55);
    }

    const sizeBytes = Math.round((dataUrl.length * 3) / 4);
    return {
      dataUrl,
      sizeBytes,
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatPhotoSizeKb(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}
