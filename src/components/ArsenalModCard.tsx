import { useState } from 'react';
import { Lock, ArrowLeftRight, Info, Minus, Plus, Trash2 } from 'lucide-react';
import { getModDrainAtRank } from '../data/mods';
import { formatRivenStat } from '../data/rivenPools';
import type { EquippedSlot } from '../types/warframe';
import { PolarityIcon } from './ArsenalIcons';
import { ModArtwork } from './ModArtwork';
import { ModDetailModal, ModTooltipTrigger } from './ModTooltip';

function getCardClass(slot: EquippedSlot): string {
  if (slot.isRiven) return 'mod-card-riven';
  const rarity = slot.mod?.rarity;
  switch (rarity) {
    case 'Primed':
      return 'mod-card-primed';
    case 'Galvanized':
      return 'mod-card-galvanized';
    case 'Rare':
      return 'mod-card-rare';
    case 'Corrupted':
      return 'mod-card-corrupted';
    case 'Umbral':
      return 'mod-card-umbral';
    case 'Uncommon':
      return 'mod-card-uncommon';
    default:
      return 'mod-card-common';
  }
}

function getAccentText(slot: EquippedSlot): string {
  if (slot.isRiven) return 'text-[#bea3d8]';
  switch (slot.mod?.rarity) {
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

export function ArsenalModCard({
  slot,
  onSelect,
  onRankChange,
  onRemove,
  compact = false,
}: {
  slot: EquippedSlot;
  onSelect?: (slotIndex: number) => void;
  onRankChange?: (slotIndex: number, nextRank: number) => void;
  onRemove?: (slotIndex: number) => void;
  compact?: boolean;
}) {
  const [detailOpen, setDetailOpen] = useState(false);

  const polarityMatched =
    Boolean(slot.assignedPolarity) &&
    ((slot.isRiven && slot.riven?.polarity === slot.assignedPolarity) ||
      Boolean(
        !slot.isRiven &&
          slot.mod &&
          slot.mod.polarity === slot.assignedPolarity &&
          slot.effectiveDrain < getModDrainAtRank(slot.mod, slot.rank ?? slot.mod.maxRank)
      ));

  if (slot.isRiven && slot.riven) {
    const r = slot.riven;
    return (
      <button
        type="button"
        onClick={() => onSelect?.(slot.slotIndex)}
        aria-label={`Edit locked Riven ${r.rivenName ?? r.weaponName}`}
        className={`group relative w-full text-left border ${getCardClass(slot)} rounded-[2px] flex flex-col justify-between transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#76afc2] focus-visible:outline-offset-1 cursor-pointer ${
          compact ? 'min-h-[196px] p-2.5' : 'min-h-[228px] p-2.5'
        }`}
      >
        {/* Top bar: Lock + Polarity + Drain */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/8">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#bea3d8] whitespace-nowrap">
            <Lock className="w-2.5 h-2.5 text-[#9c7cb8]" aria-hidden="true" />
            Riven
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums">
            <span className={polarityMatched ? 'text-[#74bf8c]' : 'text-[#e2e8ee]'}>
              {slot.effectiveDrain}
            </span>
            <PolarityIcon
              polarity={r.polarity}
              className={`w-3.5 h-3.5 ${polarityMatched ? 'text-[#74bf8c]' : 'text-[#bea3d8]'}`}
            />
          </span>
        </div>

        {/* Name & Stats */}
        <div className="py-2 flex-1 flex flex-col justify-center">
          <div className="font-display text-base font-semibold tracking-wide text-[#eae4f0] leading-tight truncate">
            {r.rivenName ?? `${r.weaponName} Riven`}
          </div>
          <div className="mt-2 space-y-1 font-mono text-[11px] tabular-nums leading-snug">
            {r.positives.map((p, i) => (
              <div key={i} className="text-[#d9cde6] truncate">
                {formatRivenStat(p)}
              </div>
            ))}
            {r.negative && (
              <div className="text-[#d99aa1] truncate pt-0.5">
                {formatRivenStat(r.negative)}
              </div>
            )}
          </div>
        </div>

        {/* Rank pips */}
        <div className="flex items-center justify-between pt-1.5 border-t border-white/8">
          <div className="flex items-center gap-0.5" aria-label={`Rank ${r.rank} of ${r.maxRank}`}>
            {Array.from({ length: r.maxRank }).map((_, idx) => (
              <span
                key={idx}
                className={`w-1.5 h-1.5 rounded-full ${
                  idx < r.rank ? 'bg-[#a98ac7]' : 'bg-[#2c2536]'
                }`}
              />
            ))}
          </div>
          <span className="text-[10px] font-mono text-[#a998ba] group-hover:text-[#e2e8ee] whitespace-nowrap transition-colors">
            R{r.rank} · Edit
          </span>
        </div>
      </button>
    );
  }

  if (!slot.mod) {
    return (
      <button
        type="button"
        onClick={() => onSelect?.(slot.slotIndex)}
        aria-label={`Equip mod in slot ${slot.slotIndex + 1}`}
        className={`w-full border border-dashed border-[#27313f] bg-[#0a0d12] hover:border-[#4b697a] hover:bg-[#0e131a] rounded-[2px] flex flex-col items-center justify-center text-xs text-[#6e7d8f] hover:text-[#cbd5df] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#76afc2] ${
          compact ? 'min-h-[196px]' : 'min-h-[228px]'
        }`}
      >
        Slot {slot.slotIndex + 1} · Empty
      </button>
    );
  }

  const m = slot.mod;
  const rank = Math.max(0, Math.min(slot.rank ?? m.maxRank, m.maxRank));
  const accent = getAccentText(slot);
  const currentStatLine =
    Array.isArray(m.levelStats) && m.levelStats[rank]?.length
      ? m.levelStats[rank].join(' · ')
      : m.description;

  const handleRankAdjust = onRankChange
    ? (nextRank: number) => onRankChange(slot.slotIndex, nextRank)
    : undefined;

  return (
    <>
      <ModTooltipTrigger
        mod={m}
        rank={rank}
        effectiveDrain={slot.effectiveDrain}
        assignedPolarity={slot.assignedPolarity}
        onRankChange={handleRankAdjust}
        className="w-full"
      >
        <div
          data-testid={`mod-card-${m.id}`}
          className={`group relative w-full text-left border ${getCardClass(slot)} rounded-[2px] flex flex-col justify-between transition-colors duration-150 ${
            compact ? 'min-h-[196px] p-2' : 'min-h-[228px] p-2'
          }`}
        >
          {/* Top strip: Rarity + Info + Polarity/Drain */}
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/8">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${accent} truncate`}>
              {m.rarity}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDetailOpen(true);
                }}
                aria-label={`Inspect ${m.name} details`}
                className="p-0.5 text-[#758496] hover:text-[#e2e8ee] focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px] cursor-pointer transition-colors"
              >
                <Info className="w-3 h-3" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums">
                <span
                  data-testid={`mod-drain-${m.id}`}
                  className={polarityMatched ? 'text-[#74bf8c]' : 'text-[#e2e8ee]'}
                >
                  {slot.effectiveDrain}
                </span>
                <PolarityIcon
                  polarity={m.polarity}
                  className={`w-3.5 h-3.5 ${polarityMatched ? 'text-[#74bf8c]' : accent}`}
                />
              </span>
            </div>
          </div>

          {/* Clickable artwork + mod name body triggers swap */}
          <button
            type="button"
            onClick={() => onSelect?.(slot.slotIndex)}
            aria-label={`Swap mod ${m.name} in slot ${slot.slotIndex + 1}`}
            className="w-full text-left pt-1.5 pb-1.5 flex-1 flex flex-col gap-1.5 focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px] cursor-pointer"
          >
            <ModArtwork mod={m} variant="banner" />
            <div className="min-w-0 flex-1 flex flex-col justify-between">
              <div className="font-display text-[15px] font-semibold tracking-wide text-[#e9eef3] leading-tight truncate">
                {m.name}
              </div>
              <p className="text-[11px] leading-snug text-[#9eacbc] line-clamp-2 mt-0.5">
                {currentStatLine}
              </p>
            </div>
          </button>

          {/* Bottom rank pips + live rank adjuster + remove/swap */}
          <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-white/8">
            <div className="flex items-center gap-1 min-w-0">
              {handleRankAdjust && (
                <button
                  type="button"
                  disabled={rank <= 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRankAdjust(Math.max(0, rank - 1));
                  }}
                  aria-label={`Decrease rank of ${m.name}`}
                  className="w-4.5 h-4.5 inline-flex items-center justify-center bg-[#11161e] hover:bg-[#1a222e] active:bg-[#0d1118] disabled:opacity-30 border border-[#2a3444] text-[#cbd4de] rounded-[2px] cursor-pointer shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#76afc2]"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
              )}
              <span
                data-testid={`mod-rank-${m.id}`}
                className="font-mono text-[10px] tabular-nums text-[#8c9aab] whitespace-nowrap"
              >
                R{rank}/{m.maxRank}
              </span>
              {handleRankAdjust && (
                <button
                  type="button"
                  disabled={rank >= m.maxRank}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRankAdjust(Math.min(m.maxRank, rank + 1));
                  }}
                  aria-label={`Increase rank of ${m.name}`}
                  className="w-4.5 h-4.5 inline-flex items-center justify-center bg-[#11161e] hover:bg-[#1a222e] active:bg-[#0d1118] disabled:opacity-30 border border-[#2a3444] text-[#cbd4de] rounded-[2px] cursor-pointer shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#76afc2]"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              )}
              {!handleRankAdjust && (
                <div className="flex items-center gap-0.5 ml-0.5" aria-hidden="true">
                  {Array.from({ length: Math.min(10, m.maxRank) }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-1 h-1 rounded-full ${
                        idx < rank ? 'bg-[#76afc2]' : 'bg-[#252f3d]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onRemove && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(slot.slotIndex);
                  }}
                  aria-label={`Remove ${m.name} from slot ${slot.slotIndex + 1}`}
                  title="Remove mod"
                  className="p-0.5 text-[#6c7b8c] hover:text-[#d99aa1] focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px] cursor-pointer transition-colors"
                >
                  <Trash2 className="w-2.5 h-2.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelect?.(slot.slotIndex)}
                className="inline-flex items-center gap-0.5 text-[10px] text-[#8c9aab] hover:text-[#e2e8ee] focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <ArrowLeftRight className="w-2.5 h-2.5" aria-hidden="true" />
                Swap
              </button>
            </div>
          </div>
        </div>
      </ModTooltipTrigger>

      {detailOpen && (
        <ModDetailModal
          mod={m}
          rank={rank}
          effectiveDrain={slot.effectiveDrain}
          assignedPolarity={slot.assignedPolarity}
          onRankChange={handleRankAdjust}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </>
  );
}
