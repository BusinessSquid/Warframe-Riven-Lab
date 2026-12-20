import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import {
  getApplicableNegativeStats,
  getApplicablePositiveStats,
  getExpectedRivenRange,
  RIVEN_STAT_META,
} from '../data/rivenPools';
import { hasWeaponMismatch } from '../engine/comparisonEngine';
import type { ComparisonEntry, Polarity, RivenStatEntry, RivenStatKey, Weapon } from '../types/warframe';
import { PolarityIcon } from './ArsenalIcons';

const POLARITIES: Polarity[] = ['Madurai', 'Vazarin', 'Naramon', 'Zenurik', 'Unairu'];

export function RivenEditReviewModal({
  entry,
  targetWeapon,
  weapons,
  onCancel,
  onSave,
}: {
  entry: ComparisonEntry;
  targetWeapon: Weapon;
  weapons: Weapon[];
  onCancel: () => void;
  onSave: (updated: ComparisonEntry) => void;
}) {
  const [label, setLabel] = useState(entry.label);
  const [isOriginal, setIsOriginal] = useState(Boolean(entry.isOriginal));
  const [riven, setRiven] = useState({
    ...entry.riven,
    positives: entry.riven.positives.map((p) => ({ ...p })),
    negative: entry.riven.negative ? { ...entry.riven.negative } : null,
  });

  const selectedRivenWeapon = weapons.find((w) => w.id === riven.weaponId) ?? targetWeapon;
  const posPool = getApplicablePositiveStats(selectedRivenWeapon.modClass);
  const negPool = getApplicableNegativeStats(selectedRivenWeapon.modClass);

  const previewEntry: ComparisonEntry = {
    ...entry,
    label,
    isOriginal,
    riven,
  };
  const mismatch = hasWeaponMismatch(previewEntry, targetWeapon);

  const updatePositive = (idx: number, patch: Partial<RivenStatEntry>) => {
    setRiven((prev) => {
      const next = [...prev.positives];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, positives: next };
    });
  };

  const addPositive = () => {
    if (riven.positives.length >= 3) return;
    const unused = posPool.find((k) => !riven.positives.some((p) => p.stat === k)) ?? 'damage';
    const range = getExpectedRivenRange(unused, selectedRivenWeapon.modClass, selectedRivenWeapon.disposition, riven.positives.length + 1, Boolean(riven.negative), false);
    setRiven((prev) => ({
      ...prev,
      positives: [...prev.positives, { stat: unused, value: range.avg }],
    }));
  };

  const removePositive = (idx: number) => {
    if (riven.positives.length <= 2) return;
    setRiven((prev) => ({
      ...prev,
      positives: prev.positives.filter((_, i) => i !== idx),
    }));
  };

  const fillAverageValues = () => {
    const nPos = riven.positives.length;
    const hasNeg = Boolean(riven.negative);
    setRiven((prev) => ({
      ...prev,
      positives: prev.positives.map((p) => ({
        ...p,
        value: getExpectedRivenRange(p.stat, selectedRivenWeapon.modClass, selectedRivenWeapon.disposition, nPos, hasNeg, false, prev.rank, prev.maxRank).avg,
      })),
      negative: prev.negative
        ? {
            ...prev.negative,
            value: getExpectedRivenRange(prev.negative.stat, selectedRivenWeapon.modClass, selectedRivenWeapon.disposition, nPos, hasNeg, true, prev.rank, prev.maxRank).avg,
          }
        : null,
    }));
  };

  const handleConfirm = () => {
    onSave({
      ...entry,
      label: label.trim() || riven.rivenName || 'Riven Roll',
      isOriginal,
      riven: {
        ...riven,
        confirmed: true,
        label: label.trim() || riven.rivenName || 'Riven Roll',
      },
      ocrStatus: 'verified',
      weaponMismatch: mismatch,
      updatedAt: Date.now(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Verify and edit ${entry.label}`}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl bg-[#0b131e] border border-[#2b4665] rounded-sm shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-[#1e3148] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb] leading-tight">
              {entry.ocrStatus === 'needs_review' ? 'Review OCR Extraction & Confirm' : 'Edit Riven Roll'}
            </h2>
            <p className="text-xs text-[#8ea4bc]">
              {entry.ocrConfidence
                ? `Local Tesseract.js OCR confidence: ${Math.round(entry.ocrConfidence * 100)}% (processed privately on-device). Verify every number before ranking.`
                : 'Adjust stats, weapon identity, polarity, or role before calculating comparisons.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close review dialog"
            className="p-1.5 text-[#8ea4bc] hover:text-[#e6eef7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Screenshot reference if present */}
          {(entry.screenshotDataUrl || entry.thumbnailDataUrl) && (
            <div className="md:col-span-5 space-y-2.5">
              <div className="bg-[#060a10] border border-[#1e3148] rounded-sm p-2 flex items-center justify-center">
                <img
                  src={entry.screenshotDataUrl ?? entry.thumbnailDataUrl}
                  alt={`Screenshot for ${entry.label}`}
                  className="max-h-72 max-w-full object-contain rounded-sm"
                />
              </div>
              {entry.ocrStatus === 'needs_review' && (
                <div className="text-xs text-[#fcd34d] bg-[#241c0d] border border-[#92400e]/60 px-3 py-2 rounded-sm flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#fbbf24]" aria-hidden="true" />
                  <span>OCR output is unverified until you confirm. Correct any misread percentages or signs.</span>
                </div>
              )}
              {entry.ocrError && (
                <div className="text-xs text-[#fecaca] bg-[#281316] border border-[#b91c1c]/60 px-3 py-2 rounded-sm">
                  {entry.ocrError}
                </div>
              )}
              {entry.ocrRawText && (
                <details className="bg-[#090e15] border border-[#222b37] rounded-sm p-2.5 text-[11px]">
                  <summary className="cursor-pointer text-[#8c9aab] hover:text-[#e2e8ee]">
                    Inspect raw local OCR text
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap font-mono text-[10px] text-[#b6c1cc] max-h-32 overflow-y-auto">
                    {entry.ocrRawText}
                  </pre>
                </details>
              )}
            </div>
          )}

          {/* Right: Editable Fields */}
          <div className={`${entry.screenshotDataUrl || entry.thumbnailDataUrl ? 'md:col-span-7' : 'md:col-span-12'} space-y-4`}>
            {mismatch && (
              <div className="text-xs text-[#fecaca] bg-[#2b1518] border border-[#dc2626]/70 px-3 py-2.5 rounded-sm flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" aria-hidden="true" />
                <div>
                  <span className="font-semibold">Weapon mismatch detected:</span> This Riven is assigned to{' '}
                  <strong>{riven.weaponName}</strong>, while the comparison target is <strong>{targetWeapon.name}</strong>.
                  Verify the weapon below before comparing.
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cmp-edit-label" className="block text-xs text-[#8ea4bc] mb-1">
                  Comparison Label
                </label>
                <input
                  id="cmp-edit-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#09111b] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="cmp-edit-riven-name" className="block text-xs text-[#8ea4bc] mb-1">
                  Riven Name
                </label>
                <input
                  id="cmp-edit-riven-name"
                  type="text"
                  value={riven.rivenName ?? ''}
                  onChange={(e) => setRiven((prev) => ({ ...prev, rivenName: e.target.value }))}
                  placeholder="e.g. Torid Crita-visican"
                  className="w-full h-9 px-2.5 bg-[#09111b] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cmp-edit-weapon" className="block text-xs text-[#8ea4bc] mb-1">
                  Riven Weapon Identity
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="cmp-edit-weapon"
                    value={riven.weaponId}
                    onChange={(e) => {
                      const w = weapons.find((x) => x.id === e.target.value);
                      if (w) setRiven((prev) => ({ ...prev, weaponId: w.id, weaponName: w.name }));
                    }}
                    className="flex-1 h-9 px-2.5 bg-[#09111b] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
                  >
                    {weapons.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.disposition.toFixed(2)})
                      </option>
                    ))}
                  </select>
                  {mismatch && (
                    <button
                      type="button"
                      onClick={() => setRiven((prev) => ({ ...prev, weaponId: targetWeapon.id, weaponName: targetWeapon.name }))}
                      className="wf-btn wf-btn-secondary h-9 px-2.5 text-[11px]"
                    >
                      Match {targetWeapon.name.split(' ')[0]}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label htmlFor="cmp-edit-pol" className="block text-[11px] text-[#8ea4bc] mb-1">
                  Polarity
                </label>
                <div className="flex items-center gap-1">
                  <select
                    id="cmp-edit-pol"
                    value={riven.polarity}
                    onChange={(e) => setRiven((prev) => ({ ...prev, polarity: e.target.value as Polarity }))}
                    className="w-full h-8 px-1.5 bg-[#09111b] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
                  >
                    {POLARITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <PolarityIcon polarity={riven.polarity} className="w-3.5 h-3.5 text-[#bea3d8] shrink-0" />
                </div>
              </div>
              <div>
                <label htmlFor="cmp-edit-rank" className="block text-[11px] text-[#8ea4bc] mb-1">
                  Rank (0–8)
                </label>
                <input
                  id="cmp-edit-rank"
                  type="number"
                  min={0}
                  max={8}
                  value={riven.rank}
                  onChange={(e) => setRiven((prev) => ({ ...prev, rank: Math.max(0, Math.min(8, Number(e.target.value) || 0)) }))}
                  className="w-full h-8 px-2 bg-[#09111b] border border-[#243952] font-mono text-xs tabular-nums text-[#e6eef7] rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="cmp-edit-drain" className="block text-[11px] text-[#8ea4bc] mb-1">
                  Drain
                </label>
                <input
                  id="cmp-edit-drain"
                  type="number"
                  min={10}
                  max={18}
                  value={riven.drain}
                  onChange={(e) => setRiven((prev) => ({ ...prev, drain: Math.max(10, Math.min(18, Number(e.target.value) || 18)) }))}
                  className="w-full h-8 px-2 bg-[#09111b] border border-[#243952] font-mono text-xs tabular-nums text-[#e6eef7] rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="cmp-edit-rerolls" className="block text-[11px] text-[#8ea4bc] mb-1">
                  Rerolls
                </label>
                <input
                  id="cmp-edit-rerolls"
                  type="number"
                  min={0}
                  value={riven.rerolls}
                  onChange={(e) => setRiven((prev) => ({ ...prev, rerolls: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full h-8 px-2 bg-[#09111b] border border-[#243952] font-mono text-xs tabular-nums text-[#e6eef7] rounded-sm"
                />
              </div>
            </div>

            {/* Positive stats */}
            <div className="space-y-2 pt-2 border-t border-[#1e3148]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#d8b4fe]">Positive Stats (2–3)</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={fillAverageValues}
                    className="text-[11px] text-[#9cb3cc] hover:text-[#e6eef7] cursor-pointer"
                  >
                    Fill Avg Roll
                  </button>
                  {riven.positives.length < 3 && (
                    <button
                      type="button"
                      onClick={addPositive}
                      className="inline-flex items-center gap-1 text-xs text-[#8ab8c9] hover:text-[#cbdce3] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add Positive
                    </button>
                  )}
                </div>
              </div>

              {riven.positives.map((p, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    aria-label={`Positive stat ${idx + 1}`}
                    value={p.stat}
                    onChange={(e) => updatePositive(idx, { stat: e.target.value as RivenStatKey })}
                    className="col-span-7 h-9 px-2.5 bg-[#09111b] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
                  >
                    {posPool.map((k) => (
                      <option key={k} value={k}>
                        {RIVEN_STAT_META[k].label} ({RIVEN_STAT_META[k].unit})
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={`Positive value ${idx + 1}`}
                    type="number"
                    step="0.1"
                    value={p.value}
                    onChange={(e) => updatePositive(idx, { value: Number(e.target.value) })}
                    className="col-span-4 h-9 px-2.5 bg-[#09111b] border border-[#243952] font-mono text-xs tabular-nums text-[#e9d5ff] rounded-sm"
                  />
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={riven.positives.length <= 2}
                      onClick={() => removePositive(idx)}
                      aria-label={`Remove positive ${idx + 1}`}
                      className="p-1.5 text-[#7e98b3] hover:text-[#f87171] disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Negative stat */}
            <div className="space-y-2 pt-2 border-t border-[#1e3148]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#fca5a5]">Negative Stat (Optional)</span>
                <button
                  type="button"
                  onClick={() => {
                    if (riven.negative) {
                      setRiven((prev) => ({ ...prev, negative: null }));
                    } else {
                      const defNeg: RivenStatKey = selectedRivenWeapon.modClass === 'Melee' ? 'slideCrit' : 'zoom';
                      const r = getExpectedRivenRange(defNeg, selectedRivenWeapon.modClass, selectedRivenWeapon.disposition, riven.positives.length, true, true);
                      setRiven((prev) => ({ ...prev, negative: { stat: defNeg, value: r.avg } }));
                    }
                  }}
                  className="text-xs text-[#8ab8c9] hover:text-[#cbdce3] cursor-pointer"
                >
                  {riven.negative ? 'Remove Negative' : 'Add Negative'}
                </button>
              </div>
              {riven.negative && (
                <div className="grid grid-cols-12 gap-2 items-center">
                  <select
                    aria-label="Negative stat"
                    value={riven.negative.stat}
                    onChange={(e) =>
                      setRiven((prev) => ({
                        ...prev,
                        negative: prev.negative ? { ...prev.negative, stat: e.target.value as RivenStatKey } : null,
                      }))
                    }
                    className="col-span-7 h-9 px-2.5 bg-[#09111b] border border-[#4a2626] text-xs text-[#fee2e2] rounded-sm"
                  >
                    {negPool.map((k) => (
                      <option key={k} value={k}>
                        {RIVEN_STAT_META[k].label} ({RIVEN_STAT_META[k].unit})
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Negative value"
                    type="number"
                    step="0.1"
                    value={riven.negative.value}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setRiven((prev) => ({
                        ...prev,
                        negative: prev.negative ? { ...prev.negative, value: v > 0 ? -v : v } : null,
                      }));
                    }}
                    className="col-span-5 h-9 px-2.5 bg-[#09111b] border border-[#4a2626] font-mono text-xs tabular-nums text-[#fca5a5] rounded-sm"
                  />
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#cbd5e1] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isOriginal}
                onChange={(e) => setIsOriginal(e.target.checked)}
                className="accent-[#d4af37]"
              />
              Mark as Original Roll (baseline reference during rerolling; never overwritten by hypotheticals)
            </label>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#222b37] flex items-center justify-end gap-2 bg-[#0b0e13]">
          <button
            type="button"
            onClick={onCancel}
            className="wf-btn wf-btn-secondary h-8 px-3.5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="wf-btn wf-btn-primary h-8 px-4"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Confirm & Compare Roll
          </button>
        </div>
      </div>
    </div>
  );
}
