import { useRef, useState } from 'react';
import { Crop, RotateCcw, X } from 'lucide-react';
import { cropImageDataUrl } from '../utils/imageUtils';

export function ImageCropModal({
  imageDataUrl,
  title,
  onCancel,
  onApply,
}: {
  imageDataUrl: string;
  title: string;
  onCancel: () => void;
  onApply: (
    result: { workingDataUrl: string; thumbnailDataUrl: string; mimeType: string },
    retryOcr: boolean
  ) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState({ x: 0.08, y: 0.08, width: 0.84, height: 0.84 });
  const [dragging, setDragging] = useState<{ startX: number; startY: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getRelPoint = (clientX: number, clientY: number) => {
    const rect = imgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getRelPoint(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging({ startX: pt.x, startY: pt.y });
    setCrop({ x: pt.x, y: pt.y, width: 0.02, height: 0.02 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const pt = getRelPoint(e.clientX, e.clientY);
    const x = Math.min(dragging.startX, pt.x);
    const y = Math.min(dragging.startY, pt.y);
    const width = Math.max(0.05, Math.abs(pt.x - dragging.startX));
    const height = Math.max(0.05, Math.abs(pt.y - dragging.startY));
    setCrop({
      x,
      y,
      width: Math.min(1 - x, width),
      height: Math.min(1 - y, height),
    });
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleConfirm = async (retryOcr: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await cropImageDataUrl(imageDataUrl, crop);
      onApply(res, retryOcr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not crop screenshot.');
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Crop screenshot for ${title}`}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl bg-[#0e1218] border border-[#323f50] rounded-[2px] shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-[#222b37] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#8ab8c9]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f1f6fb] leading-tight">
                Crop Screenshot
              </h2>
              <p className="text-xs text-[#8ea4bc]">
                Drag across the image to frame the Riven card tightly for cleaner OCR accuracy.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel cropping"
            className="p-1.5 text-[#8ea4bc] hover:text-[#e6eef7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-auto flex-1 flex flex-col items-center justify-center bg-[#060a10]">
          <div
            className="relative inline-block select-none touch-none cursor-crosshair max-w-full"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <img
              ref={imgRef}
              src={imageDataUrl}
              alt="Crop source screenshot"
              draggable={false}
              className="max-h-[55vh] max-w-full block rounded-sm"
            />
            {/* Dark overlay outside crop */}
            <div className="pointer-events-none absolute inset-0 bg-black/45" />
            {/* Highlighted crop frame */}
            <div
              className="pointer-events-none absolute border-2 border-[#76afc2] shadow-[0_0_0_9999px_rgba(0,0,0,0.2)]"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
                height: `${crop.height * 100}%`,
                backgroundColor: 'rgba(118, 175, 194, 0.08)',
              }}
            >
              <div className="absolute -top-5 left-0 text-[10px] font-mono tabular-nums text-[#cbe0e8] bg-[#0b0f15] px-1.5 py-0.5 border border-[#4c6f7f] whitespace-nowrap">
                {Math.round(crop.width * 100)}% × {Math.round(crop.height * 100)}%
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-3 text-xs text-[#fca5a5] bg-[#281316] border border-[#b91c1c]/60 px-3 py-1.5 rounded-sm">
              {error}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#222b37] flex flex-wrap items-center justify-between gap-2 bg-[#0b0e13]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCrop({ x: 0, y: 0, width: 1, height: 1 })}
              className="wf-btn wf-btn-secondary h-8 px-2.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Full
            </button>
            <button
              type="button"
              onClick={() => setCrop({ x: 0.25, y: 0.1, width: 0.5, height: 0.8 })}
              className="wf-btn wf-btn-secondary h-8 px-2.5"
            >
              Center Card
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleConfirm(false)}
              className="wf-btn wf-btn-secondary h-8 px-3.5"
            >
              Save Crop
            </button>
            <button
              type="button"
              disabled={busy}
              aria-busy={busy}
              onClick={() => handleConfirm(true)}
              className="wf-btn wf-btn-primary h-8 px-4"
            >
              {busy ? 'Cropping...' : 'Crop & Retry OCR'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
