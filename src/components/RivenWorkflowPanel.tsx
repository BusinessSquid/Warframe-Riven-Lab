import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ClipboardPaste,
  Crop,
  Edit3,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PRESET_RIVENS } from '../data/presetRivens';
import {
  formatRivenStat,
  getApplicableNegativeStats,
  getApplicablePositiveStats,
  RIVEN_STAT_META,
} from '../data/rivenPools';
import { rankWeaponCandidates, type RankedWeaponCandidate } from '../engine/comparisonEngine';
import { analyzeRiven } from '../engine/rivenEngine';
import type { Polarity, Riven, RivenStatEntry, RivenStatKey, Weapon } from '../types/warframe';
import {
  prepareScreenshotAssets,
  readFileAsDataUrl,
  readImageFilesFromClipboardApi,
  validateImageFile,
} from '../utils/imageUtils';
import { recognizeRivenScreenshot, type OcrProgressUpdate } from '../utils/rivenOcr';
import { toRivenStatEntries, type RivenOcrFieldWarnings } from '../utils/rivenOcrParser';
import type { LastSessionSnapshot } from '../utils/storage';
import { DispositionPips, PolarityIcon } from './ArsenalIcons';
import { ImageCropModal } from './ImageCropModal';
import { WeaponArtwork } from './WeaponArtwork';
import { WeaponPickerModal } from './WeaponPickerModal';

const POLARITIES: Polarity[] = ['Madurai', 'Vazarin', 'Naramon', 'Zenurik', 'Unairu'];

export type RivenLabStep = 'input' | 'verify' | 'optimize';

function makeBlankManualRiven(weapon: Weapon | null): Riven {
  const isMelee = weapon ? weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee' : false;
  return {
    id: `manual-${weapon?.id ?? 'unassigned'}-${Date.now()}`,
    weaponId: weapon?.id ?? '',
    weaponName: weapon?.name ?? '',
    rivenName: '',
    polarity: 'Madurai',
    rank: 8,
    maxRank: 8,
    drain: 18,
    masteryRank: 12,
    rerolls: 0,
    positives: [
      { stat: 'critDamage', value: 0 },
      { stat: isMelee ? 'attackSpeed' : 'multishot', value: 0 },
    ],
    negative: null,
    confirmed: false,
    source: 'manual',
    statsAreBaseRank: false,
    rankDetected: true,
    createdAt: Date.now(),
  };
}

function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '');
}

