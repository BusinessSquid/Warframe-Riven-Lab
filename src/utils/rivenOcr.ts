import type { Weapon } from '../types/warframe';
import {
  mergeParsedRegionResults,
  parseRivenOcrText,
  scoreParsedRivenResult,
  type ParsedRivenOcrResult,
} from './rivenOcrParser';

export interface OcrProgressUpdate {
  stage: 'preprocessing' | 'loading_engine' | 'recognizing' | 'parsing';
  progress: number; // 0 to 100
  message: string;
}

export interface OcrScanOptions {
  /** Try multiple image variants + region passes for higher accuracy (slightly slower). Default: true */
  multiPass?: boolean;
  /** Optional relative crop rect applied before OCR. */
  onProgress?: (update: OcrProgressUpdate) => void;
}

interface ImageVariant {
  name: string;
  dataUrl: string;
  psm: '6' | '11'; // SINGLE_BLOCK or SPARSE_TEXT
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode screenshot image.'));
    img.src = dataUrl;
  });
}

function renderBaseCanvas(img: HTMLImageElement, targetWidthCap = 1800, minTargetWidth = 960): HTMLCanvasElement {
  const aspect = img.height / Math.max(1, img.width);
  let targetWidth = img.width;
  if (targetWidth < minTargetWidth) {
    targetWidth = Math.min(targetWidthCap, Math.round(targetWidth * Math.min(3, minTargetWidth / Math.max(1, targetWidth))));
  } else if (targetWidth > targetWidthCap) {
    targetWidth = targetWidthCap;
  }
  const targetHeight = Math.max(1, Math.round(targetWidth * aspect));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  }
  return canvas;
}

/**
 * Crops a normalized sub-region (0..1) from an existing canvas.
 */
function sliceCanvas(
  src: HTMLCanvasElement,
  region: { x: number; y: number; w: number; h: number }
): HTMLCanvasElement {
  const sx = Math.max(0, Math.round(region.x * src.width));
  const sy = Math.max(0, Math.round(region.y * src.height));
  const sw = Math.max(20, Math.min(src.width - sx, Math.round(region.w * src.width)));
  const sh = Math.max(20, Math.min(src.height - sy, Math.round(region.h * src.height)));
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return out;
}

/**
 * Soft-contrast inverted grayscale: preserves decimals (.), plus/minus signs, and '%'
 * without hard binary clipping that destroys thin glyphs.
 */
function makeSoftInvertedGrayscale(base: HTMLCanvasElement): string {
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const ctx = c.getContext('2d');
  if (!ctx) return base.toDataURL('image/png');
  ctx.drawImage(base, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;

  // Percentile-based stretch (1%..99%) avoids single outlier sparks blowing out contrast
  const hist = new Uint32Array(256);
  const totalPixels = c.width * c.height;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.min(255, Math.max(0, Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])));
    hist[lum]++;
  }
  const lowTarget = totalPixels * 0.02;
  const highTarget = totalPixels * 0.99;
  let cum = 0;
  let lo = 0;
  let hi = 255;
  for (let i = 0; i < 256; i++) {
    cum += hist[i];
    if (cum >= lowTarget && lo === 0) lo = i;
    if (cum >= highTarget) {
      hi = i;
      break;
    }
  }
  const span = Math.max(30, hi - lo);

  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const norm = Math.max(0, Math.min(1, (lum - lo) / span));
    // Gentle S-curve (gamma 1.15) pushes faint smoke down while keeping '.' and '-' crisp
    const curved = Math.pow(norm, 1.15);
    const inv = Math.round((1 - curved) * 255);
    d[i] = inv;
    d[i + 1] = inv;
    d[i + 2] = inv;
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Purple-channel aware inversion tailored for Warframe Riven cards:
 * Light lavender/white stat text separates sharply from dark purple/indigo smoky frames.
 */
