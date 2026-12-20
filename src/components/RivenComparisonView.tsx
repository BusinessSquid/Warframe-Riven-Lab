import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  CopyPlus,
  Crop,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Replace,
  Trash2,
  Trophy,
  Upload,
  ChevronDown,
  ChevronUp,
  Lock,
} from 'lucide-react';
import { PRESET_RIVENS } from '../data/presetRivens';
import {
  formatRivenStat,
  getApplicableNegativeStats,
  getApplicablePositiveStats,
  getExpectedRivenRange,
  RIVEN_STAT_META,
} from '../data/rivenPools';
import { hasWeaponMismatch, matchWeaponByName, rankComparisonEntries } from '../engine/comparisonEngine';
import { createSyntheticRiven } from '../engine/rivenEngine';
import type {
  ComparisonEntry,
  Enemy,
  OptimizationObjective,
  Polarity,
  Riven,
  RivenStatEntry,
  RivenStatKey,
  SimulationConfig,
  Weapon,
} from '../types/warframe';
import {
  prepareScreenshotAssets,
  readFileAsDataUrl,
  readImageFilesFromClipboardApi,
  validateImageFile,
} from '../utils/imageUtils';
import { recognizeRivenScreenshot } from '../utils/rivenOcr';
import { toRivenStatEntries } from '../utils/rivenOcrParser';
import { DispositionPips } from './ArsenalIcons';
import { ImageCropModal } from './ImageCropModal';
import { ModArtwork } from './ModArtwork';
import { ModTooltipTrigger } from './ModTooltip';
import { RivenEditReviewModal } from './RivenEditReviewModal';
import { formatCompactNumber } from './WeaponOptimizerView';

const POLARITIES: Polarity[] = ['Madurai', 'Vazarin', 'Naramon', 'Zenurik', 'Unairu'];

const OBJECTIVES: Array<{ value: OptimizationObjective; label: string }> = [
  { value: 'steel_path', label: 'Steel Path' },
  { value: 'boss_damage', label: 'Boss Damage' },
  { value: 'max_crit', label: 'Max Critical' },
  { value: 'sustained_dps', label: 'Sustained DPS' },
  { value: 'burst_dps', label: 'Burst DPS' },
  { value: 'single_shot', label: 'Single Shot' },
  { value: 'status_output', label: 'Status Output' },
  { value: 'general_purpose', label: 'General Purpose' },
  { value: 'melee_damage', label: 'Melee Damage' },
  { value: 'selected_enemy', label: 'Selected Enemy' },
];