export function RivenWorkflowStepper({
  activeStep,
  hasActiveRiven,
  hasDraft,
  onSelectStep,
}: {
  activeStep: RivenLabStep;
  hasActiveRiven: boolean;
  hasDraft: boolean;
  onSelectStep: (step: RivenLabStep) => void;
}) {
  const steps: Array<{ id: RivenLabStep; num: number; label: string; hint: string }> = [
    { id: 'input', num: 1, label: 'Your Riven', hint: 'Paste, upload, or enter manually' },
    { id: 'verify', num: 2, label: 'Verify Stats', hint: 'Review & correct attributes' },
    { id: 'optimize', num: 3, label: 'Optimize Build', hint: hasActiveRiven ? 'Uses your confirmed Riven' : 'No-Riven baseline or confirmed roll' },
  ];

  return (
    <div
      role="tablist"
      aria-label="Riven Lab workflow steps"
      className="grid grid-cols-3 border border-[#222831] bg-[#0e1116] rounded-[2px] overflow-hidden"
    >
      {steps.map((s, idx) => {
        const active = activeStep === s.id;
        const completed =
          (s.id === 'input' && (hasDraft || hasActiveRiven)) ||
          (s.id === 'verify' && hasActiveRiven);
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectStep(s.id)}
            className={`px-2.5 sm:px-4 py-2.5 text-left transition-colors cursor-pointer flex items-center gap-2 sm:gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-[#6ea8ba] focus-visible:outline-offset-[-2px] ${
              idx > 0 ? 'border-l border-[#222831]' : ''
            } ${
              active
                ? 'bg-[#151a22] text-[#f2f6f8] shadow-[inset_0_-2px_0_#6ea8ba]'
                : 'text-[#8c9aab] hover:bg-[#12161d] hover:text-[#e2e8ee]'
            }`}
          >
            <span
              className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 rounded-[2px] font-mono text-[11px] font-semibold inline-flex items-center justify-center border ${
                active
                  ? 'border-[#6ea8ba] bg-[#1a2930] text-[#b8dce8]'
                  : completed
                  ? 'border-[#386049] bg-[#112119] text-[#7ad49e]'
                  : 'border-[#2c3440] bg-[#111419] text-[#7f8c9a]'
              }`}
            >
              {completed && !active ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : s.num}
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] sm:text-xs font-medium truncate">
                {s.label}
              </span>
              <span className="hidden md:block text-[10px] text-[#717e8e] truncate">
                {s.hint}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function RivenWorkflowPanel({
  step,
  weapon,
  weapons,
  currentRiven,
  lastSession,
  onStepChange,
  onWeaponChange,
  onConfirmRiven,
  onOptimizeWithoutRiven,
  onLoadExampleRiven,
  onResumeLastSession,
  onSaveFavoriteRiven,
  onAddToComparison,
}: {
  step: 'input' | 'verify';
  weapon: Weapon | null;
  weapons: Weapon[];
  currentRiven: Riven | null;
  lastSession?: LastSessionSnapshot | null;
  onStepChange: (next: RivenLabStep) => void;
  onWeaponChange: (weaponId: string) => void;
  onConfirmRiven: (riven: Riven, jumpToOptimizer?: boolean) => void;
  onOptimizeWithoutRiven: () => void;
  onLoadExampleRiven: (riven: Riven) => void;
  onResumeLastSession?: () => void;
  onSaveFavoriteRiven: (riven: Riven) => void;
  onAddToComparison: (riven: Riven) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draft, setDraft] = useState<Riven | null>(() => {
    if (currentRiven && weapon && currentRiven.weaponId === weapon.id && currentRiven.source !== 'preset') {
      return { ...currentRiven };
    }
    return null;
  });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<OcrProgressUpdate | null>(null);
  const [ocrRawText, setOcrRawText] = useState<string | null>(null);
  const [ocrWinningVariant, setOcrWinningVariant] = useState<string | null>(null);
  const [ocrWarnings, setOcrWarnings] = useState<string[]>([]);
  const [fieldWarnings, setFieldWarnings] = useState<RivenOcrFieldWarnings>({});
  const [ocrCandidates, setOcrCandidates] = useState<RankedWeaponCandidate[]>([]);
  const [ocrUnmatchedWeapon, setOcrUnmatchedWeapon] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);
  const [clipboardFeedback, setClipboardFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [autoRunOcr, setAutoRunOcr] = useState(true);
  const [multiPass, setMultiPass] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pasteAreaRef = useRef<HTMLDivElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const shortcutLabel = isMacPlatform() ? 'Cmd+V' : 'Ctrl+V';
  const presetForWeapon = weapon ? PRESET_RIVENS[weapon.id] ?? null : null;

  // Keep draft synced when a real confirmed Riven for the selected weapon is loaded from Saved Builds / Edit button
  useEffect(() => {
    if (currentRiven && weapon && currentRiven.weaponId === weapon.id && currentRiven.source !== 'preset') {
      setDraft((prev) => {
        if (prev && prev.id === currentRiven.id && !prev.confirmed) return prev;
        return { ...currentRiven };
      });
    } else if (draft && weapon && draft.weaponId && draft.weaponId !== weapon.id && draft.source === 'manual' && draft.confirmed) {
      setDraft(null);
    }
  }, [currentRiven, weapon?.id]);

  // Cleanup any temporary object URLs on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const clearScreenshot = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreviewUrl(null);
    setOcrRawText(null);
    setOcrWinningVariant(null);
    setOcrWarnings([]);
    setFieldWarnings({});
    setOcrCandidates([]);
    setOcrUnmatchedWeapon(false);
    setOcrError(null);
    setOcrNotice(null);
    setClipboardFeedback(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const runOcr = useCallback(
    async (dataUrl: string) => {
      setOcrError(null);
      setOcrNotice(null);
      setOcrRawText(null);
      setOcrWinningVariant(null);
      setOcrWarnings([]);
      setFieldWarnings({});
      setOcrCandidates([]);
      setOcrUnmatchedWeapon(false);
      setIsScanning(true);
      setOcrProgress({ stage: 'preprocessing', progress: 5, message: 'Starting local OCR scan...' });

      try {
        // Never pass a silent default weapon to OCR — identify strictly from the Riven card
        const parsed = await recognizeRivenScreenshot(dataUrl, weapons, weapon, {
          multiPass,
          onProgress: (u) => setOcrProgress(u),
        });
        setOcrRawText(parsed.rawText);
        setOcrWinningVariant(parsed.winningVariant ?? null);
        setOcrWarnings(parsed.warnings);
        setFieldWarnings(parsed.fieldWarnings);
        setOcrCandidates(parsed.weaponCandidates ?? []);

        const matched = parsed.weaponMatched
          ? weapons.find((w) => w.name.toLowerCase() === parsed.weaponName.toLowerCase())
          : undefined;
        const targetWeapon = matched ?? weapon ?? null;
        setOcrUnmatchedWeapon(!matched);

        if (matched && (!weapon || matched.id !== weapon.id)) {
          onWeaponChange(matched.id);
        }

        const mappedPos = toRivenStatEntries(parsed.positives);
        const mappedNeg: RivenStatEntry | null = parsed.negative
          ? { stat: parsed.negative.stat, value: parsed.negative.value }
          : null;
        const validPol: Polarity = POLARITIES.includes(parsed.polarity) ? parsed.polarity : 'Madurai';
        const isMelee = targetWeapon
          ? targetWeapon.modClass === 'Melee' || targetWeapon.modClass === 'HeavyMelee'
          : false;

        // Never invent fake stats when OCR finds 0 stats — open clean empty editable rows instead
        const nextPositives: RivenStatEntry[] =
          mappedPos.length > 0
            ? mappedPos
            : [
                { stat: 'critDamage', value: 0 },
                {
                  stat: isMelee ? 'attackSpeed' : 'multishot',
                  value: 0,
                },
              ];

        const nextDraft: Riven = {
          id: `ocr-${Date.now()}`,
          weaponId: matched?.id ?? (weapon?.id ?? ''),
          weaponName: matched?.name ?? (parsed.weaponName || weapon?.name || ''),
          rivenName: parsed.rivenName || '',
          polarity: validPol,
          rank: parsed.rankDetected && typeof parsed.rank === 'number' ? Math.max(0, Math.min(8, parsed.rank)) : 8,
          maxRank: typeof parsed.maxRank === 'number' ? parsed.maxRank : 8,
          drain: typeof parsed.drain === 'number' && parsed.drain > 0 ? parsed.drain : 18,
          masteryRank: typeof parsed.masteryRank === 'number' ? parsed.masteryRank : 12,
          rerolls: typeof parsed.rerolls === 'number' ? parsed.rerolls : 0,
          positives: nextPositives,
          negative: mappedNeg,
          confirmed: false,
          source: 'ocr',
          ocrConfidence: parsed.confidence,
          statsAreBaseRank: false,
          rankDetected: parsed.rankDetected,
          notes: parsed.warnings.join(' '),
          createdAt: Date.now(),
        };

        setDraft(nextDraft);
        setValidationError(null);

        if (mappedPos.length === 0) {
          setOcrError(
            parsed.warnings[0] ||
              'No Riven stats could be recognized clearly. Crop tighter to the Riven card or enter stats manually in Step 2.'
          );
        } else if (!matched) {
          setOcrNotice(
            `Extracted ${mappedPos.length} positive${mappedPos.length === 1 ? '' : 's'}${
              mappedNeg ? ' + 1 negative' : ''
            }, but could not confirm the weapon from the screenshot. Select the weapon below before optimizing.`
          );
        } else {
          setOcrNotice(
            `Identified ${matched.name} and extracted ${mappedPos.length} positive${mappedPos.length === 1 ? '' : 's'}${
              mappedNeg ? ' + 1 negative' : ''
            } (est. ${Math.round(parsed.confidence * 100)}% read score — review every field before confirming).`
          );
        }

        // Advance to Step 2 so the player immediately reviews/edits detected stats
        onStepChange('verify');
      } catch (err) {
        setOcrError(
          err instanceof Error
            ? err.message
            : 'Local OCR failed. Enter your Riven stats manually in Step 2.'
        );
        if (!draft) {
          setDraft(makeBlankManualRiven(weapon));
        }
      } finally {
        setIsScanning(false);
        setOcrProgress(null);
      }
    },
    [autoRunOcr, draft, multiPass, onStepChange, onWeaponChange, weapon, weapons]
  );

  const ingestImageFile = useCallback(
    async (file: File, sourceLabel: string) => {
      const err = validateImageFile(file);
      if (err) {
        setClipboardFeedback({ kind: 'error', text: err });
        setOcrError(err);
        return;
      }

      setOcrError(null);
      setOcrNotice(null);
      setValidationError(null);
      setClipboardFeedback({
        kind: 'success',
        text: `Screenshot received (${sourceLabel}, ${(file.size / 1024).toFixed(0)} KB).`,
      });

      try {
        const rawUrl = await readFileAsDataUrl(file);
        const prepared = await prepareScreenshotAssets(rawUrl, file.type);
        setPreviewUrl(prepared.workingDataUrl);
        setOcrRawText(null);
        setOcrWarnings([]);
        setFieldWarnings({});

        if (autoRunOcr) {
          await runOcr(prepared.workingDataUrl);
        } else {
          setOcrNotice('Screenshot ready. Optionally crop the Riven card, then click "Run Local OCR".');
        }
      } catch (readErr) {
        setOcrError(readErr instanceof Error ? readErr.message : 'Could not load image file.');
      }
    },
    [autoRunOcr, runOcr]
  );

  // Explicit "Paste Screenshot" button using browser Clipboard API with safe fallback guidance
  const handlePasteButtonClick = async () => {
    setClipboardFeedback(null);
    const { files, error } = await readImageFilesFromClipboardApi();
    if (files.length > 0) {
      await ingestImageFile(files[0], 'clipboard button');
      return;
    }
    setClipboardFeedback({
      kind: 'error',
      text: error || `Click inside the paste area and press ${shortcutLabel} to paste your screenshot.`,
    });
    pasteAreaRef.current?.focus();
  };

  // Native clipboard paste event listener active during Step 1 & Step 2.
  // Never intercepts normal text pastes in inputs/textareas/selects.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const items = e.clipboardData?.items;
      if (!items) return;

      let imageFile: File | null = null;
      let hasPlainText = false;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          imageFile = items[i].getAsFile();
          break;
        }
        if (items[i].type === 'text/plain') {
          hasPlainText = true;
        }
      }

      if (imageFile) {
        // Always accept genuine clipboard images (even if focus wasn't inside the dropzone)
        e.preventDefault();
        ingestImageFile(imageFile, shortcutLabel);
        return;
      }

      // Do not disturb normal text paste anywhere in inputs or textareas
      if (isTextField) return;

      // Only show helpful feedback when user specifically focused the paste area and pasted non-image text
      if (hasPlainText && target && pasteAreaRef.current?.contains(target)) {
        setClipboardFeedback({
          kind: 'info',
          text: 'Your clipboard contains text, not an image. Take a screenshot (Snipping Tool / Print Screen / Cmd+Shift+4) and paste again, or click "Enter Riven Manually".',
        });
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [ingestImageFile, shortcutLabel]);

  const startManualEntry = () => {
    const blank = makeBlankManualRiven(weapon);
    setDraft(blank);
    setOcrError(null);
    setOcrNotice(null);
    setOcrWarnings([]);
    setFieldWarnings({});
    setOcrCandidates([]);
    setOcrUnmatchedWeapon(false);
    setValidationError(null);
    onStepChange('verify');
  };

  const workingDraft = draft ?? makeBlankManualRiven(weapon);
  const draftWeapon =
    (workingDraft.weaponId ? weapons.find((w) => w.id === workingDraft.weaponId) : undefined) ?? weapon ?? null;
  const effectiveModClass = draftWeapon?.modClass ?? 'Rifle';
  const posPool = getApplicablePositiveStats(effectiveModClass);
  const negPool = getApplicableNegativeStats(effectiveModClass);
  const analysis =
    draftWeapon && workingDraft.positives.some((p) => p.value !== 0)
      ? analyzeRiven(workingDraft, draftWeapon)
      : null;

  const manualTitleSuggestions =
    !draftWeapon && (workingDraft.rivenName ?? '').trim().length >= 3
      ? rankWeaponCandidates(workingDraft.rivenName ?? '', weapons).slice(0, 4)
      : [];

  const updatePositive = (idx: number, patch: Partial<RivenStatEntry>) => {
    setDraft((prev) => {
      const base = prev ?? makeBlankManualRiven(weapon);
      const next = [...base.positives];
      next[idx] = { ...next[idx], ...patch };
      return { ...base, positives: next, confirmed: false };
    });
    setValidationError(null);
  };

  const addPositive = () => {
    setDraft((prev) => {
      const base = prev ?? makeBlankManualRiven(weapon);
      if (base.positives.length >= 3) return base;
      const unused = posPool.find((k) => !base.positives.some((p) => p.stat === k)) ?? 'damage';
      return {
        ...base,
        confirmed: false,
        positives: [...base.positives, { stat: unused, value: 0 }],
      };
    });
  };

  const removePositive = (idx: number) => {
    setDraft((prev) => {
      const base = prev ?? makeBlankManualRiven(weapon);
      if (base.positives.length <= 2) return base;
      return {
        ...base,
        confirmed: false,
        positives: base.positives.filter((_, i) => i !== idx),
      };
    });
  };

  const selectCandidateWeapon = (nextW: Weapon) => {
    onWeaponChange(nextW.id);
    setOcrUnmatchedWeapon(false);
    setDraft((prev) => ({
      ...(prev ?? makeBlankManualRiven(nextW)),
      weaponId: nextW.id,
      weaponName: nextW.name,
      confirmed: false,
    }));
    setFieldWarnings((prev) => ({ ...prev, weapon: undefined }));
    setValidationError(null);
  };

  const handleConfirm = () => {
    if (!draftWeapon) {
      setValidationError('Select the matching weapon before confirming your Riven.');
      return;
    }
    const validPos = workingDraft.positives.filter((p) => Number.isFinite(p.value) && p.value !== 0);
    if (validPos.length < 2) {
      setValidationError('Enter at least 2 non-zero positive stats before optimizing.');
      return;
    }
    const normalizedNeg =
      workingDraft.negative && Number.isFinite(workingDraft.negative.value) && workingDraft.negative.value !== 0
        ? {
            stat: workingDraft.negative.stat,
            value: -Math.abs(workingDraft.negative.value),
          }
        : null;

    const confirmed: Riven = {
      ...workingDraft,
      id: workingDraft.id || `riven-${Date.now()}`,
      weaponId: draftWeapon.id,
      weaponName: draftWeapon.name,
      rivenName: workingDraft.rivenName?.trim() || `${draftWeapon.name} Riven`,
      positives: validPos.map((p) => ({
        stat: p.stat,
        value: p.stat === 'recoil' ? p.value : Math.abs(p.value),
      })),
      negative: normalizedNeg,
      confirmed: true,
      statsAreBaseRank: false,
      rankDetected: true,
    };

    setDraft(confirmed);
    setValidationError(null);
    onConfirmRiven(confirmed, true);
  };

  const showTargetWeaponBar = Boolean(weapon) && step === 'verify';

  return (
    <div className="space-y-4">
      {/* Show Target Weapon bar ONLY once a weapon has been identified/selected (never on empty Step 1 start) */}
      {(showTargetWeaponBar || (step === 'input' && weapon)) && weapon && (
        <section className="arsenal-panel rounded-[2px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <WeaponArtwork weapon={weapon} size="md" className="w-24 sm:w-32 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-[#8c9aab]">Target Weapon</div>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                aria-label={`Select weapon, currently ${weapon.name}`}
                className="font-display text-2xl font-bold tracking-wide text-[#eaeff4] hover:text-white inline-flex items-center gap-1.5 cursor-pointer leading-tight max-w-full"
              >
                <span className="truncate">{weapon.name}</span>
                <Search className="w-4 h-4 shrink-0 text-[#6ea8ba]" aria-hidden="true" />
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8c9aab]">
                <span>{weapon.category}</span>
                <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                <span>{weapon.modClass}</span>
                <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                <DispositionPips pips={weapon.dispositionPips} value={weapon.disposition} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="wf-btn wf-btn-secondary h-9 px-3.5"
            >
              <Search className="w-3.5 h-3.5 text-[#6ea8ba]" aria-hidden="true" />
              Change Weapon ({weapons.length})
            </button>
          </div>
        </section>
      )}

      {/* STEP 1: YOUR RIVEN (Riven-first empty state when no weapon selected) */}
      {step === 'input' && (
        <section className="arsenal-panel rounded-[2px] p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#f1f6fb] tracking-wide">
              Let's build around your Riven.
            </h1>
            <p className="text-sm text-[#939eac] max-w-2xl leading-relaxed">
              Upload or paste a screenshot of your Riven, or enter its stats manually. We'll identify the weapon, verify your stats, and find the best supported build.
            </p>
          </div>

          {/* Primary Action Buttons (3 clear actions) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePasteButtonClick}
              disabled={isScanning}
              className="wf-btn wf-btn-primary h-10 px-4"
            >
              <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
              Paste Riven Screenshot
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
              className="wf-btn wf-btn-secondary h-10 px-4"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              Upload Screenshot
            </button>
            <button
              type="button"
              onClick={startManualEntry}
              disabled={isScanning}
              className="wf-btn wf-btn-secondary h-10 px-4"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              Enter Riven Manually
            </button>
          </div>

          {/* Visible Keyboard-Accessible Paste / Drop Zone */}
          <div
            ref={pasteAreaRef}
            tabIndex={0}
            role="region"
            aria-label="Riven screenshot paste and drop area"
            data-testid="riven-paste-zone"
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) ingestImageFile(file, 'drag & drop');
            }}
            className={`border border-dashed rounded-[2px] p-5 sm:p-6 transition-colors focus-visible:outline-2 focus-visible:outline-[#6ea8ba] ${
              dragActive
                ? 'border-[#6ea8ba] bg-[#141d24]'
                : 'border-[#2f3846] bg-[#0d1015] hover:border-[#495b6e]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) ingestImageFile(file, 'file upload');
              }}
              className="sr-only"
              aria-label="Upload Riven screenshot file"
            />

            {previewUrl ? (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row items-center md:items-start gap-5">
                  <div className="shrink-0 bg-[#080a0e] border border-[#242c38] rounded-[2px] p-2">
                    <img
                      src={previewUrl}
                      alt="Imported Riven screenshot preview"
                      className="max-h-72 max-w-full md:max-w-[300px] object-contain mx-auto"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-3 text-left">
                    <div>
                      <div className="text-sm font-medium text-[#e5e9ee]">Screenshot Ready</div>
                      <p className="text-xs text-[#8c9aab] mt-0.5">
                        For best OCR accuracy on full-screen captures, crop tightly around the purple Riven card before scanning.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => runOcr(previewUrl)}
                        className="wf-btn wf-btn-primary h-9 px-4"
                      >
                        {isScanning ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {isScanning ? 'Scanning…' : 'Run Local OCR'}
                      </button>
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => setCropOpen(true)}
                        className="wf-btn wf-btn-secondary h-9 px-3.5"
                      >
                        <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                        Crop Card
                      </button>
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => fileInputRef.current?.click()}
                        className="wf-btn wf-btn-secondary h-9 px-3"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={clearScreenshot}
                        className="wf-btn wf-btn-ghost h-9 px-3"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                    {draft && (
                      <button
                        type="button"
                        onClick={() => onStepChange('verify')}
                        className="text-xs text-[#8ab8c9] hover:text-[#b8dce8] cursor-pointer underline underline-offset-2"
                      >
                        Continue to Step 2: Verify Stats →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-5 text-center space-y-2.5">
                <ClipboardPaste className="w-8 h-8 mx-auto text-[#6ea8ba]" aria-hidden="true" />
                <div className="font-display text-lg font-semibold text-[#e5e9ee]">
                  Drop a screenshot here, or press {shortcutLabel}
                </div>
                <p className="text-xs text-[#8c9aab] max-w-md mx-auto">
                  Supports PNG, JPEG, and WebP (max 8 MB). Paste straight from Snipping Tool, Print Screen, ShareX, or macOS screenshot clipboard.
                </p>
              </div>
            )}

            {clipboardFeedback && (
              <div
                className={`mt-4 px-3 py-2 rounded-[2px] text-xs flex items-start gap-2 border ${
                  clipboardFeedback.kind === 'success'
                    ? 'bg-[#10241b] border-[#255c3e] text-[#bbf7d0]'
                    : clipboardFeedback.kind === 'error'
                    ? 'bg-[#281316] border-[#7f2a2a] text-[#fecaca]'
                    : 'bg-[#131a24] border-[#314154] text-[#cbd5e1]'
                }`}
              >
                {clipboardFeedback.kind === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4ade80]" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f59e0b]" aria-hidden="true" />
                )}
                <span>{clipboardFeedback.text}</span>
              </div>
            )}

            {isScanning && (
              <div className="mt-4 py-2.5 px-3 bg-[#11161f] border border-[#324354] text-xs text-[#cbd4de] rounded-[2px] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span>{ocrProgress?.message ?? 'Running local Tesseract.js OCR...'}</span>
                  <span className="font-mono tabular-nums text-[#8ab8c9]">{ocrProgress?.progress ?? 10}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#090c11] rounded-[1px] overflow-hidden">
                  <div
                    className="h-full bg-[#6ea8ba] transition-all duration-200"
                    style={{ width: `${Math.max(5, ocrProgress?.progress ?? 10)}%` }}
                  />
                </div>
              </div>
            )}

            {ocrError && (
              <div className="mt-4 py-2.5 px-3 bg-[#281316] border border-[#7f2a2a] text-xs text-[#fecaca] rounded-[2px] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" aria-hidden="true" />
                <div className="space-y-1">
                  <p>{ocrError}</p>
                  <button
                    type="button"
                    onClick={startManualEntry}
                    className="underline text-[#fca5a5] hover:text-white cursor-pointer"
                  >
                    Enter Riven stats manually instead →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Advanced OCR Settings */}
          <details className="border border-[#222831] bg-[#0e1116] rounded-[2px] px-3.5 py-2.5 text-xs">
            <summary className="cursor-pointer text-[#9aa6b4] hover:text-[#e5e9ee] font-medium">
              Advanced OCR Settings
            </summary>
            <div className="mt-3 pt-3 border-t border-[#1e242e] flex flex-wrap gap-5 text-[#b6c1cc]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRunOcr}
                  onChange={(e) => setAutoRunOcr(e.target.checked)}
                  className="accent-[#6ea8ba]"
                />
                Automatically run OCR on paste/upload
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={multiPass}
                  onChange={(e) => setMultiPass(e.target.checked)}
                  className="accent-[#6ea8ba]"
                />
                Multi-pass preprocessing & region refinement (better accuracy on noisy/bright screenshots)
              </label>
            </div>
            {ocrWinningVariant && (
              <div className="mt-2 text-[11px] text-[#7c8a99]">
                Last winning OCR pass: <span className="text-[#c7d1db]">{ocrWinningVariant}</span>
              </div>
            )}
          </details>

          {/* Clearly separated discreet alternatives & returning-user Resume action */}
          <div className="pt-3 border-t border-[#1f252e] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {lastSession && onResumeLastSession && (
                <button
                  type="button"
                  onClick={onResumeLastSession}
                  className="wf-btn wf-btn-secondary h-8 px-3 text-[#b8dce8]"
                >
                  <History className="w-3.5 h-3.5 text-[#6ea8ba]" aria-hidden="true" />
                  Resume previous session ({lastSession.weaponName})
                </button>
              )}
              {weapon && (
                <button
                  type="button"
                  onClick={onOptimizeWithoutRiven}
                  className="wf-btn wf-btn-ghost h-8 px-3"
                >
                  Optimize {weapon.name} without Riven
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {presetForWeapon ? (
                <button
                  type="button"
                  onClick={() => onLoadExampleRiven(presetForWeapon)}
                  className="wf-btn wf-btn-ghost h-8 px-3 text-[#9aa6b4] hover:text-[#e5e9ee]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#cfb376]" aria-hidden="true" />
                  {currentRiven && currentRiven.source !== 'preset'
                    ? 'Preview example roll (replaces active Riven)'
                    : 'Try example Riven (not your roll)'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const demo = PRESET_RIVENS['laetum'] ?? Object.values(PRESET_RIVENS)[0];
                    if (demo) onLoadExampleRiven({ ...demo, source: 'preset' });
                  }}
                  className="wf-btn wf-btn-ghost h-8 px-3 text-[#9aa6b4] hover:text-[#e5e9ee]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#cfb376]" aria-hidden="true" />
                  {currentRiven && currentRiven.source !== 'preset'
                    ? 'Preview example roll (replaces active Riven)'
                    : 'Try example Riven (not your roll)'}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* STEP 2: VERIFY STATS */}
      {step === 'verify' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left column: Screenshot reference + Crop/Rescan + Roll Evaluation */}
          <div className="xl:col-span-4 space-y-4">
            <div className="arsenal-panel rounded-[2px] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#e5e9ee]">
                  Screenshot Reference
                </h2>
                <button
                  type="button"
                  onClick={() => onStepChange('input')}
                  className="text-xs text-[#8ab8c9] hover:text-[#b8dce8] cursor-pointer"
                >
                  {previewUrl ? 'Replace' : 'Add Screenshot'}
                </button>
              </div>

              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="Riven card screenshot for verification"
                    className="max-h-72 w-full object-contain bg-[#080a0e] border border-[#222831] rounded-[2px]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => setCropOpen(true)}
                      className="wf-btn wf-btn-secondary h-8 px-3"
                    >
                      <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                      Crop & Re-scan
                    </button>
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => runOcr(previewUrl)}
                      className="wf-btn wf-btn-secondary h-8 px-3"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} aria-hidden="true" />
                      Re-run OCR
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-5 px-3 text-center border border-dashed border-[#2b3340] rounded-[2px] text-xs text-[#8c9aab] space-y-2">
                  <p>No screenshot attached — manual entry mode.</p>
                  <button
                    type="button"
                    onClick={handlePasteButtonClick}
                    className="wf-btn wf-btn-secondary h-8 px-3"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                    Paste Screenshot
                  </button>
                </div>
              )}

              {ocrNotice && (
                <div className="p-2.5 bg-[#10241b] border border-[#255c3e] text-[11px] text-[#bbf7d0] rounded-[2px]">
                  {ocrNotice}
                </div>
              )}
              {ocrError && (
                <div className="p-2.5 bg-[#281316] border border-[#7f2a2a] text-[11px] text-[#fecaca] rounded-[2px]">
                  {ocrError}
                </div>
              )}
              {ocrRawText && (
                <details className="bg-[#0a0d12] border border-[#222831] rounded-[2px] p-2.5 text-[11px]">
                  <summary className="cursor-pointer text-[#8c9aab] hover:text-[#e5e9ee]">
                    Inspect raw OCR text{ocrWinningVariant ? ` (${ocrWinningVariant})` : ''}
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap font-mono text-[10px] text-[#b6c1cc] max-h-40 overflow-y-auto">
                    {ocrRawText}
                  </pre>
                </details>
              )}
            </div>

            {analysis && (
              <div className="arsenal-panel rounded-[2px] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#e5e9ee]">
                    Roll Range Check
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[#cfb376]">
                    Grade {analysis.overallGrade} · {analysis.avgRollPercent}%
                  </span>
                </div>
                <div className="space-y-2">
                  {analysis.statEvaluations.map((ev, i) => (
                    <div key={i} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className={ev.isNegative ? 'text-[#fca5a5]' : 'text-[#e5e9ee]'}>
                          {formatRivenStat(ev.entry)}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-[#8c9aab] shrink-0">
                          {ev.min} to {ev.max}
                        </span>
                      </div>
                      <div className="h-1 w-full bg-[#090c11] rounded-[1px] overflow-hidden">
                        <div
                          className={`h-full ${ev.isNegative ? 'bg-[#a65660]' : 'bg-[#7e5b9e]'}`}
                          style={{ width: `${Math.max(4, ev.rollPercentile)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right column: Editable Confirmation Form */}
          <div className="xl:col-span-8 arsenal-panel rounded-[2px] p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#1f252e]">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f1f6fb]">
                  Verify Your Riven Stats
                </h2>
                <p className="text-xs text-[#8c9aab] mt-0.5">
                  Source: {workingDraft.source === 'ocr' ? 'Local Tesseract.js OCR (please confirm every value)' : 'Manual Entry'} · Values are applied exactly as displayed on your card.
                </p>
              </div>
              {workingDraft.source === 'ocr' && typeof workingDraft.ocrConfidence === 'number' && (
                <span className="text-[11px] font-mono tabular-nums px-2 py-1 border border-[#3a4b5e] bg-[#131821] text-[#cbd5e1] rounded-[2px]">
                  Est. Read {Math.round(workingDraft.ocrConfidence * 100)}%
                </span>
              )}
            </div>

            {ocrWarnings.length > 0 && (
              <div className="p-3 bg-[#241c0d] border border-[#7a581c] rounded-[2px] space-y-1 text-xs text-[#fcd34d]">
                <div className="font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Items to double-check before confirming
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-[#fde68a]">
                  {ocrWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Ranked Weapon Candidates (when OCR finds multiple variants or fuzzy matches) */}
            {(ocrCandidates.length > 1 || ocrUnmatchedWeapon) && (
              <div className="p-3 bg-[#121720] border border-[#304254] rounded-[2px] space-y-2 text-xs">
                <div className="font-medium text-[#e5e9ee]">
                  {ocrUnmatchedWeapon
                    ? 'Weapon not confirmed — pick the matching weapon (your screenshot and Riven title are preserved):'
                    : 'Multiple weapon matches found — confirm the exact variant:'}
                </div>
                {ocrCandidates.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {ocrCandidates.slice(0, 6).map((cand) => {
                      const active = workingDraft.weaponId === cand.weapon.id;
                      return (
                        <button
                          key={cand.weapon.id}
                          type="button"
                          onClick={() => selectCandidateWeapon(cand.weapon)}
                          className={`wf-btn h-8 px-2.5 text-[11px] ${
                            active ? 'wf-btn-primary' : 'wf-btn-secondary'
                          }`}
                        >
                          <span>{cand.weapon.name}</span>
                          <span className="font-mono text-[10px] opacity-80">
                            {cand.weapon.disposition.toFixed(2)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Metadata grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="verify-riven-weapon" className="block text-xs text-[#9aa6b4] mb-1">
                  Weapon
                </label>
                <select
                  id="verify-riven-weapon"
                  value={workingDraft.weaponId}
                  onChange={(e) => {
                    const nextW = weapons.find((x) => x.id === e.target.value);
                    if (!nextW) return;
                    selectCandidateWeapon(nextW);
                  }}
                  className={`wf-input w-full h-9 px-2.5 text-xs ${
                    fieldWarnings.weapon || !workingDraft.weaponId ? 'border-[#a16207]' : ''
                  }`}
                >
                  <option value="">Select weapon ({weapons.length} Riven-compatible)…</option>
                  {weapons.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.disposition.toFixed(2)})
                    </option>
                  ))}
                </select>
                {fieldWarnings.weapon && (
                  <p className="text-[11px] text-[#fcd34d] mt-1">{fieldWarnings.weapon}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="verify-riven-name" className="block text-xs text-[#9aa6b4] mb-1">
                  Riven Name
                </label>
                <input
                  id="verify-riven-name"
                  type="text"
                  value={workingDraft.rivenName ?? ''}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...(prev ?? makeBlankManualRiven(weapon)),
                      rivenName: e.target.value,
                      confirmed: false,
                    }));
                    setFieldWarnings((prev) => ({ ...prev, rivenName: undefined }));
                  }}
                  placeholder={draftWeapon ? `e.g. ${draftWeapon.name} Acritak` : 'e.g. Dual Coda Torxica Acritak'}
                  className="wf-input w-full h-9 px-2.5 text-xs"
                />
                {manualTitleSuggestions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-[#7c8a99]">Match:</span>
                    {manualTitleSuggestions.map((cand) => (
                      <button
                        key={cand.weapon.id}
                        type="button"
                        onClick={() => selectCandidateWeapon(cand.weapon)}
                        className="px-2 py-0.5 rounded-[2px] border border-[#304254] bg-[#121720] text-[#b8dce8] hover:border-[#6ea8ba] cursor-pointer"
                      >
                        {cand.weapon.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="verify-riven-polarity" className="block text-xs text-[#9aa6b4] mb-1">
                  Polarity
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    id="verify-riven-polarity"
                    value={workingDraft.polarity}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...(prev ?? makeBlankManualRiven(weapon)),
                        polarity: e.target.value as Polarity,
                        confirmed: false,
                      }))
                    }
                    className="wf-input w-full h-9 px-2 text-xs"
                  >
                    {POLARITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <PolarityIcon polarity={workingDraft.polarity} className="w-4 h-4 text-[#bea3d8] shrink-0" />
                </div>
              </div>

              <div>
                <label htmlFor="verify-riven-rank" className="block text-xs text-[#9aa6b4] mb-1">
                  Rank (0–8)
                </label>
                <input
                  id="verify-riven-rank"
                  type="number"
                  min={0}
                  max={8}
                  value={workingDraft.rank}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...(prev ?? makeBlankManualRiven(weapon)),
                      rank: Math.max(0, Math.min(8, Number(e.target.value) || 0)),
                      rankDetected: true,
                      confirmed: false,
                    }));
                    setFieldWarnings((prev) => ({ ...prev, rank: undefined }));
                  }}
                  className={`wf-input w-full h-9 px-2.5 font-mono text-xs tabular-nums ${
                    fieldWarnings.rank ? 'border-[#a16207]' : ''
                  }`}
                />
                {fieldWarnings.rank && (
                  <p className="text-[10px] text-[#fcd34d] mt-1">Unconfirmed — verify rank</p>
                )}
              </div>

              <div>
                <label htmlFor="verify-riven-drain" className="block text-xs text-[#9aa6b4] mb-1">
                  Drain
                </label>
                <input
                  id="verify-riven-drain"
                  type="number"
                  min={10}
                  max={18}
                  value={workingDraft.drain}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...(prev ?? makeBlankManualRiven(weapon)),
                      drain: Math.max(10, Math.min(18, Number(e.target.value) || 18)),
                      confirmed: false,
                    }))
                  }
                  className="wf-input w-full h-9 px-2.5 font-mono text-xs tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="verify-riven-rerolls" className="block text-xs text-[#9aa6b4] mb-1">
                  Rerolls
                </label>
                <input
                  id="verify-riven-rerolls"
                  type="number"
                  min={0}
                  value={workingDraft.rerolls}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...(prev ?? makeBlankManualRiven(weapon)),
                      rerolls: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="wf-input w-full h-9 px-2.5 font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            {/* Positive Stats */}
            <div className="space-y-2.5 pt-2 border-t border-[#1f252e]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#d8b4fe]">
                  Positive Attributes (2–3)
                </h3>
                {workingDraft.positives.length < 3 && (
                  <button
                    type="button"
                    onClick={addPositive}
                    className="inline-flex items-center gap-1 text-xs text-[#8ab8c9] hover:text-[#b8dce8] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Positive
                  </button>
                )}
              </div>

              {workingDraft.positives.map((entry, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    aria-label={`Positive stat ${idx + 1} type`}
                    value={entry.stat}
                    onChange={(e) => updatePositive(idx, { stat: e.target.value as RivenStatKey })}
                    className="col-span-7 wf-input h-9 px-2.5 text-xs"
                  >
                    {posPool.map((k) => (
                      <option key={k} value={k}>
                        {RIVEN_STAT_META[k].label} ({RIVEN_STAT_META[k].unit})
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={`Positive stat ${idx + 1} value`}
                    type="number"
                    step="0.1"
                    value={entry.value}
                    onChange={(e) => updatePositive(idx, { value: Number(e.target.value) })}
                    className="col-span-4 wf-input h-9 px-2.5 font-mono text-xs tabular-nums text-[#e9d5ff]"
                  />
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removePositive(idx)}
                      disabled={workingDraft.positives.length <= 2}
                      aria-label={`Remove positive stat ${idx + 1}`}
                      className="p-1.5 text-[#7e98b3] hover:text-[#f87171] disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {fieldWarnings.positives && (
                <p className="text-[11px] text-[#fcd34d]">{fieldWarnings.positives}</p>
              )}
            </div>

            {/* Negative Stat */}
            <div className="space-y-2.5 pt-2 border-t border-[#1f252e]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#fca5a5]">
                  Negative Attribute (Optional)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    if (workingDraft.negative) {
                      setDraft((prev) => ({
                        ...(prev ?? makeBlankManualRiven(weapon)),
                        negative: null,
                        confirmed: false,
                      }));
                    } else {
                      const defNeg: RivenStatKey =
                        effectiveModClass === 'Melee' || effectiveModClass === 'HeavyMelee'
                          ? 'slideCrit'
                          : 'statusDuration';
                      setDraft((prev) => ({
                        ...(prev ?? makeBlankManualRiven(weapon)),
                        negative: { stat: defNeg, value: 0 },
                        confirmed: false,
                      }));
                    }
                  }}
                  className="text-xs text-[#8ab8c9] hover:text-[#b8dce8] cursor-pointer"
                >
                  {workingDraft.negative ? 'Remove Negative' : 'Add Negative'}
                </button>
              </div>

              {workingDraft.negative && (
                <div className="grid grid-cols-12 gap-2 items-center">
                  <select
                    aria-label="Negative stat type"
                    value={workingDraft.negative.stat}
                    onChange={(e) =>
                      setDraft((prev) => {
                        const base = prev ?? makeBlankManualRiven(weapon);
                        return {
                          ...base,
                          confirmed: false,
                          negative: base.negative
                            ? { ...base.negative, stat: e.target.value as RivenStatKey }
                            : null,
                        };
                      })
                    }
                    className="col-span-7 wf-input h-9 px-2.5 text-xs border-[#5c2e2e]"
                  >
                    {negPool.map((k) => (
                      <option key={k} value={k}>
                        {RIVEN_STAT_META[k].label} ({RIVEN_STAT_META[k].unit})
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Negative stat value"
                    type="number"
                    step="0.1"
                    value={workingDraft.negative.value}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDraft((prev) => {
                        const base = prev ?? makeBlankManualRiven(weapon);
                        return {
                          ...base,
                          confirmed: false,
                          negative: base.negative
                            ? { ...base.negative, value: val > 0 ? -val : val }
                            : null,
                        };
                      });
                    }}
                    className="col-span-5 wf-input h-9 px-2.5 font-mono text-xs tabular-nums text-[#fca5a5] border-[#5c2e2e]"
                  />
                </div>
              )}
              {fieldWarnings.negative && (
                <p className="text-[11px] text-[#fcd34d]">{fieldWarnings.negative}</p>
              )}
            </div>

            {validationError && (
              <div className="p-2.5 bg-[#281316] border border-[#7f2a2a] text-xs text-[#fecaca] rounded-[2px]">
                {validationError}
              </div>
            )}

            {/* Actions */}
            <div className="pt-4 border-t border-[#1f252e] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!draftWeapon) {
                      setValidationError('Select the matching weapon before saving.');
                      return;
                    }
                    const validPos = workingDraft.positives.filter((p) => p.value !== 0);
                    if (validPos.length < 2) {
                      setValidationError('Enter at least 2 non-zero positive stats before saving.');
                      return;
                    }
                    onSaveFavoriteRiven({
                      ...workingDraft,
                      id: workingDraft.id || `fav-${Date.now()}`,
                      weaponId: draftWeapon.id,
                      weaponName: draftWeapon.name,
                      positives: validPos,
                    });
                    setSavedNotice('Saved to Favorite Rivens');
                    setTimeout(() => setSavedNotice(null), 2500);
                  }}
                  className="wf-btn wf-btn-secondary h-9 px-3"
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  Save Riven
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!draftWeapon) {
                      setValidationError('Select the matching weapon before comparing.');
                      return;
                    }
                    const validPos = workingDraft.positives.filter((p) => p.value !== 0);
                    if (validPos.length < 2) {
                      setValidationError('Enter at least 2 non-zero positive stats before comparing.');
                      return;
                    }
                    onAddToComparison({
                      ...workingDraft,
                      weaponId: draftWeapon.id,
                      weaponName: draftWeapon.name,
                      positives: validPos,
                      confirmed: true,
                    });
                    setSavedNotice('Added to Compare');
                    setTimeout(() => setSavedNotice(null), 2500);
                  }}
                  className="wf-btn wf-btn-secondary h-9 px-3"
                >
                  Add to Compare
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="wf-btn wf-btn-primary h-10 px-5"
              >
                Confirm Riven & Find My Best Build
              </button>
            </div>

            {savedNotice && <div className="text-xs text-[#74bf8c]">{savedNotice}</div>}
          </div>
        </div>
      )}

      {/* Crop Modal */}
      {cropOpen && previewUrl && (
        <ImageCropModal
          imageDataUrl={previewUrl}
          title={draftWeapon?.name ?? 'Riven Card'}
          onCancel={() => setCropOpen(false)}
          onApply={async (res, retryOcr) => {
            setCropOpen(false);
            setPreviewUrl(res.workingDataUrl);
            if (retryOcr) {
              await runOcr(res.workingDataUrl);
            }
          }}
        />
      )}

      {/* Weapon Picker Modal */}
      {pickerOpen && (
        <WeaponPickerModal
          weapons={weapons}
          selectedWeaponId={draftWeapon?.id ?? weapon?.id ?? ''}
          onSelect={(id) => {
            setPickerOpen(false);
            const nextW = weapons.find((w) => w.id === id);
            if (nextW) {
              selectCandidateWeapon(nextW);
            } else {
              onWeaponChange(id);
            }
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
