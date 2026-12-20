import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Minus, Plus, ShieldAlert, X } from 'lucide-react';
import { getModDrainAtRank } from '../data/mods';
import type { Mod, Polarity } from '../types/warframe';
import { PolarityIcon } from './ArsenalIcons';
import { ModArtwork } from './ModArtwork';

function getRarityBorderClass(rarity: Mod['rarity']): string {
  switch (rarity) {
    case 'Primed':
      return 'border-[#7a6840] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
    case 'Galvanized':
      return 'border-[#4a7487] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
    case 'Rare':
      return 'border-[#6b5a36] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
    case 'Corrupted':
      return 'border-[#6e4c36] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
    case 'Umbral':
      return 'border-[#8f743e] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
    case 'Uncommon':
      return 'border-[#4c5a69] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
    default:
      return 'border-[#594635] shadow-[0_14px_32px_rgba(0,0,0,0.82)]';
  }
}

function getRarityAccent(rarity: Mod['rarity']): string {
  switch (rarity) {
    case 'Primed':
    case 'Rare':
      return 'text-[#cfb376]';
    case 'Umbral':
      return 'text-[#d9bd78]';
    case 'Galvanized':
      return 'text-[#84b8cc]';
    case 'Corrupted':
      return 'text-[#c99573]';
    case 'Uncommon':
      return 'text-[#aebac7]';
    default:
      return 'text-[#ba9575]';
  }
}