export function RivenComparisonView({
  weapon,
  weapons,
  enemies,
  enemy,
  sim,
  objective,
  entries,
  onWeaponChange,
  onObjectiveChange,
  onSimChange,
  onAddEntry,
  onUpdateEntry,
  onRemoveEntry,
  onClearEntries,
  onLoadWinner,
}: {
  weapon: Weapon;
  weapons: Weapon[];
  enemies: Enemy[];
  enemy: Enemy;
  sim: SimulationConfig;
  objective: OptimizationObjective;
  entries: ComparisonEntry[];
  onWeaponChange: (id: string) => void;
  onObjectiveChange: (obj: OptimizationObjective) => void;
  onSimChange: (patch: Partial<SimulationConfig>) => void;
  onAddEntry: (entry: ComparisonEntry) => void;
  onUpdateEntry: (id: string, patch: Partial<ComparisonEntry> | ((prev: ComparisonEntry) => ComparisonEntry)) => void;
  onRemoveEntry: (id: string) => void;
  onClearEntries: () => void;
  onLoadWinner: (riven: Riven) => void;
}) {
  const [dragActive, setDragActive] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [croppingEntryId, setCroppingEntryId] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [expandedBuildIds, setExpandedBuildIds] = useState<Record<string, boolean>>({});
  const [showRerollDrawer, setShowRerollDrawer] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const pasteBoxRef = useRef<HTMLDivElement>(null);

  // Hypothetical reroll builder state (never overwrites original Riven!)
  const posPool = getApplicablePositiveStats(weapon.modClass);
  const negPool = getApplicableNegativeStats(weapon.modClass);
  const [hypoStats, setHypoStats] = useState<RivenStatKey[]>(() =>
    weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee'
      ? ['critDamage', 'attackSpeed', 'range']
      : ['critChance', 'critDamage', 'multishot']
  );
  const [hypoNeg, setHypoNeg] = useState<RivenStatKey | 'none'>(() =>
    weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee' ? 'slideCrit' : 'zoom'
  );
  const [hypoLabel, setHypoLabel] = useState('');

  // Keep hypothetical stat selection valid when weapon category changes
  useEffect(() => {
    const validPos = hypoStats.filter((s) => posPool.includes(s));
    if (validPos.length < 2) {
      setHypoStats(
        weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee'
          ? ['critDamage', 'attackSpeed', 'range']
          : ['critChance', 'critDamage', 'multishot']
      );
    }
    if (hypoNeg !== 'none' && !negPool.includes(hypoNeg)) {
      setHypoNeg(weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee' ? 'slideCrit' : 'zoom');
    }
  }, [weapon.modClass]);

  const showBanner = useCallback((kind: 'info' | 'error' | 'success', text: string) => {
    setStatusBanner({ kind, text });
  }, []);

  /**
   * Runs 100% client-side Tesseract.js OCR for a specific comparison entry.
   * Screenshots never leave the browser. NEVER auto-confirms OCR — sets status to 'needs_review'.
   */
  const runOcrForEntry = useCallback(
    async (entryId: string, dataUrl: string, _mimeType: string) => {
      onUpdateEntry(entryId, {
        ocrStatus: 'scanning',
        ocrError: undefined,
      });

      try {
        const parsed = await recognizeRivenScreenshot(dataUrl, weapons, weapon);
        const matchedWeapon = matchWeaponByName(parsed.weaponName || '', weapons);
        const resolvedWeapon = matchedWeapon ?? weapon;
        const mappedPos = toRivenStatEntries(parsed.positives);
        const mappedNeg: RivenStatEntry | null = parsed.negative
          ? { stat: parsed.negative.stat, value: parsed.negative.value }
          : null;
        const validPol: Polarity = POLARITIES.includes(parsed.polarity) ? parsed.polarity : 'Madurai';

        if (mappedPos.length === 0) {
          onUpdateEntry(entryId, (prev) => ({
            ...prev,
            ocrStatus: 'error',
            ocrRawText: parsed.rawText,
            ocrConfidence: parsed.confidence,
            ocrError:
              parsed.warnings[0] ||
              'Local OCR could not detect Riven stats. Crop closer to the card or click Review / Edit for manual entry.',
            updatedAt: Date.now(),
          }));
          showBanner('error', 'No stats recognized clearly from screenshot. Open Review / Edit to enter stats manually.');
          return;
        }

        onUpdateEntry(entryId, (prev) => {
          const updatedRiven: Riven = {
            ...prev.riven,
            weaponId: resolvedWeapon.id,
            weaponName: parsed.weaponName || resolvedWeapon.name,
            rivenName: parsed.rivenName || prev.riven.rivenName || `${resolvedWeapon.name} Riven`,
            polarity: validPol,
            rank: typeof parsed.rank === 'number' ? Math.max(0, Math.min(8, parsed.rank)) : 8,
            maxRank: typeof parsed.maxRank === 'number' && parsed.maxRank > 0 ? parsed.maxRank : 8,
            drain: typeof parsed.drain === 'number' && parsed.drain > 0 ? parsed.drain : 18,
            masteryRank: typeof parsed.masteryRank === 'number' ? parsed.masteryRank : 12,
            rerolls: typeof parsed.rerolls === 'number' ? parsed.rerolls : 0,
            positives: mappedPos,
            negative: mappedNeg,
            confirmed: false, // Never silently accept OCR
            source: 'ocr',
            ocrConfidence: parsed.confidence,
            notes: parsed.warnings.join(' '),
          };

          const updated: ComparisonEntry = {
            ...prev,
            label: parsed.rivenName || prev.label,
            riven: updatedRiven,
            ocrStatus: 'needs_review',
            ocrConfidence: parsed.confidence,
            ocrRawText: parsed.rawText,
            detectedWeaponName: parsed.weaponName || undefined,
            ocrError: undefined,
            updatedAt: Date.now(),
          };
          updated.weaponMismatch = hasWeaponMismatch(updated, weapon);
          return updated;
        });

        showBanner(
          'success',
          `Local OCR extracted "${parsed.rivenName || parsed.weaponName || 'Riven'}" (${Math.round(parsed.confidence * 100)}% confidence). Review & confirm stats before finalizing comparison.`
        );
      } catch (err) {
        onUpdateEntry(entryId, (prev) => ({
          ...prev,
          ocrStatus: 'error',
          ocrError:
            err instanceof Error
              ? err.message
              : 'Local OCR failed. Use Review / Edit to enter stats manually.',
          updatedAt: Date.now(),
        }));
      }
    },
    [onUpdateEntry, showBanner, weapon, weapons]
  );

  /**
   * Handles incoming image files from Ctrl+V, Paste button, drag-and-drop, or file input.
   */
  const ingestImageFiles = useCallback(
    async (files: File[], replaceId?: string) => {
      if (files.length === 0) return;
      let addedCount = 0;

      for (const file of files) {
        const validationError = validateImageFile(file);
        if (validationError) {
          showBanner('error', validationError);
          continue;
        }

        try {
          const rawUrl = await readFileAsDataUrl(file);
          const { workingDataUrl, thumbnailDataUrl, mimeType } = await prepareScreenshotAssets(rawUrl, file.type);

          if (replaceId) {
            onUpdateEntry(replaceId, (prev) => ({
              ...prev,
              screenshotDataUrl: workingDataUrl,
              thumbnailDataUrl,
              mimeType,
              ocrStatus: 'scanning',
              ocrError: undefined,
              updatedAt: Date.now(),
            }));
            runOcrForEntry(replaceId, workingDataUrl, mimeType);
          } else {
            const seqNum = entries.length + addedCount + 1;
            const isFirst = entries.length === 0 && addedCount === 0;
            addedCount++;
            const newId = `cmp-${Date.now()}-${addedCount}-${Math.random().toString(36).slice(2, 7)}`;
            const placeholderRiven = createSyntheticRiven(
              weapon,
              weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee'
                ? ['critDamage', 'attackSpeed']
                : ['critChance', 'critDamage'],
              null,
              `Screenshot ${seqNum}`
            );
            placeholderRiven.confirmed = false;
            placeholderRiven.source = 'ocr';

            const newEntry: ComparisonEntry = {
              id: newId,
              label: `Screenshot #${seqNum}`,
              isOriginal: isFirst,
              sourceType: 'screenshot',
              riven: placeholderRiven,
              screenshotDataUrl: workingDataUrl,
              thumbnailDataUrl,
              mimeType,
              ocrStatus: 'scanning',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };

            onAddEntry(newEntry);
            showBanner('info', `Added screenshot #${seqNum}. Running local browser OCR (Tesseract.js)...`);
            runOcrForEntry(newId, workingDataUrl, mimeType);
          }
        } catch (err) {
          showBanner('error', err instanceof Error ? err.message : 'Failed to process screenshot.');
        }
      }
    },
    [entries.length, onAddEntry, onUpdateEntry, runOcrForEntry, showBanner, weapon]
  );

  // Smart Ctrl+V paste listener — NEVER interferes with text editing inside inputs/textareas/selects
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const items = e.clipboardData?.items;
      if (!items) return;

      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) imageFiles.push(f);
        }
      }

      if (imageFiles.length === 0) return;
      // Do not intercept text paste while typing in form controls
      if (isEditingText) return;

      e.preventDefault();
      ingestImageFiles(imageFiles);
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [ingestImageFiles]);

  const handlePasteButtonClick = async () => {
    const { files, error } = await readImageFilesFromClipboardApi();
    if (error) {
      showBanner('info', error);
      pasteBoxRef.current?.focus();
      return;
    }
    await ingestImageFiles(files);
  };

  const handleAddManualEntry = () => {
    const isMelee = weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee';
    const riven = createSyntheticRiven(
      weapon,
      isMelee ? ['critDamage', 'attackSpeed', 'range'] : ['critChance', 'critDamage', 'multishot'],
      isMelee ? 'slideCrit' : 'zoom',
      `Manual Roll #${entries.length + 1}`
    );
    riven.source = 'manual';
    riven.confirmed = false;
    const entry: ComparisonEntry = {
      id: `cmp-man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: entries.length === 0 ? 'Original Roll' : `Manual Roll #${entries.length + 1}`,
      isOriginal: entries.length === 0,
      sourceType: 'manual',
      riven,
      ocrStatus: 'needs_review',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    onAddEntry(entry);
    setEditingEntryId(entry.id);
  };

  const handleAddHypotheticalReroll = () => {
    const label = hypoLabel.trim() || `Reroll #${entries.filter((e) => !e.isOriginal).length + 1}`;
    const riven = createSyntheticRiven(
      weapon,
      hypoStats.filter(Boolean),
      hypoNeg === 'none' ? null : hypoNeg,
      label
    );
    const entry: ComparisonEntry = {
      id: `cmp-hyp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      isOriginal: false, // Never overwrites original roll!
      sourceType: 'hypothetical',
      riven,
      ocrStatus: 'verified',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    onAddEntry(entry);
    setHypoLabel('');
    showBanner('success', `Added hypothetical reroll "${label}". Your original roll remains preserved.`);
  };

  const handleLoadStarterPair = () => {
    const preset = PRESET_RIVENS[weapon.id];
    const isMelee = weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee';
    const r1 =
      preset ??
      createSyntheticRiven(
        weapon,
        isMelee ? ['critDamage', 'attackSpeed', 'range'] : ['critChance', 'critDamage', 'multishot'],
        isMelee ? 'slideCrit' : 'zoom',
        'Original Roll (Preset)'
      );
    const r2 = createSyntheticRiven(
      weapon,
      isMelee ? ['damage', 'elementalToxin', 'initialCombo'] : ['damage', 'multishot', 'elementalToxin'],
      isMelee ? 'impact' : 'recoil',
      'Reroll Candidate (Raw + Toxin)'
    );
    const r3 = createSyntheticRiven(
      weapon,
      isMelee ? ['critDamage', 'initialCombo', 'attackSpeed'] : ['critDamage', 'multishot', 'fireRate'],
      isMelee ? 'finisherDamage' : 'ammoMax',
      'Reroll Candidate (CD + MS + FR)'
    );
    [r1, r2, r3].forEach((r, i) => {
      onAddEntry({
        id: `cmp-ex-${Date.now()}-${i}`,
        label: i === 0 ? 'Original Roll' : r.label || `Example Roll ${i + 1}`,
        isOriginal: i === 0,
        sourceType: 'preset',
        riven: { ...r, confirmed: true },
        ocrStatus: 'verified',
        createdAt: Date.now() + i,
        updatedAt: Date.now() + i,
      });
    });
    showBanner('success', `Loaded 3 example rolls for ${weapon.name} to demonstrate side-by-side ranking.`);
  };

  const handleDuplicateAsReroll = (entry: ComparisonEntry) => {
    const clone: ComparisonEntry = {
      ...entry,
      id: `cmp-dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${entry.label} (Reroll Copy)`,
      isOriginal: false, // Original is always protected!
      sourceType: 'hypothetical',
      riven: {
        ...entry.riven,
        id: `riven-dup-${Date.now()}`,
        rerolls: (entry.riven.rerolls ?? 0) + 1,
        positives: entry.riven.positives.map((p) => ({ ...p })),
        negative: entry.riven.negative ? { ...entry.riven.negative } : null,
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    onAddEntry(clone);
    setEditingEntryId(clone.id);
  };

  // Compute live ranked builds under consistent shared assumptions
  const rankedRows = useMemo(() => {
    if (entries.length === 0) return [];
    return rankComparisonEntries(weapon, entries, enemy, sim, objective);
  }, [entries, weapon, enemy, sim, objective]);

  const unverifiedCount = entries.filter((e) => e.ocrStatus === 'needs_review').length;
  const mismatchCount = rankedRows.filter((r) => r.weaponMismatch).length;
  const editingEntry = entries.find((e) => e.id === editingEntryId) ?? null;
  const croppingEntry = entries.find((e) => e.id === croppingEntryId) ?? null;
  const canEquipRiven = weapon.category !== 'Exalted';

  const toggleHypoStat = (stat: RivenStatKey) => {
    setHypoStats((prev) => {
      if (prev.includes(stat)) {
        if (prev.length <= 2) return prev;
        return prev.filter((s) => s !== stat);
      }
      if (prev.length >= 3) return [...prev.slice(1), stat];
      return [...prev, stat];
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1e2631] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#eaeff4]">
            Riven Comparison & Reroll Studio
          </h1>
          <p className="text-sm text-[#8c9aab] mt-1 max-w-2xl">
            Paste screenshots with Ctrl+V, drop multiple rolls, or build hypothetical rerolls. Every roll generates its own locked-Riven 8-mod build under identical assumptions.
          </p>
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-mono tabular-nums text-[#8c9aab]">
            {entries.length} {entries.length === 1 ? 'roll' : 'rolls'} loaded
          </span>
          {entries.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="wf-btn wf-btn-danger h-8 px-3"
            >
              Clear Session
            </button>
          )}
          {entries.length > 0 && confirmClear && (
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] text-[#d99aa1]">Discard all {entries.length}?</span>
              <button
                type="button"
                onClick={() => {
                  onClearEntries();
                  setConfirmClear(false);
                }}
                className="wf-btn wf-btn-danger h-7 px-2.5 text-[11px]"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="wf-btn wf-btn-secondary h-7 px-2.5 text-[11px]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Screenshot-First Paste Target (restrained gunmetal & steel dashed rule) */}
      <section
        ref={pasteBoxRef}
        tabIndex={0}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const dropped = Array.from(e.dataTransfer.files ?? []).filter((f) => f.type.startsWith('image/'));
          if (dropped.length > 0) ingestImageFiles(dropped);
          else showBanner('error', 'Drop PNG, JPG, JPEG, or WEBP screenshot files.');
        }}
        aria-label="Screenshot paste and drop zone"
        className={`rounded-[2px] border border-dashed p-5 transition-colors focus-visible:outline-2 focus-visible:outline-[#76afc2] ${
          dragActive
            ? 'border-[#65a2b5] bg-[#131b24]'
            : 'border-[#2e3a4a] bg-[#0c1016] hover:border-[#44556b]'
        }`}
      >
        {/* Hidden file inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label="Select Riven screenshots"
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            if (list.length > 0) ingestImageFiles(list);
            e.target.value = '';
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label="Replace Riven screenshot"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f && replaceTargetId) ingestImageFiles([f], replaceTargetId);
            setReplaceTargetId(null);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-[2px] bg-[#131820] border border-[#2c3645] flex items-center justify-center shrink-0">
              <ClipboardPaste className="w-5 h-5 text-[#76afc2]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#eaeff4] leading-tight">
                Paste Riven Screenshots Directly (Ctrl+V)
              </h2>
              <p className="text-xs text-[#8c9aab] mt-1">
                Copy any roll with Windows Snipping Tool (<span className="font-mono text-[#cbd4de]">Win+Shift+S</span>) or from Warframe and press <span className="font-mono text-[#cbd4de]">Ctrl+V</span> anywhere on this page. Supports multiple rolls in one session — no 3-entry limit.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePasteButtonClick}
              className="wf-btn wf-btn-primary h-9 px-3.5"
            >
              <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
              Paste Screenshot
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="wf-btn wf-btn-secondary h-9 px-3"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Select Images
            </button>
            <button
              type="button"
              onClick={handleAddManualEntry}
              className="wf-btn wf-btn-secondary h-9 px-3"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Manual Roll
            </button>
            <button
              type="button"
              onClick={() => setShowRerollDrawer((v) => !v)}
              className={`wf-btn h-9 px-3 ${
                showRerollDrawer
                  ? 'wf-btn-secondary border-[#537b8c] text-[#f0f5f8]'
                  : 'wf-btn-secondary'
              }`}
            >
              <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Hypothetical Reroll
            </button>
          </div>
        </div>

        {statusBanner && (
          <div
            className={`mt-3.5 px-3 py-2 rounded-[2px] text-xs flex items-start justify-between gap-2 border ${
              statusBanner.kind === 'error'
                ? 'bg-[#1f1315] border-[#783c44] text-[#f0c5ca]'
                : statusBanner.kind === 'success'
                ? 'bg-[#101c15] border-[#2f5a3e] text-[#a5d6b5]'
                : 'bg-[#101720] border-[#2c3f52] text-[#b9d2df]'
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-[11px] opacity-80 hover:opacity-100 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Collapsible Hypothetical Reroll Builder (preserves Original Roll untouched!) */}
      {showRerollDrawer && (
        <section className="arsenal-panel rounded-[2px] p-4 space-y-3 border-[#2c3c4f]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#eaeff4]">
                Add Hypothetical Reroll Candidate
              </h3>
              <p className="text-xs text-[#8c9aab]">
                Uses average expected roll magnitudes at {weapon.name} disposition ({weapon.disposition.toFixed(2)}). Never overwrites your Original Roll.
              </p>
            </div>
            <input
              type="text"
              value={hypoLabel}
              onChange={(e) => setHypoLabel(e.target.value)}
              placeholder="Optional label (e.g. Dream Roll)"
              aria-label="Hypothetical reroll label"
              className="wf-input h-8 px-2.5 text-xs w-56"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {posPool.map((stat) => {
              const selected = hypoStats.includes(stat);
              const range = getExpectedRivenRange(stat, weapon.modClass, weapon.disposition, hypoStats.length, hypoNeg !== 'none', false);
              return (
                <button
                  key={stat}
                  type="button"
                  onClick={() => toggleHypoStat(stat)}
                  className={`wf-tab px-2.5 py-1 text-xs ${selected ? 'wf-tab-active' : ''}`}
                >
                  {RIVEN_STAT_META[stat].shortLabel} (+{range.avg.toFixed(0)})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <label htmlFor="cmp-hypo-neg" className="text-xs text-[#d99aa1]">
                Negative:
              </label>
              <select
                id="cmp-hypo-neg"
                value={hypoNeg}
                onChange={(e) => setHypoNeg(e.target.value as RivenStatKey | 'none')}
                className="wf-input h-8 px-2.5 text-xs"
              >
                <option value="none">No Negative</option>
                {negPool.map((k) => (
                  <option key={k} value={k}>
                    −{RIVEN_STAT_META[k].label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddHypotheticalReroll}
              className="wf-btn wf-btn-secondary h-8 px-3.5"
            >
              Add Reroll to Comparison
            </button>
          </div>
        </section>
      )}

      {/* Consistent Shared Comparison Assumptions Bar */}
      <section className="bg-[#0c1016] border border-[#222b37] rounded-[2px] p-3.5 flex flex-wrap items-end gap-3">
        <div className="min-w-0 w-full sm:min-w-[220px] sm:flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <label htmlFor="cmp-weapon-select" className="block text-[11px] text-[#8ea4bc] truncate">
              Target Weapon (Shared Across All Rolls)
            </label>
            <DispositionPips pips={weapon.dispositionPips} value={weapon.disposition} />
          </div>
          <select
            id="cmp-weapon-select"
            value={weapon.id}
            onChange={(e) => onWeaponChange(e.target.value)}
            className="w-full min-w-0 h-9 px-2.5 bg-[#080d14] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
          >
            {weapons.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.category} · {w.disposition.toFixed(2)})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[155px]">
          <label htmlFor="cmp-objective-select" className="block text-[11px] text-[#8ea4bc] mb-1">
            Ranking Objective
          </label>
          <select
            id="cmp-objective-select"
            value={objective}
            onChange={(e) => onObjectiveChange(e.target.value as OptimizationObjective)}
            className="w-full h-9 px-2.5 bg-[#080d14] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
          >
            {OBJECTIVES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[190px]">
          <label htmlFor="cmp-enemy-select" className="block text-[11px] text-[#8ea4bc] mb-1">
            Target Enemy (Lv {sim.enemyLevel})
          </label>
          <select
            id="cmp-enemy-select"
            value={sim.enemyId}
            onChange={(e) => onSimChange({ enemyId: e.target.value })}
            className="w-full h-9 px-2.5 bg-[#080d14] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
          >
            {enemies.map((en) => (
              <option key={en.id} value={en.id}>
                {en.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 h-9 px-1">
          <label className="inline-flex items-center gap-1.5 text-xs text-[#9cb3cc] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={sim.steelPath}
              onChange={(e) => onSimChange({ steelPath: e.target.checked })}
              className="accent-[#5a94a8]"
            />
            Steel Path
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-[#9cb3cc] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={sim.includeConditionals}
              onChange={(e) => onSimChange({ includeConditionals: e.target.checked })}
              className="accent-[#5a94a8]"
            />
            Max Stacks
          </label>
        </div>
      </section>

      {/* Integrity Warnings */}
      {!canEquipRiven && (
        <div className="px-4 py-3 bg-[#241c0d] border border-[#92400e]/70 text-xs text-[#fcd34d] rounded-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{weapon.name}</strong> is an Exalted weapon and cannot equip Rivens in Warframe. Builds below are shown without Riven slot locking for baseline comparison.
          </span>
        </div>
      )}
      {(unverifiedCount > 0 || mismatchCount > 0) && (
        <div className="flex flex-wrap gap-3 text-xs">
          {unverifiedCount > 0 && (
            <div className="flex-1 min-w-[260px] px-3.5 py-2.5 bg-[#241c0d] border border-[#92400e]/60 text-[#fde68a] rounded-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#fbbf24]" aria-hidden="true" />
              <span>
                {unverifiedCount} {unverifiedCount === 1 ? 'roll needs' : 'rolls need'} manual OCR review & confirmation before treating rankings as final.
              </span>
            </div>
          )}
          {mismatchCount > 0 && (
            <div className="flex-1 min-w-[260px] px-3.5 py-2.5 bg-[#2b1518] border border-[#dc2626]/60 text-[#fecaca] rounded-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#f87171]" aria-hidden="true" />
              <span>
                {mismatchCount} {mismatchCount === 1 ? 'entry has' : 'entries have'} a weapon mismatch against {weapon.name}. Open Review to correct weapon identity.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {entries.length === 0 && (
        <div className="arsenal-panel rounded-sm p-8 text-center space-y-4">
          <div className="max-w-lg mx-auto space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#f1f6fb]">
              No Riven Rolls in This Session Yet
            </h2>
            <p className="text-sm text-[#8ea4bc]">
              Paste a screenshot with <span className="font-mono text-[#e9d5ff]">Ctrl+V</span>, select multiple screenshots, enter a manual roll, or load 3 example rolls for {weapon.name} to inspect side-by-side ranking.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadStarterPair}
              className="wf-btn wf-btn-secondary h-9 px-4"
            >
              Load 3 Example Rolls for {weapon.name}
            </button>
            <button
              type="button"
              onClick={handleAddManualEntry}
              className="wf-btn wf-btn-secondary h-9 px-4"
            >
              Enter Manual Roll
            </button>
          </div>
        </div>
      )}

      {/* Screenshot Thumbnail Management Tray */}
      {entries.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#e6eef7]">
              Session Entries ({entries.length})
            </h2>
            <span className="text-[11px] text-[#7f98b3]">
              Saved automatically across navigation and reloads
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {entries.map((entry) => {
              const mismatch = hasWeaponMismatch(entry, weapon);
              const thumb = entry.thumbnailDataUrl ?? entry.screenshotDataUrl;
              return (
                <div
                  key={entry.id}
                  className={`bg-[#0c1420] border rounded-sm p-3 flex gap-3 items-start ${
                    mismatch
                      ? 'border-[#dc2626]/70'
                      : entry.ocrStatus === 'needs_review'
                      ? 'border-[#d97706]/70'
                      : entry.isOriginal
                      ? 'border-[#d4af37]/70'
                      : 'border-[#1e3148]'
                  }`}
                >
                  {/* Thumbnail */}
                  <div className="w-16 h-20 rounded-sm bg-[#060a10] border border-[#1d3047] shrink-0 overflow-hidden flex items-center justify-center">
                    {thumb ? (
                      <img src={thumb} alt={`Thumbnail for ${entry.label}`} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[10px] font-mono text-[#68829d] text-center px-1">
                        {entry.sourceType === 'hypothetical' ? 'HYPO' : entry.sourceType === 'preset' ? 'PRESET' : 'MANUAL'}
                      </span>
                    )}
                  </div>

                  {/* Metadata & per-image actions */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f1f6fb] truncate">
                          {entry.label}
                        </div>
                        <div className="text-[11px] text-[#8ea4bc] truncate">
                          {entry.isOriginal ? 'Original Roll · ' : ''}
                          {entry.riven.weaponName}
                          {mismatch ? ' (Mismatch)' : ''}
                        </div>
                      </div>
                      <span className="shrink-0">
                        {entry.ocrStatus === 'scanning' && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#bea3d8]" aria-label="Scanning OCR" />}
                        {entry.ocrStatus === 'needs_review' && <AlertTriangle className="w-3.5 h-3.5 text-[#fbbf24]" aria-label="Needs OCR review" />}
                        {entry.ocrStatus === 'verified' && <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80]" aria-label="Verified" />}
                        {entry.ocrStatus === 'error' && <AlertTriangle className="w-3.5 h-3.5 text-[#f87171]" aria-label="OCR Error" />}
                      </span>
                    </div>

                    {entry.ocrError && (
                      <div className="text-[10px] text-[#fca5a5] line-clamp-2">{entry.ocrError}</div>
                    )}

                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setEditingEntryId(entry.id)}
                        className="wf-btn wf-btn-secondary h-6 px-2 text-[10px]"
                      >
                        <Edit3 className="w-3 h-3" aria-hidden="true" />
                        {entry.ocrStatus === 'needs_review' ? 'Review' : 'Edit'}
                      </button>
                      {thumb && (
                        <>
                          <button
                            type="button"
                            onClick={() => setCroppingEntryId(entry.id)}
                            aria-label={`Crop ${entry.label}`}
                            className="wf-btn wf-btn-secondary h-6 px-2 text-[10px]"
                          >
                            <Crop className="w-3 h-3" aria-hidden="true" />
                            Crop
                          </button>
                          <button
                            type="button"
                            onClick={() => runOcrForEntry(entry.id, entry.screenshotDataUrl ?? thumb, entry.mimeType ?? 'image/png')}
                            aria-label={`Retry OCR for ${entry.label}`}
                            className="wf-btn wf-btn-secondary h-6 px-2 text-[10px]"
                          >
                            <RefreshCw className="w-3 h-3" aria-hidden="true" />
                            Retry
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceTargetId(entry.id);
                          replaceInputRef.current?.click();
                        }}
                        aria-label={`Replace image for ${entry.label}`}
                        className="wf-btn wf-btn-secondary h-6 px-2 text-[10px]"
                      >
                        <Replace className="w-3 h-3" aria-hidden="true" />
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateAsReroll(entry)}
                        title="Clone as hypothetical reroll without changing original"
                        aria-label={`Clone ${entry.label} as reroll`}
                        className="wf-btn wf-btn-ghost p-1"
                      >
                        <CopyPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveEntry(entry.id)}
                        aria-label={`Remove ${entry.label}`}
                        className="wf-btn wf-btn-danger p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Side-by-Side Ranked Comparison Cards (Unlimited Entries!) */}
      {rankedRows.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Side-by-Side Ranked Performance — {weapon.name}
            </h2>
            <span className="text-xs text-[#8ea4bc]">
              Theoretical pre-attenuation modeled DPS · {enemy.name} Lv {sim.enemyLevel}{sim.steelPath ? ' SP' : ''}
            </span>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              rankedRows.length === 1
                ? 'lg:grid-cols-1 max-w-xl'
                : rankedRows.length === 2
                ? 'lg:grid-cols-2'
                : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {rankedRows.map((row) => {
              const { entry, rank, build, dpsDeltaVsWinnerPct, dpsDeltaVsOriginalPct, modDiffVsWinner, explanation, negativeImpactNote, weaponMismatch } = row;
              const isWinner = rank === 1;
              const bd = build.breakdown;
              const expanded = Boolean(expandedBuildIds[entry.id]);
              return (
                <article
                  key={entry.id}
                  className={`arsenal-panel rounded-sm p-4 flex flex-col justify-between gap-4 ${
                    isWinner ? 'border-[#d4af37]' : weaponMismatch ? 'border-[#dc2626]/70' : ''
                  }`}
                >
                  <div className="space-y-3">
                    {/* Rank Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-xl font-bold text-[#f1f6fb]">
                            #{rank} {entry.label}
                          </span>
                          {isWinner && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#e2c567]">
                              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                              Best
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#9cb3cc] mt-0.5 flex flex-wrap gap-x-2">
                          {entry.isOriginal && <span className="text-[#d4af37] font-medium">Original Roll</span>}
                          <span>{entry.riven.rivenName ?? entry.riven.weaponName}</span>
                          {entry.ocrStatus === 'needs_review' && (
                            <span className="text-[#fbbf24]">Unverified OCR</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className={`text-sm font-semibold ${isWinner ? 'text-[#8ab8c9]' : 'text-[#e2e8ee]'}`}>
                          {formatCompactNumber(bd.totalEffectiveDps)}
                        </div>
                        <div className="text-[10px] text-[#8ea4bc]">
                          {isWinner ? 'Top DPS' : `${dpsDeltaVsWinnerPct.toFixed(1)}% vs #1`}
                        </div>
                      </div>
                    </div>

                    {/* Riven Stats Box */}
                    <div className="p-2.5 bg-[#121018] border border-[#453557] rounded-[2px] font-mono text-[11px] tabular-nums space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] font-sans text-[#bea3d8] mb-1">
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          {canEquipRiven ? 'Locked Slot 1' : 'Ignored (Exalted)'}
                        </span>
                        <span>{entry.riven.polarity} · D{entry.riven.drain}</span>
                      </div>
                      {entry.riven.positives.map((p, i) => (
                        <div key={i} className="text-[#d9cde6]">{formatRivenStat(p)}</div>
                      ))}
                      {entry.riven.negative && (
                        <div className="text-[#d99aa1]">{formatRivenStat(entry.riven.negative)}</div>
                      )}
                    </div>

                    {/* vs Original badge line */}
                    {dpsDeltaVsOriginalPct !== null && !entry.isOriginal && (
                      <div className="text-[11px] font-mono tabular-nums flex items-center justify-between px-2 py-1 bg-[#0a131f] border border-[#1a2e45] rounded-sm">
                        <span className="font-sans text-[#8ea4bc]">vs Original Roll</span>
                        <span className={dpsDeltaVsOriginalPct >= 0 ? 'text-[#4ade80]' : 'text-[#f87171]'}>
                          {dpsDeltaVsOriginalPct >= 0 ? '+' : ''}
                          {dpsDeltaVsOriginalPct.toFixed(1)}% DPS
                        </span>
                      </div>
                    )}

                    {/* Telemetry Table */}
                    <div className="divide-y divide-[#162536] text-xs font-mono tabular-nums">
                      <Row label="Burst DPS" value={formatCompactNumber(bd.burstDpsEffective)} />
                      <Row label="Single Shot" value={formatCompactNumber(bd.singleShotEffective)} />
                      <Row label="Status DoT DPS" value={formatCompactNumber(bd.statusDotDpsEffective)} />
                      <Row label="Crit / Mult" value={`${(bd.critChance * 100).toFixed(1)}% / ${bd.critMultiplier.toFixed(2)}×`} />
                      <Row label="Status / Pellet" value={`${(bd.statusChancePerPellet * 100).toFixed(1)}%`} />
                      <Row label="Est. TTK" value={bd.estimatedTtkSeconds < 0.05 ? '<0.05s' : `${bd.estimatedTtkSeconds.toFixed(2)}s`} />
                      <Row label="Capacity / Forma" value={`${build.totalCapacityUsed}/${build.capacityLimit} · ${build.formaRequired}F`} />
                    </div>

                    {/* Explanation & Negative Stat Impact */}
                    <div className="space-y-1.5 text-[11px] leading-relaxed text-[#a8bdd1] pt-1 border-t border-[#1b2c40]">
                      <p>{explanation}</p>
                      <p className="text-[#c5d6e6]">
                        <span className="text-[#fca5a5] font-medium">Negative:</span> {negativeImpactNote}
                      </p>
                    </div>

                    {/* Mod Differences vs Winner */}
                    {!isWinner && (modDiffVsWinner.added.length > 0 || modDiffVsWinner.removed.length > 0) && (
                      <div className="text-[11px] bg-[#09111b] border border-[#1a2c40] rounded-sm p-2 space-y-1">
                        <div className="font-medium text-[#cbd5e1]">Mod Changes vs #1</div>
                        {modDiffVsWinner.added.length > 0 && (
                          <div className="text-[#7dd3fc]">+ {modDiffVsWinner.added.join(', ')}</div>
                        )}
                        {modDiffVsWinner.removed.length > 0 && (
                          <div className="text-[#94a3b8]">− {modDiffVsWinner.removed.join(', ')}</div>
                        )}
                      </div>
                    )}

                    {/* Expandable Full 8-Mod Loadout */}
                    <button
                      type="button"
                      onClick={() => setExpandedBuildIds((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))}
                      className="w-full flex items-center justify-between text-xs text-[#8ea4bc] hover:text-[#e6eef7] pt-1 cursor-pointer"
                    >
                      <span>{expanded ? 'Hide Optimized 8-Mod Build' : 'Show Optimized 8-Mod Build'}</span>
                      {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {expanded && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]" data-testid={`cmp-loadout-${entry.id}`}>
                        {build.slots.map((s) => {
                          if (s.isRiven) {
                            return (
                              <div
                                key={s.slotIndex}
                                className="px-2 py-1.5 rounded-[2px] border bg-[#15111c] border-[#453557] text-[#d9cde6] flex items-center gap-2 min-w-0"
                              >
                                <div className="w-8 h-8 rounded-[2px] bg-[#1e1828] border border-[#5c4870] flex items-center justify-center shrink-0">
                                  <Lock className="w-3.5 h-3.5 text-[#bea3d8]" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate font-medium">Riven (Slot {s.slotIndex + 1})</div>
                                  <div className="text-[10px] font-mono text-[#a998ba] truncate">
                                    Locked · D{s.effectiveDrain}
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          if (!s.mod) return null;
                          const modRank = s.rank ?? s.mod.maxRank;
                          return (
                            <ModTooltipTrigger
                              key={s.slotIndex}
                              mod={s.mod}
                              rank={modRank}
                              effectiveDrain={s.effectiveDrain}
                              assignedPolarity={s.assignedPolarity}
                            >
                              <div
                                tabIndex={0}
                                aria-label={`${s.mod.name} Rank ${modRank}`}
                                className="px-1.5 py-1 rounded-[2px] border bg-[#0b0f15] border-[#222b37] hover:border-[#4b697a] text-[#cbd4de] flex items-center gap-2 min-w-0 focus-visible:outline-2 focus-visible:outline-[#76afc2]"
                              >
                                <ModArtwork mod={s.mod} variant="thumb" className="w-8 h-8 shrink-0" />
                                <div className="min-w-0">
                                  <div className="truncate text-[#e2e8ee]">{s.mod.name}</div>
                                  <div className="text-[10px] font-mono tabular-nums text-[#728294]">
                                    R{modRank} · D{s.effectiveDrain}
                                  </div>
                                </div>
                              </div>
                            </ModTooltipTrigger>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onLoadWinner(entry.riven)}
                    className={`wf-btn w-full h-8 ${isWinner ? 'wf-btn-primary' : 'wf-btn-secondary'}`}
                  >
                    Load Into Optimizer
                  </button>
                </article>
              );
            })}
          </div>

          <p className="text-[11px] text-[#7892ad]">
            Note: Values represent deterministic <strong className="text-[#9cb3cc]">theoretical modeled damage</strong> (pre-boss-attenuation) assuming uniform stacks and status uptime. Live in-game performance varies with enemy positioning, weakpoint consistency, and arcane ramp-up.
          </p>
        </section>
      )}

      {/* OCR Review / Edit Modal */}
      {editingEntry && (
        <RivenEditReviewModal
          entry={editingEntry}
          targetWeapon={weapon}
          weapons={weapons}
          onCancel={() => setEditingEntryId(null)}
          onSave={(updated) => {
            onUpdateEntry(updated.id, updated);
            setEditingEntryId(null);
            showBanner('success', `Confirmed "${updated.label}" and updated side-by-side ranking.`);
          }}
        />
      )}

      {/* Image Crop Modal */}
      {croppingEntry && (croppingEntry.screenshotDataUrl || croppingEntry.thumbnailDataUrl) && (
        <ImageCropModal
          imageDataUrl={(croppingEntry.screenshotDataUrl ?? croppingEntry.thumbnailDataUrl)!}
          title={croppingEntry.label}
          onCancel={() => setCroppingEntryId(null)}
          onApply={(res, retryOcr) => {
            const targetId = croppingEntry.id;
            onUpdateEntry(targetId, (prev) => ({
              ...prev,
              screenshotDataUrl: res.workingDataUrl,
              thumbnailDataUrl: res.thumbnailDataUrl,
              mimeType: res.mimeType,
              updatedAt: Date.now(),
            }));
            setCroppingEntryId(null);
            if (retryOcr) {
              runOcrForEntry(targetId, res.workingDataUrl, res.mimeType);
            } else {
              showBanner('success', `Saved cropped image for "${croppingEntry.label}".`);
            }
          }}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-1.5 flex items-center justify-between gap-2">
      <span className="font-sans text-[#8ea4bc]">{label}</span>
      <span className="text-[#e6eef7]">{value}</span>
    </div>
  );
}
