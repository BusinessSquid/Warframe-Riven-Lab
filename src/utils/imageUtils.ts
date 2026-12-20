export const SUPPORTED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export function validateImageFile(file: File): string | null {
  const mime = (file.type || '').toLowerCase();
  if (!SUPPORTED_IMAGE_MIME.has(mime)) {
    return `Unsupported image format "${file.type || 'unknown'}". Please use PNG, JPG, JPEG, or WEBP.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${mb} MB). Maximum size is 8 MB — crop or compress it first.`;
  }
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode screenshot image.'));
    img.src = dataUrl;
  });
}

/**
 * Generates both a crisp OCR-ready image (max 1600px) and a compact persistent thumbnail (max 340px).
 */
export async function prepareScreenshotAssets(
  dataUrl: string,
  mimeType = 'image/png'
): Promise<{ workingDataUrl: string; thumbnailDataUrl: string; mimeType: string }> {
  const img = await loadImage(dataUrl);

  const makeScaled = (maxDim: number, quality: number, outMime: string): string => {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL(outMime, quality);
  };

  const workingMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
  const workingDataUrl =
    Math.max(img.width, img.height) > 1600 ? makeScaled(1600, 0.92, workingMime) : dataUrl;
  const thumbnailDataUrl = makeScaled(340, 0.72, 'image/jpeg');

  return { workingDataUrl, thumbnailDataUrl, mimeType: workingMime };
}

/**
 * Crops an image using normalized coordinates (0..1) and returns both working and thumbnail data URLs.
 */
export async function cropImageDataUrl(
  dataUrl: string,
  crop: { x: number; y: number; width: number; height: number }
): Promise<{ workingDataUrl: string; thumbnailDataUrl: string; mimeType: string }> {
  const img = await loadImage(dataUrl);
  const sx = Math.max(0, Math.round(crop.x * img.width));
  const sy = Math.max(0, Math.round(crop.y * img.height));
  const sw = Math.max(16, Math.min(img.width - sx, Math.round(crop.width * img.width)));
  const sh = Math.max(16, Math.min(img.height - sy, Math.round(crop.height * img.height)));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas cropping is unavailable in this browser.');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const croppedUrl = canvas.toDataURL('image/png');
  return prepareScreenshotAssets(croppedUrl, 'image/png');
}

/**
 * Attempts to read image files from the browser Clipboard API.
 * Returns null if permission is denied or unsupported, allowing the UI to show a friendly fallback.
 */
export async function readImageFilesFromClipboardApi(): Promise<{
  files: File[];
  error?: string;
}> {
  if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
    return {
      files: [],
      error: 'Direct button clipboard read is unavailable in this browser context. Click the paste box and press Ctrl+V, or use Drag & Drop / File Picker.',
    };
  }
  try {
    const items = await navigator.clipboard.read();
    const files: File[] = [];
    for (const item of items) {
      const imageType = item.types.find((t) => t.startsWith('image/'));
      if (imageType) {
        const blob = await item.getType(imageType);
        const ext = imageType.split('/')[1] || 'png';
        files.push(new File([blob], `clipboard-riven-${Date.now()}.${ext}`, { type: imageType }));
      }
    }
    if (files.length === 0) {
      return {
        files: [],
        error: 'No image found on your clipboard. Copy a screenshot (e.g., Windows Snipping Tool or Print Screen) and try again.',
      };
    }
    return { files };
  } catch {
    return {
      files: [],
      error: 'Browser blocked automatic clipboard access. Click inside the paste target and press Ctrl+V, or drop/select a screenshot file.',
    };
  }
}