function formatExclusiveGroup(group?: string): string | null {
  if (!group) return null;
  return group
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function ModDetailContent({
  mod,
  rank,
  effectiveDrain,
  assignedPolarity,
  onRankChange,
  onClose,
  showCloseButton = false,
}: {
  mod: Mod;
  rank: number;
  effectiveDrain?: number;
  assignedPolarity?: Polarity;
  onRankChange?: (nextRank: number) => void;
  onClose?: () => void;
  showCloseButton?: boolean;
}) {
  const safeRank = Math.max(0, Math.min(rank, mod.maxRank));
  const rawDrain = getModDrainAtRank(mod, safeRank);
  const displayDrain = effectiveDrain ?? rawDrain;
  const polarityMatched = Boolean(assignedPolarity && assignedPolarity === mod.polarity && displayDrain < rawDrain);
  const isAtMax = safeRank === mod.maxRank;

  const hasLevelStats =
    Array.isArray(mod.levelStats) && mod.levelStats.length === mod.maxRank + 1;
  const currentStats = hasLevelStats ? mod.levelStats![safeRank] : null;
  const maxStats = hasLevelStats ? mod.levelStats![mod.maxRank] : null;
  const accent = getRarityAccent(mod.rarity);
  const exclusiveLabel = formatExclusiveGroup(mod.exclusiveGroup);

  return (
    <div className="space-y-3 text-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${accent}`}>
              {mod.rarity} · {mod.category}
            </span>
            {mod.isExilus && (
              <span className="text-[10px] font-mono text-[#8ab8c9] border border-[#3d5c6b] px-1 rounded-[2px]">
                Exilus
              </span>
            )}
          </div>
          <h3 className="font-display text-lg font-bold tracking-wide text-[#f1f6fb] leading-tight mt-0.5">
            {mod.name}
          </h3>
          {mod.canonicalName && mod.canonicalName.toLowerCase() !== mod.name.toLowerCase() && (
            <div className="text-[10px] text-[#8ea4bc]">
              In-game name: {mod.canonicalName}
            </div>
          )}
          {mod.aliases && mod.aliases.some((a) => a.toLowerCase() !== mod.name.toLowerCase()) && (
            <div className="text-[10px] text-[#cfb376]">
              Formerly: {mod.aliases.filter((a) => a.toLowerCase() !== mod.name.toLowerCase()).join(', ')}
            </div>
          )}
        </div>

        <div className="flex items-start gap-2 shrink-0">
          <div className="text-right font-mono tabular-nums">
            <div className="inline-flex items-center gap-1 text-sm font-semibold">
              <span className={polarityMatched ? 'text-[#4ade80]' : 'text-[#e6eef7]'}>
                {displayDrain}
              </span>
              <PolarityIcon
                polarity={mod.polarity}
                className={`w-4 h-4 ${polarityMatched ? 'text-[#4ade80]' : accent}`}
              />
            </div>
            <div className="text-[10px] text-[#8ea4bc]">
              {polarityMatched ? `Halved from ${rawDrain}` : `${mod.polarity} drain`}
            </div>
          </div>
          {showCloseButton && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mod details"
              className="p-1 text-[#8ea4bc] hover:text-[#e6eef7] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Real Artwork */}
      <ModArtwork mod={mod} variant="showcase" />

      {/* Rank pips & optional interactive rank control */}
      <div className="flex items-center justify-between gap-3 py-1.5 px-2 bg-[#090c11] border border-[#222b37] rounded-[2px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[11px] tabular-nums text-[#e2e8ee] whitespace-nowrap">
            Rank <strong className="text-[#8ab8c9]">{safeRank}</strong> / {mod.maxRank}
          </span>
          <div className="hidden sm:flex items-center gap-0.5" aria-hidden="true">
            {Array.from({ length: Math.min(10, mod.maxRank) }).map((_, idx) => (
              <span
                key={idx}
                className={`w-1.5 h-1.5 rounded-full ${
                  idx < safeRank ? 'bg-[#76afc2]' : 'bg-[#252f3d]'
                }`}
              />
            ))}
          </div>
        </div>
        {onRankChange ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={safeRank <= 0}
              onClick={() => onRankChange(Math.max(0, safeRank - 1))}
              aria-label={`Decrease ${mod.name} rank`}
              className="wf-btn wf-btn-secondary w-6 h-6 p-0"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={safeRank >= mod.maxRank}
              onClick={() => onRankChange(Math.min(mod.maxRank, safeRank + 1))}
              aria-label={`Increase ${mod.name} rank`}
              className="wf-btn wf-btn-secondary w-6 h-6 p-0"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <span className="text-[10px] font-mono tabular-nums text-[#8ea4bc] whitespace-nowrap">
            Max drain {getModDrainAtRank(mod, mod.maxRank)}
          </span>
        )}
      </div>

      {/* Rank-specific Stats (Current vs Max distinctly) */}
      <div className="space-y-2">
        <div className="p-2.5 bg-[#0a131f] border border-[#1f354d] rounded-[2px]">
          <div className="text-[10px] uppercase tracking-wider text-[#7dd3fc] font-semibold mb-1">
            Equipped · Rank {safeRank}
          </div>
          {currentStats && currentStats.length > 0 ? (
            <ul className="space-y-0.5 text-[#f1f6fb] font-medium leading-snug">
              {currentStats.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[#cbd5e1] leading-snug">{mod.description}</p>
          )}
        </div>

        {!isAtMax && maxStats && maxStats.length > 0 && (
          <div className="p-2 bg-[#081018] border border-[#1a2b3e] rounded-[2px]">
            <div className="text-[10px] uppercase tracking-wider text-[#d4af37] font-semibold mb-0.5">
              Max Rank · Rank {mod.maxRank} (Drain {getModDrainAtRank(mod, mod.maxRank)})
            </div>
            <ul className="space-y-0.5 text-[#9cb3cc] leading-snug">
              {maxStats.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}
        {isAtMax && maxStats && maxStats.length > 0 && (
          <div className="text-[10px] text-[#8ea4bc]">
            Showing maximum rank values (Base R0 drain: {mod.baseDrain}).
          </div>
        )}
      </div>

      {/* Conditional Bonus & Stacking Note */}
      <div className="space-y-1.5 pt-2 border-t border-[#1b2c40]">
        {mod.conditional && (
          <div className="text-[11px] text-[#7dd3fc]">
            <span className="font-semibold">Conditional:</span>{' '}
            {mod.conditionalLabel ?? 'Triggered effect active when conditions are met.'}
          </div>
        )}
        <div className="text-[11px] text-[#a9bfd4] leading-snug">
          <span className="font-semibold text-[#dce6f2]">Stacking:</span> {mod.stackingNote}
        </div>
        {mod.modSet && mod.modSetStats && mod.modSetStats.length > 0 && (
          <div className="text-[11px] text-[#e2c567] leading-snug">
            <span className="font-semibold">{mod.modSet}:</span> {mod.modSetStats.join(' ')}
          </div>
        )}
      </div>

      {/* Compatibility & Restrictions */}
      <div className="pt-2 border-t border-[#1b2c40] space-y-1 text-[10px] text-[#8ea4bc]">
        <div>
          <span className="text-[#cbd5e1] font-medium">Compatible:</span>{' '}
          {mod.compatibility.join(', ')}
        </div>
        {exclusiveLabel && (
          <div>
            <span className="text-[#cbd5e1] font-medium">Exclusive Group:</span> {exclusiveLabel}
          </div>
        )}
        {mod.weaponSpecific && mod.weaponSpecific.length > 0 && (
          <div>
            <span className="text-[#cbd5e1] font-medium">Weapon Restriction:</span>{' '}
            {mod.weaponSpecific.join(', ')}
          </div>
        )}
        {mod.dropSource && (
          <div>
            <span className="text-[#cbd5e1] font-medium">Source:</span> {mod.dropSource}
          </div>
        )}
        {mod.introducedUpdate && (
          <div>
            <span className="text-[#cbd5e1] font-medium">Introduced:</span> Update {mod.introducedUpdate}
          </div>
        )}
      </div>

      {/* Verification Status Notice */}
      {(mod.verificationStatus === 'unverified-fields' || (!mod.imageVerified && !hasLevelStats)) && (
        <div className="flex items-start gap-1.5 p-2 bg-[#23190c] border border-[#92400e]/60 rounded-[2px] text-[10px] text-[#fde68a]">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {mod.verificationStatus === 'unverified-fields' && mod.unverifiedFields?.length
              ? `Stats match official patch notes; unverified fields: ${mod.unverifiedFields.join(', ')}.`
              : !mod.imageVerified && !hasLevelStats
              ? 'Artwork and per-rank stat lines not yet indexed in WFCD.'
              : !mod.imageVerified
              ? 'Official mod card artwork is not yet indexed upstream.'
              : 'Per-rank official stat lines unavailable; displaying max-rank summary.'}
          </span>
        </div>
      )}

      {/* Traceability Footer */}
      <div className="pt-1.5 border-t border-[#1b2c40] flex items-center justify-between gap-2 text-[10px]">
        <span className="text-[#6f87a1] font-mono truncate" title={mod.uniqueName}>
          {mod.imageVerified
            ? 'WFCD / Wiki Verified'
            : mod.dataSource === 'Official Patch Notes'
            ? mod.verificationStatus === 'unverified-fields'
              ? 'Patch Notes (Partial Fields)'
              : 'Update 45 Patch Notes'
            : 'Baseline Data'}
        </span>
        {mod.wikiUrl && (
          <a
            href={mod.wikiUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#8ab8c9] hover:text-[#e2e8ee] whitespace-nowrap shrink-0"
          >
            Source <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * Portal-based hover + keyboard-focus tooltip with hover bridge so users can move
 * their pointer onto the tooltip without it closing, and touch-safe detail modal.
 */
export function ModTooltipTrigger({
  mod,
  rank,
  effectiveDrain,
  assignedPolarity,
  onRankChange,
  children,
  className = '',
}: {
  mod: Mod;
  rank?: number;
  effectiveDrain?: number;
  assignedPolarity?: Polarity;
  onRankChange?: (nextRank: number) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placement: 'right' | 'left' }>({
    top: -9999,
    left: -9999,
    placement: 'right',
  });

  const activeRank = rank ?? mod.maxRank;

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 140);
  };

  const openTooltip = useCallback(() => {
    // On coarse-pointer touch screens, avoid stuck hover popovers
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }
    cancelClose();
    setOpen(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 312;
    const tooltipHeight = tooltipRef.current?.offsetHeight ?? 430;
    const margin = 12;
    const gap = 10;

    let left = rect.right + gap;
    let placement: 'right' | 'left' = 'right';
    if (left + tooltipWidth > window.innerWidth - margin) {
      left = rect.left - tooltipWidth - gap;
      placement = 'left';
    }
    if (left < margin) {
      left = Math.max(margin, Math.min(window.innerWidth - tooltipWidth - margin, rect.left));
    }

    let top = rect.top;
    if (top + tooltipHeight > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - tooltipHeight - margin);
    }
    if (top < margin) top = margin;

    setCoords({ top, left, placement });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition, activeRank]);

  useEffect(() => {
    if (!open && !drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, drawerOpen]);

  useEffect(() => {
    return () => cancelClose();
  }, []);

  return (
    <div
      ref={triggerRef}
      className={`relative ${className}`}
      onMouseEnter={openTooltip}
      onMouseLeave={scheduleClose}
      onFocus={() => {
        cancelClose();
        setOpen(true);
      }}
      onBlur={(e) => {
        const nextFocus = e.relatedTarget as Node | null;
        if (tooltipRef.current?.contains(nextFocus) || triggerRef.current?.contains(nextFocus)) {
          return;
        }
        scheduleClose();
      }}
    >
      {children}

      {/* Desktop Portal Tooltip (zero clipping inside scroll containers) */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            data-testid={`mod-tooltip-${mod.id}`}
            data-placement={coords.placement}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: '312px',
            }}
            className={`fixed z-[90] max-h-[82vh] overflow-y-auto bg-[#0c1016]/98 backdrop-blur-sm border rounded-[2px] p-3.5 text-left ${getRarityBorderClass(
              mod.rarity
            )}`}
          >
            <ModDetailContent
              mod={mod}
              rank={activeRank}
              effectiveDrain={effectiveDrain}
              assignedPolarity={assignedPolarity}
              onRankChange={onRankChange}
            />
          </div>,
          document.body
        )}

      {/* Touch / Mobile Detail Sheet */}
      {drawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${mod.name} details`}
            className="fixed inset-0 z-[95] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-md max-h-[88vh] overflow-y-auto bg-[#0b131e] border rounded-t-sm sm:rounded-[2px] p-4 ${getRarityBorderClass(
                mod.rarity
              )}`}
            >
              <ModDetailContent
                mod={mod}
                rank={activeRank}
                effectiveDrain={effectiveDrain}
                assignedPolarity={assignedPolarity}
                onRankChange={onRankChange}
                showCloseButton
                onClose={() => setDrawerOpen(false)}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * Standalone modal / drawer for inspecting mod details on touch devices via an info button.
 */
export function ModDetailModal({
  mod,
  rank,
  effectiveDrain,
  assignedPolarity,
  onRankChange,
  onClose,
}: {
  mod: Mod;
  rank: number;
  effectiveDrain?: number;
  assignedPolarity?: Polarity;
  onRankChange?: (nextRank: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${mod.name} details`}
      className="fixed inset-0 z-[95] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-md max-h-[88vh] overflow-y-auto bg-[#0b131e] border rounded-t-sm sm:rounded-[2px] p-4 ${getRarityBorderClass(
          mod.rarity
        )}`}
      >
        <ModDetailContent
          mod={mod}
          rank={rank}
          effectiveDrain={effectiveDrain}
          assignedPolarity={assignedPolarity}
          onRankChange={onRankChange}
          showCloseButton
          onClose={onClose}
        />
      </div>
    </div>,
    document.body
  );
}