function makeRivenCardVariant(base: HTMLCanvasElement): string {
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const ctx = c.getContext('2d');
  if (!ctx) return base.toDataURL('image/png');
  ctx.drawImage(base, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    // Green channel drops in purple card art while remaining high in white/lavender glyphs
    const textSignal = 0.25 * r + 0.55 * g + 0.2 * b;
    const boosted = Math.max(0, Math.min(255, (textSignal - 75) * 1.65));
    const inv = 255 - Math.round(boosted);
    d[i] = inv;
    d[i + 1] = inv;
    d[i + 2] = inv;
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Local adaptive threshold using a fast integral image (Bradley method).
 * Handles both bright/washed-out backgrounds and uneven translucent card art.
 */
function makeAdaptiveThresholdVariant(base: HTMLCanvasElement): string {
  const w = base.width;
  const h = base.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return base.toDataURL('image/png');
  ctx.drawImage(base, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    gray[p] = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
  }

  // Build summed-area table (Float64 to prevent overflow on large screenshots)
  const sat = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const rowOff = y * (w + 1);
    const prevOff = (y - 1) * (w + 1);
    const gOff = (y - 1) * w;
    for (let x = 1; x <= w; x++) {
      rowSum += gray[gOff + x - 1];
      sat[rowOff + x] = sat[prevOff + x] + rowSum;
    }
  }

  const radius = Math.max(8, Math.round(Math.min(w, h) / 28));
  const brightDelta = 18; // text is noticeably brighter than surrounding translucent card
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        sat[(y1 + 1) * (w + 1) + (x1 + 1)] -
        sat[y0 * (w + 1) + (x1 + 1)] -
        sat[(y1 + 1) * (w + 1) + x0] +
        sat[y0 * (w + 1) + x0];
      const localMean = sum / area;
      const g = gray[y * w + x];
      // Bright local peaks become dark ink on white paper for Tesseract
      const isInk = g > localMean + brightDelta;
      const out = isInk ? 0 : 255;
      const idx = (y * w + x) * 4;
      d[idx] = out;
      d[idx + 1] = out;
      d[idx + 2] = out;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

function makeLightGrayscale(base: HTMLCanvasElement): string {
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const ctx = c.getContext('2d');
  if (!ctx) return base.toDataURL('image/png');
  ctx.drawImage(base, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

function buildVariants(base: HTMLCanvasElement, multiPass: boolean): ImageVariant[] {
  const softInv = makeSoftInvertedGrayscale(base);
  if (!multiPass) {
    return [{ name: 'Soft inverted grayscale', dataUrl: softInv, psm: '6' }];
  }
  return [
    { name: 'Riven card contrast (purple-aware)', dataUrl: makeRivenCardVariant(base), psm: '6' },
    { name: 'Soft inverted grayscale', dataUrl: softInv, psm: '6' },
    { name: 'Adaptive local threshold', dataUrl: makeAdaptiveThresholdVariant(base), psm: '11' },
    { name: 'Original light grayscale', dataUrl: makeLightGrayscale(base), psm: '6' },
  ];
}

/**
 * Attempts to locate the purple Riven card bounding box on wide/full-screen screenshots
 * by scoring columns and rows rich in violet/magenta/lavender pixels.
 * Returns null if the image already looks tightly cropped or detection is uncertain.
 */
function detectRivenCardRegion(src: HTMLCanvasElement): { x: number; y: number; w: number; h: number } | null {
  const aspect = src.width / Math.max(1, src.height);
  if (aspect < 1.15) return null; // Already portrait / tightly cropped card

  const ctx = src.getContext('2d');
  if (!ctx) return null;
  const w = src.width;
  const h = src.height;
  const step = Math.max(2, Math.floor(Math.min(w, h) / 220));
  const data = ctx.getImageData(0, 0, w, h).data;

  const cols = Math.ceil(w / step);
  const rows = Math.ceil(h / step);
  const colScore = new Float32Array(cols);
  const rowScore = new Float32Array(rows);
  let totalPurple = 0;

  for (let y = 0; y < h; y += step) {
    const rIdx = Math.floor(y / step);
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Riven cards carry elevated blue+red over green (lavender/violet smoke)
      if (b > g + 14 && b > 55 && r > g + 4 && b >= r - 25) {
        colScore[Math.floor(x / step)] += 1;
        rowScore[rIdx] += 1;
        totalPurple++;
      }
    }
  }

  if (totalPurple < cols * rows * 0.025) return null;

  const maxCol = Math.max(...colScore);
  const maxRow = Math.max(...rowScore);
  if (maxCol < 6 || maxRow < 6) return null;

  const cThresh = maxCol * 0.25;
  const rThresh = maxRow * 0.22;

  let minC = cols;
  let maxC = 0;
  for (let c = 0; c < cols; c++) {
    if (colScore[c] >= cThresh) {
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    }
  }
  let minR = rows;
  let maxR = 0;
  for (let r = 0; r < rows; r++) {
    if (rowScore[r] >= rThresh) {
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
    }
  }

  const rw = (maxC - minC) / cols;
  const rh = (maxR - minR) / rows;
  if (rw < 0.12 || rw > 0.72 || rh < 0.28 || rh > 0.98) return null;

  const padX = Math.min(0.025, rw * 0.08);
  const padY = Math.min(0.025, rh * 0.06);
  const rx = Math.max(0, minC / cols - padX);
  const ry = Math.max(0, minR / rows - padY);
  return {
    x: rx,
    y: ry,
    w: Math.min(1 - rx, rw + padX * 2),
    h: Math.min(1 - ry, rh + padY * 2),
  };
}

/**
 * Runs 100% client-side multi-pass + region-guided OCR via lazily loaded Tesseract.js.
 * Screenshots NEVER leave the user's browser.
 * On first use, Tesseract.js downloads its open-source engine and English traineddata
 * from jsDelivr CDN and caches them in the browser.
 */
export async function recognizeRivenScreenshot(
  dataUrl: string,
  weapons: Weapon[],
  fallbackWeapon: Weapon | null,
  onProgressOrOptions?: ((update: OcrProgressUpdate) => void) | OcrScanOptions
): Promise<ParsedRivenOcrResult> {
  const options: OcrScanOptions =
    typeof onProgressOrOptions === 'function'
      ? { onProgress: onProgressOrOptions, multiPass: true }
      : onProgressOrOptions ?? { multiPass: true };
  const onProgress = options.onProgress;
  const multiPass = options.multiPass !== false;

  onProgress?.({
    stage: 'preprocessing',
    progress: 8,
    message: 'Preparing screenshot variants locally (auto-detecting card, contrast, adaptive threshold)...',
  });

  let baseCanvas: HTMLCanvasElement | null = null;
  let variants: ImageVariant[] = [];
  try {
    const img = await loadImage(dataUrl);
    const fullCanvas = renderBaseCanvas(img, 1800, 960);
    const detectedCard = detectRivenCardRegion(fullCanvas);
    if (detectedCard) {
      const cropped = sliceCanvas(fullCanvas, detectedCard);
      const cropImg = cropped;
      const cropUp =
        cropImg.width < 700
          ? (() => {
              const scale = Math.min(2.5, 900 / Math.max(1, cropImg.width));
              const up = document.createElement('canvas');
              up.width = Math.round(cropImg.width * scale);
              up.height = Math.round(cropImg.height * scale);
              const uctx = up.getContext('2d');
              if (uctx) {
                uctx.imageSmoothingEnabled = true;
                uctx.imageSmoothingQuality = 'high';
                uctx.drawImage(cropImg, 0, 0, up.width, up.height);
              }
              return up;
            })()
          : cropImg;
      baseCanvas = cropUp;
      variants = buildVariants(cropUp, multiPass);
    } else {
      baseCanvas = fullCanvas;
      variants = buildVariants(fullCanvas, multiPass);
    }
  } catch {
    variants = [{ name: 'Original screenshot', dataUrl, psm: '6' }];
  }

  onProgress?.({
    stage: 'loading_engine',
    progress: 20,
    message: 'Loading local Tesseract.js OCR engine (first use caches English model in browser)...',
  });

  let createWorkerFn: (typeof import('tesseract.js'))['createWorker'];
  let PSM: (typeof import('tesseract.js'))['PSM'];
  try {
    const tesseract = await import('tesseract.js');
    createWorkerFn = tesseract.createWorker;
    PSM = tesseract.PSM;
  } catch (err) {
    throw new Error(
      `Failed to load local OCR engine: ${err instanceof Error ? err.message : 'Unknown error'}. Use manual entry below.`
    );
  }

  let worker: Awaited<ReturnType<typeof createWorkerFn>> | null = null;
  try {
    worker = await createWorkerFn('eng', 1, {
      logger: (m) => {
        if (m.status === 'loading language traineddata' || m.status === 'initializing tesseract') {
          onProgress?.({
            stage: 'loading_engine',
            progress: Math.round(20 + (m.progress || 0) * 20),
            message: 'Caching English OCR model locally in your browser...',
          });
        }
      },
    });

    await worker.setParameters({
      preserve_interword_spaces: '1',
    });

    let bestResult: ParsedRivenOcrResult | null = null;
    let bestScore = -9999;
    let bestVariantName = variants[0]?.name ?? 'Default';

    // Pass 1: Evaluate full-card preprocessed variants and keep the strongest read
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      onProgress?.({
        stage: 'recognizing',
        progress: Math.round(42 + (i / Math.max(1, variants.length)) * 34),
        message: `Scanning pass ${i + 1}/${variants.length}: ${v.name}...`,
      });

      await worker.setParameters({
        tessedit_pageseg_mode: v.psm === '11' ? PSM.SPARSE_TEXT : PSM.SINGLE_BLOCK,
      });

      const result = await worker.recognize(v.dataUrl);
      const rawText = result.data.text || '';
      const engineConfidence = Math.max(0.05, Math.min(1, (result.data.confidence || 45) / 100));
      const parsed = parseRivenOcrText(rawText, weapons, fallbackWeapon, engineConfidence);
      parsed.winningVariant = v.name;
      const score = scoreParsedRivenResult(parsed);

      if (score > bestScore) {
        bestScore = score;
        bestResult = parsed;
        bestVariantName = v.name;
      }

      // Fast exit if we already got an ultra-clean read (weapon + 2-3 stats + negative + rank)
      if (
        parsed.weaponMatched &&
        parsed.positives.length >= 2 &&
        parsed.negative &&
        parsed.rankDetected &&
        parsed.unrecognizedStatLines.length === 0 &&
        engineConfidence >= 0.72
      ) {
        break;
      }
    }

    // Pass 2: Region-specific refinement on cropped card (header / body / footer) if anything is missing
    const needsRegions =
      multiPass &&
      baseCanvas &&
      bestResult &&
      (!bestResult.weaponMatched || bestResult.positives.length < 2 || !bestResult.rankDetected);

    if (needsRegions && baseCanvas && bestResult) {
      onProgress?.({
        stage: 'recognizing',
        progress: 82,
        message: 'Refining Riven name, stats, and rank regions locally...',
      });

      const runRegion = async (
        region: { x: number; y: number; w: number; h: number },
        useAdaptive = false
      ): Promise<ParsedRivenOcrResult | null> => {
        if (!worker || !baseCanvas) return null;
        const sliced = sliceCanvas(baseCanvas, region);
        const imgDataUrl = useAdaptive ? makeAdaptiveThresholdVariant(sliced) : makeSoftInvertedGrayscale(sliced);
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const r = await worker.recognize(imgDataUrl);
        return parseRivenOcrText(
          r.data.text || '',
          weapons,
          fallbackWeapon,
          Math.max(0.05, Math.min(1, (r.data.confidence || 45) / 100))
        );
      };

      const headerRes = !bestResult.weaponMatched
        ? await runRegion({ x: 0.04, y: 0.08, w: 0.92, h: 0.48 })
        : null;
      const bodyRes = bestResult.positives.length < 2
        ? await runRegion({ x: 0.04, y: 0.34, w: 0.92, h: 0.52 }, true)
        : null;
      const footerRes = !bestResult.rankDetected
        ? await runRegion({ x: 0.04, y: 0.72, w: 0.92, h: 0.28 })
        : null;

      bestResult = mergeParsedRegionResults(bestResult, {
        header: headerRes,
        body: bodyRes,
        footer: footerRes,
      });
      bestResult.winningVariant = `${bestVariantName} + region refinement`;
    }

    onProgress?.({
      stage: 'parsing',
      progress: 96,
      message: 'Validating detected stats against weapon catalog...',
    });

    if (!bestResult) {
      return parseRivenOcrText('', weapons, fallbackWeapon, 0.05);
    }
    return bestResult;
  } catch (err) {
    throw new Error(
      `Local OCR could not read this image (${err instanceof Error ? err.message : 'recognition error'}). Check your internet connection for first-time OCR model download, crop tighter to the Riven card, or enter stats manually.`
    );
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}
