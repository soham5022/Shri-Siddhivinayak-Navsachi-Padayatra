export const ALLOWED_GALLERY_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const DEFAULT_MAX_UPLOAD_MB = 10;

export interface OptimizedGalleryFiles {
  displayBlob: Blob;
  thumbnailBlob: Blob;
  displayFile: File;
  thumbnailFile: File;
  width: number;
  height: number;
  aspectRatio: number;
}

export function validateGalleryUploadFile(
  file: File,
  maxUploadMb = DEFAULT_MAX_UPLOAD_MB
): { valid: boolean; errorCode?: 'UNSUPPORTED_FILE_TYPE' | 'FILE_TOO_LARGE' } {
  if (!ALLOWED_GALLERY_MIME_TYPES.has(file.type)) {
    return { valid: false, errorCode: 'UNSUPPORTED_FILE_TYPE' };
  }
  const maxBytes = Math.max(1, maxUploadMb) * 1024 * 1024;
  if (file.size > maxBytes) {
    return { valid: false, errorCode: 'FILE_TOO_LARGE' };
  }
  return { valid: true };
}

export function computeScaledDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension: number
): { width: number; height: number } {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    throw new Error('INVALID_IMAGE_DIMENSIONS');
  }
  const largest = Math.max(naturalWidth, naturalHeight);
  if (largest <= maxDimension) {
    return { width: naturalWidth, height: naturalHeight };
  }
  const ratio = maxDimension / largest;
  return {
    width: Math.max(1, Math.round(naturalWidth * ratio)),
    height: Math.max(1, Math.round(naturalHeight * ratio)),
  };
}

function loadBitmapOrElement(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; release: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      resolve({
        width,
        height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        release: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('IMAGE_DECODE_FAILED'));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('WEBP_ENCODE_FAILED'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Optimizes an uploaded image strictly in the browser:
 * - Preserves original aspect ratio (never distorts or stretches)
 * - Strips all EXIF / GPS metadata via clean canvas rasterization
 * - Encodes both display (max 1800px) and thumbnail (max 520px) WebP assets
 */
export async function optimizeGalleryImage(
  file: File,
  baseName = crypto.randomUUID()
): Promise<OptimizedGalleryFiles> {
  const source = await loadBitmapOrElement(file);
  try {
    const displaySize = computeScaledDimensions(source.width, source.height, 1800);
    const thumbSize = computeScaledDimensions(source.width, source.height, 520);

    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = displaySize.width;
    displayCanvas.height = displaySize.height;
    const displayCtx = displayCanvas.getContext('2d');
    if (!displayCtx) throw new Error('CANVAS_UNAVAILABLE');
    source.draw(displayCtx, displaySize.width, displaySize.height);

    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = thumbSize.width;
    thumbCanvas.height = thumbSize.height;
    const thumbCtx = thumbCanvas.getContext('2d');
    if (!thumbCtx) throw new Error('CANVAS_UNAVAILABLE');
    source.draw(thumbCtx, thumbSize.width, thumbSize.height);

    const [displayBlob, thumbnailBlob] = await Promise.all([
      canvasToWebpBlob(displayCanvas, 0.86),
      canvasToWebpBlob(thumbCanvas, 0.8),
    ]);

    const aspectRatio = Number((source.width / source.height).toFixed(3));
    return {
      displayBlob,
      thumbnailBlob,
      displayFile: new File([displayBlob], `${baseName}.webp`, { type: 'image/webp' }),
      thumbnailFile: new File([thumbnailBlob], `${baseName}-thumb.webp`, { type: 'image/webp' }),
      width: displaySize.width,
      height: displaySize.height,
      aspectRatio,
    };
  } finally {
    source.release();
  }
}
