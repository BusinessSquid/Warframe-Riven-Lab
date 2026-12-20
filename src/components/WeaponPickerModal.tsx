import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { Weapon } from '../types/warframe';
import { DispositionPips } from './ArsenalIcons';
import { WeaponArtwork } from './WeaponArtwork';

const CATEGORIES = ['All', 'Primary', 'Secondary', 'Melee', 'Archgun'] as const;
const VARIANTS = ['All', 'Incarnon', 'Prime', 'Kuva', 'Tenet', 'Coda', 'Prisma', 'Wraith', 'Vandal'] as const;

export function WeaponPickerModal({
  weapons,
  selectedWeaponId,
  onSelect,
  onClose,
}: {
  weapons: Weapon[];
  selectedWeaponId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [variant, setVariant] = useState<string>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return weapons.filter((w) => {
      if (category !== 'All' && w.category !== category) return false;
      if (variant !== 'All' && w.variant !== variant) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        w.variant.toLowerCase().includes(q) ||
        w.archetype.toLowerCase().includes(q)
      );
    });
  }, [weapons, query, category, variant]);

  const visible = useMemo(() => filtered.slice(0, 80), [filtered]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category, variant]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => Math.min(visible.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Enter' && visible[activeIndex]) {
        e.preventDefault();
        onSelect(visible[activeIndex].id);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, activeIndex, onSelect, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-picker-idx="${activeIndex}"]`);
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Riven-compatible weapon"
      className="fixed inset-0 z-[80] bg-black/80 flex items-start justify-center p-3 sm:p-6 pt-6 sm:pt-12"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[84vh] bg-[#0b0e13] border border-[#2c3645] rounded-[2px] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#222b37] flex items-center justify-between gap-3 bg-[#10151d]">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#eaeff4] leading-none">
              Arsenal Weapon Selector
            </h2>
            <p className="text-[11px] text-[#8c9aab] mt-1">
              {filtered.length} of {weapons.length} Riven-compatible weapons · Use ↑/↓ and Enter to equip
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close weapon selector"
            className="wf-btn wf-btn-ghost p-1.5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="p-3 border-b border-[#1f2733] space-y-2.5 bg-[#0a0d12]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#697787] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by exact name, variant (Prime, Kuva, Tenet, Coda, Incarnon), or weapon class..."
              aria-label="Search Riven-compatible weapons"
              className="wf-input w-full h-10 pl-9 pr-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Weapon category filter">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={category === c}
                  onClick={() => setCategory(c)}
                  className={`wf-tab px-2.5 py-1 text-[11px] font-medium ${category === c ? 'wf-tab-active' : ''}`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1" aria-label="Weapon variant filter">
              {VARIANTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVariant(v)}
                  className={`wf-tab px-2 py-1 text-[10px] ${variant === v ? 'wf-tab-active-gold' : ''}`}
                >
                  {v === 'All' ? 'All Variants' : v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Grid */}
        <div ref={listRef} className="p-3 overflow-y-auto flex-1">
          {visible.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#728294]">
              No matching Riven-compatible weapon found. Try clearing category or variant filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {visible.map((w, idx) => {
                const isSelected = w.id === selectedWeaponId;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={w.id}
                    type="button"
                    data-picker-idx={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onSelect(w.id);
                      onClose();
                    }}
                    className={`w-full text-left p-2.5 rounded-[2px] border flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#76afc2] ${
                      isSelected
                        ? 'bg-[#141e28] border-[#537b8c] shadow-[inset_2px_0_0_#76afc2]'
                        : isActive
                        ? 'bg-[#121821] border-[#364456]'
                        : 'bg-[#0e1218] border-[#1f2733] hover:border-[#344254]'
                    }`}
                  >
                    <WeaponArtwork weapon={w} size="xs" className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-bold text-[#eaeff4] truncate">
                          {w.name}
                        </span>
                        {isSelected && <Check className="w-4 h-4 text-[#76afc2] shrink-0" aria-label="Currently equipped" />}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#8c9aab] mt-0.5">
                        <span>{w.category}</span>
                        <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                        <span className={w.variant === 'Prime' || w.variant === 'Incarnon' ? 'text-[#cfb376]' : 'text-[#b6c1cc]'}>
                          {w.variant}
                        </span>
                        <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                        <span className="tabular-nums">MR {w.masteryRank}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1 font-mono text-[10px] tabular-nums text-[#a8b5c2]">
                        <span>
                          CC {(w.critChance * 100).toFixed(0)}% · CD {w.critMultiplier.toFixed(1)}× · SC {(w.statusChance * 100).toFixed(0)}%
                        </span>
                        <DispositionPips pips={w.dispositionPips} value={w.disposition} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {filtered.length > visible.length && (
            <div className="pt-3 text-center text-[11px] text-[#728294]">
              Showing first {visible.length} of {filtered.length} matches. Narrow your search to locate a specific weapon.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
