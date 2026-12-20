import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Download,
  Heart,
  Link2,
  Bookmark,
  X,
  FileJson,
  Lock,
  Search,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { getCompatibleMods, getModDrainAtRank } from '../data/mods';
import { matchesModQuery } from '../data/modAliases';
import { PRESET_RIVENS } from '../data/presetRivens';
import { formatRivenStat } from '../data/rivenPools';
import { calculateWeaponDamage } from '../engine/damageEngine';
import { assignPolaritiesAndForma } from '../engine/optimizer';
import {
  getDefaultObjectiveForWeapon,
  getSupportedBuildObjectives,
  resolveExtendedWeaponProfile,
} from '../data/weaponMechanicsRegistry';
import type {
  Enemy,
  EquippedSlot,
  Mod,
  OptimizationObjective,
  OptimizedBuild,
  Riven,
  RivenImpactAnalysis,
  SimulationConfig,
  Weapon,
} from '../types/warframe';
import { createShareableBuildUrl, exportBuildAsJson, exportBuildAsPng } from '../utils/exportBuild';
import { DispositionPips, getElementColor, PolarityIcon } from './ArsenalIcons';
import { ArsenalModCard } from './ArsenalModCard';
import { ModArtwork } from './ModArtwork';
import { ModTooltipTrigger } from './ModTooltip';
import { WeaponArtwork } from './WeaponArtwork';
import { CombatScenarioControls } from './CombatScenarioControls';
import { WeaponPickerModal } from './WeaponPickerModal';

export function WeaponOptimizerView({
  weapon,
  weapons,
  enemies,
  enemy,
  sim,
  objective,
  activeRiven,
  noRivenBaseline,
  rivenImpact,
  builds,
  selectedBuildIndex,
  isFavorite,
  onWeaponChange,
  onObjectiveChange,
  onSimChange,
  onOptimize,
  onSelectBuild,
  onOpenRivenEditor,
  onClearRiven,
  onCompareRiven,
  onLoadRiven,
  onToggleFavorite,
  onSaveBuild,
  onUpdateBuildSlot,
}: {
  weapon: Weapon;
  weapons: Weapon[];
  enemies: Enemy[];
  enemy: Enemy;
  sim: SimulationConfig;
  objective: OptimizationObjective;
  activeRiven: Riven | null;
  noRivenBaseline?: OptimizedBuild | null;
  rivenImpact?: RivenImpactAnalysis | null;
  builds: OptimizedBuild[];
  selectedBuildIndex: number;
  isFavorite: boolean;
  onWeaponChange: (id: string) => void;
  onObjectiveChange: (obj: OptimizationObjective) => void;
  onSimChange: (patch: Partial<SimulationConfig>) => void;
  onOptimize: () => void;
  onSelectBuild: (idx: number) => void;
  onOpenRivenEditor: () => void;
  onClearRiven?: () => void;
  onCompareRiven?: (riven: Riven) => void;
  onLoadRiven: (riven: Riven) => void;
  onToggleFavorite: () => void;
  onSaveBuild: (build: OptimizedBuild) => void;
  onUpdateBuildSlot: (buildIdx: number, updated: OptimizedBuild) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [swapSlotIndex, setSwapSlotIndex] = useState<number | null>(null);
  const [modFilter, setModFilter] = useState('');
  const [showFormulas, setShowFormulas] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (swapSlotIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSwapSlotIndex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [swapSlotIndex]);

  const activeBuild = builds[selectedBuildIndex] ?? builds[0];
  const bd = activeBuild?.breakdown;
  const referenceBuild = builds[0];
  const isEditedBuild = Boolean(activeBuild?.isUserBuild);
  const dpsDeltaVsTop =
    isEditedBuild && referenceBuild && bd && selectedBuildIndex !== 0
      ? ((bd.totalEffectiveDps - referenceBuild.breakdown.totalEffectiveDps) /
          Math.max(1, referenceBuild.breakdown.totalEffectiveDps)) *
        100
      : null;

  const compatibleMods = useMemo(() => {
    return getCompatibleMods(weapon.modClass, false).filter((m) => matchesModQuery(m, modFilter));
  }, [weapon.modClass, modFilter]);

  const supportedObjectives = useMemo(
    () => getSupportedBuildObjectives(weapon, enemy),
    [weapon, enemy]
  );
  const weaponExtProfile = useMemo(
    () => resolveExtendedWeaponProfile(weapon),
    [weapon]
  );
  const defaultObjForWeapon = useMemo(
    () => getDefaultObjectiveForWeapon(weapon),
    [weapon]
  );
  const activeObjectiveMeta = supportedObjectives.find((o) => o.value === objective);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleSwapMod = (slotIndex: number, mod: Mod) => {
    if (!activeBuild) return;
    const nextSlots: EquippedSlot[] = activeBuild.slots.map((s) =>
      s.slotIndex === slotIndex
        ? { slotIndex, mod, rank: mod.maxRank, effectiveDrain: getModDrainAtRank(mod, mod.maxRank) }
        : { ...s }
    );
    const { updatedSlots, totalCapacityUsed, formaRequired, umbraFormaRequired, polarityPlan } = assignPolaritiesAndForma(
      nextSlots,
      weapon.polaritySlots ?? []
    );
    const nextBreakdown = calculateWeaponDamage(weapon, updatedSlots, enemy, sim, objective);
    onUpdateBuildSlot(selectedBuildIndex, {
      ...activeBuild,
      name: `${activeBuild.name.replace(' (Edited)', '')} (Edited)`,
      slots: updatedSlots,
      totalCapacityUsed,
      formaRequired,
      umbraFormaRequired,
      polarityPlan,
      breakdown: nextBreakdown,
      isUserBuild: true,
    });
    setSwapSlotIndex(null);
    showToast(`Swapped Slot ${slotIndex + 1} to ${mod.name}`);
  };

  const handleRankChange = (slotIndex: number, nextRank: number) => {
    if (!activeBuild) return;
    const targetSlot = activeBuild.slots.find((s) => s.slotIndex === slotIndex);
    if (!targetSlot?.mod) return;
    const clampedRank = Math.max(0, Math.min(nextRank, targetSlot.mod.maxRank));
    const nextSlots: EquippedSlot[] = activeBuild.slots.map((s) =>
      s.slotIndex === slotIndex && s.mod
        ? {
            ...s,
            rank: clampedRank,
            effectiveDrain: getModDrainAtRank(s.mod, clampedRank),
          }
        : { ...s }
    );
    const { updatedSlots, totalCapacityUsed, formaRequired, umbraFormaRequired, polarityPlan } = assignPolaritiesAndForma(
      nextSlots,
      weapon.polaritySlots ?? []
    );
    const nextBreakdown = calculateWeaponDamage(weapon, updatedSlots, enemy, sim, objective);
    onUpdateBuildSlot(selectedBuildIndex, {
      ...activeBuild,
      name: `${activeBuild.name.replace(' (Edited)', '')} (Edited)`,
      slots: updatedSlots,
      totalCapacityUsed,
      formaRequired,
      umbraFormaRequired,
      polarityPlan,
      breakdown: nextBreakdown,
      isUserBuild: true,
    });
  };

  const handleRemoveMod = (slotIndex: number) => {
    if (!activeBuild) return;
    const removedName = activeBuild.slots.find((s) => s.slotIndex === slotIndex)?.mod?.name;
    const nextSlots: EquippedSlot[] = activeBuild.slots.map((s) =>
      s.slotIndex === slotIndex
        ? { slotIndex, mod: undefined, rank: undefined, isRiven: false, riven: undefined, assignedPolarity: undefined, effectiveDrain: 0 }
        : { ...s }
    );
    const { updatedSlots, totalCapacityUsed, formaRequired, umbraFormaRequired, polarityPlan } = assignPolaritiesAndForma(
      nextSlots,
      weapon.polaritySlots ?? []
    );
    const nextBreakdown = calculateWeaponDamage(weapon, updatedSlots, enemy, sim, objective);
    onUpdateBuildSlot(selectedBuildIndex, {
      ...activeBuild,
      name: `${activeBuild.name.replace(' (Edited)', '')} (Edited)`,
      slots: updatedSlots,
      totalCapacityUsed,
      formaRequired,
      umbraFormaRequired,
      polarityPlan,
      breakdown: nextBreakdown,
      isUserBuild: true,
    });
    if (removedName) showToast(`Removed ${removedName} from Slot ${slotIndex + 1}`);
  };

  const presetForWeapon = PRESET_RIVENS[weapon.id];

  return (
    <div className="space-y-4">
      {/* Top Arsenal Weapon Identity & Control Bar */}
      <section className="arsenal-panel rounded-[2px] p-4 space-y-3.5">
        {/* Row 1: Prominent Weapon Showcase + Quiet Specs + Picker Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <WeaponArtwork weapon={weapon} size="md" className="w-28 sm:w-36 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  aria-expanded={pickerOpen}
                  aria-label={`Select weapon, currently ${weapon.name}`}
                  className="font-display text-2xl sm:text-[30px] font-bold tracking-wide text-[#eaeff4] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer leading-none text-left focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px]"
                >
                  <span className="truncate">{weapon.name}</span>
                  <ChevronDown className="w-4 h-4 shrink-0 text-[#728294]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onToggleFavorite}
                  aria-label={isFavorite ? 'Remove weapon from favorites' : 'Favorite weapon'}
                  className="p-1 text-[#6c7b8c] hover:text-[#cfb376] shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px]"
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#b89b5e] text-[#b89b5e]' : ''}`} />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8c9aab]">
                <span>{weapon.category}</span>
                <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                <span className={weapon.variant === 'Prime' || weapon.variant === 'Incarnon' ? 'text-[#cfb376]' : 'text-[#b6c1cc]'}>
                  {weapon.variant}
                </span>
                <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                <span className="tabular-nums">MR {weapon.masteryRank}</span>
                <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                <DispositionPips pips={weapon.dispositionPips} value={weapon.disposition} />
                <span aria-hidden="true" className="text-[#3e4a59]">·</span>
                <span className="text-[#8c9aab]">Riven Compatible</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[#cfd8e0]">
                <span><span className="text-[#697787]">DMG</span> {weapon.totalBaseDamage}</span>
                <span><span className="text-[#697787]">CC</span> {(weapon.critChance * 100).toFixed(0)}%</span>
                <span><span className="text-[#697787]">CD</span> {weapon.critMultiplier.toFixed(1)}×</span>
                <span><span className="text-[#697787]">SC</span> {(weapon.statusChance * 100).toFixed(0)}%</span>
                <span><span className="text-[#697787]">{weapon.category === 'Melee' ? 'AS' : 'FR'}</span> {weapon.fireRate.toFixed(2)}</span>
                {weapon.magazine > 0 && <span><span className="text-[#697787]">MAG</span> {weapon.magazine}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="wf-btn wf-btn-secondary h-9 px-3.5"
            >
              <Search className="w-3.5 h-3.5 text-[#76afc2]" aria-hidden="true" />
              Switch Weapon ({weapons.length})
            </button>
          </div>
        </div>
        {/* Row 2: Build Objective + Prominent Optimize Build CTA */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-3 border-t border-[#1e2631]">
          <div className="sm:col-span-8">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="opt-objective" className="block text-[11px] text-[#8c9aab]">
                Build Goal
              </label>
              {objective !== defaultObjForWeapon && (
                <button
                  type="button"
                  onClick={() => onObjectiveChange(defaultObjForWeapon)}
                  className="text-[10px] text-[#76afc2] hover:text-[#a8d4e3] cursor-pointer"
                >
                  Use Weapon Default
                </button>
              )}
            </div>
            <select
              id="opt-objective"
              value={objective}
              onChange={(e) => onObjectiveChange(e.target.value as OptimizationObjective)}
              className="wf-input w-full h-9 px-2.5 text-xs"
            >
              {!supportedObjectives.some((o) => o.value === objective) && (
                <option value={objective}>
                  {objective.replace(/_/g, ' ')} (legacy)
                </option>
              )}
              {supportedObjectives.map((o) => (
                <option key={o.value} value={o.value} disabled={!o.applicable}>
                  {o.label}
                  {!o.applicable ? ' — N/A' : o.supportLevel === 'partial' && !o.label.includes('(Est.)') ? ' (Est.)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <button
              type="button"
              onClick={onOptimize}
              className="wf-btn wf-btn-primary w-full h-9 px-4"
            >
              Find My Best Build
            </button>
          </div>
        </div>

        {/* Riven Status Bar */}
        <div className="pt-3 border-t border-[#1e2631] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
            {activeRiven ? (
              <>
                <span
                  className={`inline-flex items-center gap-1 font-medium px-2 py-0.5 rounded-[2px] border text-[11px] shrink-0 ${
                    activeRiven.source === 'preset' || activeRiven.source === 'hypothetical'
                      ? 'border-[#7a581c] bg-[#241c0d] text-[#fcd34d]'
                      : 'border-[#5a4273] bg-[#1a1423] text-[#d8b4fe]'
                  }`}
                >
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  {activeRiven.source === 'preset' || activeRiven.source === 'hypothetical'
                    ? 'Example Riven (not your roll)'
                    : 'Your Confirmed Riven'}
                </span>
                <span className="font-medium text-[#e5e9ee]">
                  {activeRiven.rivenName || `${activeRiven.weaponName} Riven`}
                </span>
                <span className="text-[#687382]">R{activeRiven.rank}/{activeRiven.maxRank}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#d8e0e8]">
                  {activeRiven.positives.map((p) => formatRivenStat(p)).join(' · ')}
                  {activeRiven.negative ? ` · ${formatRivenStat(activeRiven.negative)}` : ''}
                </span>
              </>
            ) : (
              <span className="text-[#8c9aab]">
                No Riven equipped — showing the best standard 8-mod build.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeRiven && onCompareRiven && (
              <button
                type="button"
                onClick={() => onCompareRiven(activeRiven)}
                className="wf-btn wf-btn-ghost h-8 px-2.5"
              >
                Compare Roll
              </button>
            )}
            {activeRiven && onClearRiven && (
              <button
                type="button"
                onClick={onClearRiven}
                className="wf-btn wf-btn-ghost h-8 px-2.5"
              >
                Remove Riven
              </button>
            )}
            {!activeRiven && presetForWeapon && (
              <button
                type="button"
                onClick={() => onLoadRiven(presetForWeapon)}
                className="wf-btn wf-btn-ghost h-8 px-2.5 text-[#9aa6b4] hover:text-[#e5e9ee]"
              >
                Try Example Roll
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRivenEditor}
              className="wf-btn wf-btn-secondary h-8 px-3"
            >
              {activeRiven ? 'Edit / Scan Riven' : 'Paste / Enter Riven'}
            </button>
          </div>
        </div>

        {/* Optional Incarnon Evolution Selector (only shown for Incarnon weapons) */}
        {weapon.incarnonEvolutions && weapon.incarnonEvolutions.length > 0 && (
          <div className="pt-2.5 border-t border-[#1e2631] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#cfb376] font-medium whitespace-nowrap">Incarnon Evolutions:</span>
            {weapon.incarnonEvolutions.map((evo) => {
              const active = sim.activeIncarnonEvolutions[evo.tier] === evo.name;
              return (
                <button
                  key={`${evo.tier}-${evo.name}`}
                  type="button"
                  onClick={() =>
                    onSimChange({
                      activeIncarnonEvolutions: {
                        ...sim.activeIncarnonEvolutions,
                        [evo.tier]: active ? '' : evo.name,
                      },
                    })
                  }
                  title={evo.description}
                  className={`wf-tab px-2.5 py-1 text-[11px] ${active ? 'wf-tab-active-gold' : ''}`}
                >
                  T{evo.tier}: {evo.name}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Top 5 Ranked Builds Switcher + Save / Export Actions */}
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-full" role="tablist" aria-label="Top 5 optimized builds">
          {builds.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={idx === selectedBuildIndex}
              onClick={() => onSelectBuild(idx)}
              className={`wf-tab px-2.5 py-1.5 text-xs shrink-0 ${
                idx === selectedBuildIndex ? 'wf-tab-active font-medium' : ''
              }`}
            >
              <span>#{idx + 1}</span>
              <span className="ml-1 font-mono tabular-nums text-[11px] text-[#8ab8c9]">
                {formatCompactNumber(b.breakdown.totalEffectiveDps)}
              </span>
            </button>
          ))}
        </div>

        {/* Export & Save Actions */}
        {activeBuild && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSaveBuild(activeBuild);
                showToast('Build saved to Build Database');
              }}
              className="wf-btn wf-btn-secondary h-8 px-2.5"
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                exportBuildAsPng(weapon, activeBuild, `${enemy.name} Lv ${sim.enemyLevel}${sim.steelPath ? ' SP' : ''}`);
                showToast('Exported Arsenal PNG sheet');
              }}
              className="wf-btn wf-btn-secondary h-8 px-2.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              PNG
            </button>
            <button
              type="button"
              onClick={() => {
                exportBuildAsJson(weapon, activeBuild);
                showToast('Exported JSON build data');
              }}
              aria-label="Export build as JSON"
              className="wf-btn wf-btn-secondary h-8 px-2.5"
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => {
                const modIds = activeBuild.slots.map((s) => s.mod?.id).filter(Boolean) as string[];
                const url = createShareableBuildUrl(weapon.id, objective, modIds);
                navigator.clipboard?.writeText(url).catch(() => {});
                showToast('Shareable build link copied');
              }}
              aria-label="Copy shareable build link"
              className="wf-btn wf-btn-secondary h-8 px-2.5"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              Share
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="text-xs text-[#9ed4b0] bg-[#101c15] border border-[#2f5a3e] px-3 py-2 rounded-[2px]">
          {toast}
        </div>
      )}

      {/* Arsenal Modding Grid (8 Slots) */}
      {activeBuild && bd && (
        <section className="arsenal-panel rounded-[2px] p-4 space-y-4">
          <div className="space-y-3 pb-3 border-b border-[#1e2631]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-xl font-bold text-[#eaeff4] tracking-wide">
                    {activeBuild.name}
                  </h2>
                  {isEditedBuild && (
                    <button
                      type="button"
                      onClick={onOptimize}
                      className="wf-btn wf-btn-secondary h-6 px-2 text-[10px]"
                    >
                      <RotateCcw className="w-2.5 h-2.5 text-[#76afc2]" aria-hidden="true" />
                      Re-optimize
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#8c9aab] mt-0.5 max-w-3xl">
                  {activeBuild.explanation}
                </p>
              </div>
              <div className="flex items-center gap-3.5 text-xs font-mono tabular-nums shrink-0">
                <div>
                  <span className="text-[#728294] mr-1">Drain</span>
                  <span className={`font-semibold ${activeBuild.totalCapacityUsed > activeBuild.capacityLimit ? 'text-[#d99aa1]' : 'text-[#e2e8ee]'}`}>
                    {activeBuild.totalCapacityUsed}/{activeBuild.capacityLimit}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[#2b3440]">|</span>
                <div>
                  <span className="text-[#728294] mr-1">Remaining</span>
                  <span className="text-[#8ab8c9] font-semibold">
                    {activeBuild.capacityLimit - activeBuild.totalCapacityUsed}
                  </span>
                </div>
                <span aria-hidden="true" className="text-[#2b3440]">|</span>
                <div>
                  <span className="text-[#728294] mr-1">Forma</span>
                  <span className="text-[#cfb376] font-semibold">
                    {activeBuild.formaRequired}
                    {(activeBuild.umbraFormaRequired ?? 0) > 0
                      ? ` (${activeBuild.umbraFormaRequired} Umbra)`
                      : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Authentic Arsenal Capacity Meter + Polarity Plan Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px] h-1.5 arsenal-meter-track rounded-[1px] overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    activeBuild.totalCapacityUsed > activeBuild.capacityLimit
                      ? 'bg-[#b3545e]'
                      : 'bg-gradient-to-r from-[#2e677a] via-[#5d96a8] to-[#b89b5e]'
                  }`}
                  style={{
                    width: `${Math.min(100, (activeBuild.totalCapacityUsed / Math.max(1, activeBuild.capacityLimit)) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-[#728294]" aria-label="Assigned slot polarities">
                <span className="mr-0.5 font-mono uppercase">Polarities</span>
                {activeBuild.slots.slice(0, 8).map((s) => (
                  <span
                    key={s.slotIndex}
                    title={`Slot ${s.slotIndex + 1}: ${s.assignedPolarity ?? 'Neutral'}`}
                    className={`w-5 h-5 inline-flex items-center justify-center rounded-[2px] border ${
                      s.assignedPolarity
                        ? 'bg-[#111921] border-[#3d5c6b] text-[#74bf8c]'
                        : 'bg-[#090c11] border-[#1f2733] text-[#536170]'
                    }`}
                  >
                    {s.assignedPolarity ? (
                      <PolarityIcon polarity={s.assignedPolarity} className="w-3 h-3" />
                    ) : (
                      <span className="font-mono text-[9px]">–</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {dpsDeltaVsTop !== null && (
              <div className="px-3 py-1.5 rounded-[2px] border border-[#242e3b] bg-[#0a0d12] text-[11px] font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
                <span className="font-sans text-[#8c9aab]">
                  Edited build vs #1 Optimized ({formatCompactNumber(referenceBuild.breakdown.totalEffectiveDps)} DPS)
                </span>
                <span className={dpsDeltaVsTop >= 0 ? 'text-[#74bf8c] font-semibold' : 'text-[#d99aa1] font-semibold'}>
                  {dpsDeltaVsTop >= 0 ? '+' : ''}
                  {dpsDeltaVsTop.toFixed(1)}% Effective DPS
                </span>
              </div>
            )}
          </div>

          {/* 4 x 2 Mod Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" data-testid="arsenal-mod-grid">
            {activeBuild.slots.slice(0, 8).map((slot) => (
              <ArsenalModCard
                key={`${slot.slotIndex}-${slot.mod?.id ?? slot.riven?.id ?? 'empty'}`}
                slot={slot}
                onSelect={(idx) => {
                  if (slot.isRiven) onOpenRivenEditor();
                  else setSwapSlotIndex(idx);
                }}
                onRankChange={!slot.isRiven && slot.mod ? handleRankChange : undefined}
                onRemove={!slot.isRiven && slot.mod ? handleRemoveMod : undefined}
              />
            ))}
          </div>

          {/* Why These Mods Were Selected + Synergies */}
          <div className="pt-2 border-t border-[#1c232d] space-y-1.5 text-xs">
            <div className="font-medium text-[#cbd5df]">Why these mods</div>
            <p className="text-[#95a3b3] leading-relaxed max-w-4xl">
              {activeBuild.explanation}
            </p>
            {activeBuild.synergies.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8ab8c9] pt-0.5">
                {activeBuild.synergies.map((syn, i) => (
                  <span key={i}>
                    {i > 0 && <span className="mr-3 text-[#394554]" aria-hidden="true">·</span>}
                    {syn}
                  </span>
                ))}
              </div>
            )}
            <p className="text-[11px] text-[#728294] leading-snug pt-0.5">
              Strongest configuration found within the supported mod search space for{' '}
              <span className="text-[#9eacbc]">{enemy.name} (Lv {sim.enemyLevel}{sim.steelPath ? ' SP' : ''})</span>{' '}
              under the active build goal and scenario assumptions — rankings shift with enemy armor, shields, and playstyle.
            </p>
          </div>
        </section>
      )}

      {/* Riven vs No-Riven Contribution Summary (shown directly beneath the 8-mod loadout) */}
      {activeRiven && activeBuild && bd && noRivenBaseline && (
        <section
          aria-label="Riven contribution comparison"
          className="arsenal-panel rounded-[2px] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 space-y-1">
              <div className="text-[11px] font-medium text-[#8c9aab]">
                {activeRiven.source === 'preset' || activeRiven.source === 'hypothetical'
                  ? 'Example Riven vs. No Riven Baseline'
                  : 'Your Riven vs. No Riven Baseline'}
              </div>
              {(() => {
                const baseDps = Math.max(1, noRivenBaseline.breakdown.totalEffectiveDps);
                const deltaPct = ((bd.totalEffectiveDps - baseDps) / baseDps) * 100;
                const isGain = deltaPct >= 0;
                return (
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className={`font-mono text-2xl font-bold tabular-nums ${isGain ? 'text-[#74bf8c]' : 'text-[#d99aa1]'}`}>
                      {isGain ? '+' : ''}{deltaPct.toFixed(1)}% DPS
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#8c9aab]">
                      {formatCompactNumber(bd.totalEffectiveDps)} vs {formatCompactNumber(noRivenBaseline.breakdown.totalEffectiveDps)} without Riven
                    </span>
                  </div>
                );
              })()}
            </div>
            <div className="md:col-span-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono tabular-nums">
              <div>
                <span className="text-[#728294] font-sans mr-1">Crit Chance</span>
                <span className="text-[#e5e9ee]">{(bd.critChance * 100).toFixed(1)}%</span>
                <span className="text-[#687382] ml-1">(vs {(noRivenBaseline.breakdown.critChance * 100).toFixed(1)}%)</span>
              </div>
              <div>
                <span className="text-[#728294] font-sans mr-1">Crit Mult</span>
                <span className="text-[#e5e9ee]">{bd.critMultiplier.toFixed(2)}×</span>
                <span className="text-[#687382] ml-1">(vs {noRivenBaseline.breakdown.critMultiplier.toFixed(2)}×)</span>
              </div>
              <div>
                <span className="text-[#728294] font-sans mr-1">Reload</span>
                <span className="text-[#e5e9ee]">{bd.reload.toFixed(2)}s</span>
                <span className="text-[#687382] ml-1">(vs {noRivenBaseline.breakdown.reload.toFixed(2)}s)</span>
              </div>
              <div>
                <span className="text-[#728294] font-sans mr-1">Forma</span>
                <span className="text-[#cfb376]">{activeBuild.formaRequired}</span>
                <span className="text-[#687382] ml-1">(vs {noRivenBaseline.formaRequired})</span>
              </div>
            </div>
          </div>

          {rivenImpact && (
            <details className="rounded-[2px] border border-[#1d2b3a] bg-[#090f17] px-3 py-2 text-[11px]">
              <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-[#b9c7d6] font-medium select-none">
                <span>
                  Detailed Riven Impact
                  {rivenImpact.bestReplacedModName ? ` · Replaces ${rivenImpact.bestReplacedModName}` : ''}
                </span>
                <span className="text-[10px] text-[#76afc2] font-mono">
                  {weaponExtProfile.profileClass} · {weaponExtProfile.gunCoMode}
                </span>
              </summary>
              <div className="mt-2 pt-2 border-t border-[#182230] grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[#9cb3cc]">
                <div className="space-y-1">
                  <div>
                    <span className="text-[#d8e0e8] font-medium">Best single-slot replacement:</span>{' '}
                    {rivenImpact.bestReplacedModName
                      ? `${rivenImpact.bestReplacedModName} (${rivenImpact.replacedModGainPercent >= 0 ? '+' : ''}${rivenImpact.replacedModGainPercent.toFixed(1)}% score)`
                      : 'None'}
                  </div>
                  <div>
                    <span className="text-[#d8e0e8] font-medium">Negative impact:</span>{' '}
                    {rivenImpact.negativeImpactNote}
                  </div>
                  {rivenImpact.buildCompositionChanged && (
                    <div>
                      <span className="text-[#d8e0e8] font-medium">Loadout shift vs No-Riven:</span>{' '}
                      {rivenImpact.addedModsVsNoRiven.length > 0 && `Added ${rivenImpact.addedModsVsNoRiven.join(', ')}`}
                      {rivenImpact.addedModsVsNoRiven.length > 0 && rivenImpact.droppedModsVsNoRiven.length > 0 && ' · '}
                      {rivenImpact.droppedModsVsNoRiven.length > 0 && `Dropped ${rivenImpact.droppedModsVsNoRiven.join(', ')}`}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  {rivenImpact.diminishingReturns.length > 0 ? (
                    rivenImpact.diminishingReturns.map((note, idx) => (
                      <div key={idx} className="text-[#fbbf24]">
                        • {note}
                      </div>
                    ))
                  ) : (
                    <div className="text-[#8ea4bc]">
                      No major diminishing-return conflicts detected on the equipped slots.
                    </div>
                  )}
                </div>
              </div>
            </details>
          )}
        </section>
      )}

      {/* Collapsible Enemy & Combat Conditions (collapsed by default for fast practical workflow) */}
      <details className="arsenal-panel rounded-[2px] overflow-hidden group">
        <summary className="cursor-pointer px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#131922] transition-colors list-none">
          <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#e2e8ee]">
            <SlidersHorizontal className="w-4 h-4 text-[#76afc2]" aria-hidden="true" />
            Advanced Simulation &amp; Combat Scenario
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[#8c9aab]">
            {enemy.name} Lv {sim.enemyLevel}{sim.steelPath ? ' SP' : ''} · {sim.includeConditionals ? 'Max Stacks' : 'Unstacked'} ·{' '}
            {sim.heatStripEnabled ? `Heat ${sim.heatStripMode === 'timed' ? `${(sim.heatProcTimeSeconds ?? 2).toFixed(1)}s` : 'Max'}` : 'No Heat'}
          </span>
        </summary>
        <div className="p-4 pt-3 border-t border-[#1e2631] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-6">
              <label htmlFor="opt-enemy" className="block text-[11px] text-[#8c9aab] mb-1">
                Target Enemy (Lv {sim.enemyLevel}{sim.steelPath ? ' SP' : ''})
              </label>
              <select
                id="opt-enemy"
                value={sim.enemyId}
                onChange={(e) => onSimChange({ enemyId: e.target.value })}
                className="wf-input w-full h-9 px-2.5 text-xs"
              >
                {enemies.map((en) => (
                  <option key={en.id} value={en.id}>
                    {en.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="opt-level" className="block text-[11px] text-[#8c9aab] mb-1">
                Enemy Level
              </label>
              <input
                id="opt-level"
                type="number"
                min={1}
                max={9999}
                value={sim.enemyLevel}
                onChange={(e) => onSimChange({ enemyLevel: Math.max(1, Math.min(9999, Number(e.target.value) || 1)) })}
                className="wf-input w-full h-9 px-2.5 font-mono text-xs tabular-nums"
              />
            </div>
            <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pb-1.5">
              <label className="inline-flex items-center gap-1.5 text-xs text-[#9eacbc] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sim.steelPath}
                  onChange={(e) => onSimChange({ steelPath: e.target.checked })}
                  className="accent-[#4c8699]"
                />
                Steel Path
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#9eacbc] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sim.includeConditionals}
                  onChange={(e) => onSimChange({ includeConditionals: e.target.checked })}
                  className="accent-[#4c8699]"
                />
                Max Stacks
              </label>
            </div>
          </div>

          {activeObjectiveMeta && (
            <p className="text-[11px] text-[#7e98b3] leading-snug">
              {activeObjectiveMeta.applicable
                ? activeObjectiveMeta.unavailableReason || activeObjectiveMeta.assumptionsNote
                : activeObjectiveMeta.unavailableReason}
            </p>
          )}

          <CombatScenarioControls
            weapon={weapon}
            enemy={enemy}
            sim={sim}
            breakdown={bd}
            onSimChange={onSimChange}
            compact
          />
        </div>
      </details>

      {/* Telemetry KPI Strip & Base vs Optimized Comparison */}
      {bd && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Primary DPS Summary + Base vs Optimized Table */}
          <div className="lg:col-span-7 arsenal-panel rounded-[2px] p-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[#1e2631]">
              <div>
                <div className="text-[11px] text-[#8c9aab]">Sustained + DoT Est. DPS</div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#8ab8c9] mt-0.5">
                  {formatCompactNumber(bd.totalEffectiveDps)}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-[#728294] mt-0.5">
                  Ramp Avg ({bd.combatDurationSeconds}s): {formatCompactNumber(bd.sustainedRampDpsEffective + bd.statusDotDpsEffective)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8c9aab]">Burst Direct DPS</div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#e2e8ee] mt-0.5">
                  {formatCompactNumber(bd.burstDpsEffective)}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-[#728294] mt-0.5">
                  Sust. Direct: {formatCompactNumber(bd.sustainedDpsEffective)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8c9aab]">Status DoT Est. (Eq.)</div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#cfb376] mt-0.5">
                  {formatCompactNumber(bd.statusDotDpsEffective)}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-[#728294] mt-0.5">
                  Separate from direct hits
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8c9aab]">Est. Time to Kill</div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#74bf8c] mt-0.5">
                  {bd.estimatedTtkSeconds < 0.05 ? '<0.05s' : `${bd.estimatedTtkSeconds.toFixed(2)}s`}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-[#728294] mt-0.5">
                  {bd.heatStripEnabled ? `Heat ${Math.round(bd.heatStripPercent * 100)}% @ ${bd.heatStripMode === 'timed' ? `${bd.heatProcTimeSeconds.toFixed(1)}s` : 'Max'}` : 'No Heat strip'}
                </div>
              </div>
            </div>

            {bd.caveats && bd.caveats.length > 0 && (
              <details className="bg-[#0a0d12] border border-[#222831] rounded-[2px] px-3 py-2 text-[11px]">
                <summary className="cursor-pointer text-[#9aa6b4] hover:text-[#e5e9ee] font-medium">
                  Calculation Assumptions & Caveats ({bd.caveats.length})
                </summary>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[#8c9aab] leading-relaxed">
                  {bd.caveats.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                  <li>
                    Rankings use a composite Objective Score (not raw DPS) when objectives weight crit, status, or burst targets.
                  </li>
                </ul>
              </details>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                    <th className="py-2 font-medium">Weapon Stat</th>
                    <th className="py-2 font-medium text-right">Base</th>
                    <th className="py-2 font-medium text-right">Optimized</th>
                    <th className="py-2 font-medium text-right">Multiplier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#152333] font-mono tabular-nums">
                  <CompareRow
                    label="Direct Hit (Effective)"
                    base={Math.round(bd.baseDamagePerShot).toLocaleString()}
                    opt={Math.round(bd.singleShotEffective).toLocaleString()}
                    mult={`${(bd.damagePerShot / Math.max(1, bd.baseDamagePerShot)).toFixed(1)}× raw`}
                  />
                  <CompareRow
                    label="Critical Chance"
                    base={`${(weapon.critChance * 100).toFixed(1)}%`}
                    opt={`${(bd.critChance * 100).toFixed(1)}%`}
                    mult={`${bd.avgCritMultiplier.toFixed(2)}× avg`}
                  />
                  <CompareRow
                    label="Critical Multiplier"
                    base={`${weapon.critMultiplier.toFixed(2)}×`}
                    opt={`${bd.critMultiplier.toFixed(2)}×`}
                    mult={`${(bd.critMultiplier / Math.max(1, weapon.critMultiplier)).toFixed(2)}×`}
                  />
                  <CompareRow
                    label={`Hit Location (${bd.hitLocationLabel})`}
                    base={`${(enemy.weakpointType === 'non_head' ? enemy.nonHeadWeakpointMult ?? enemy.weakpointMult : enemy.headshotMult ?? enemy.weakpointMult).toFixed(1)}× wp`}
                    opt={`${bd.appliedLocationalMult.toFixed(2)}×`}
                    mult={bd.critHeadshotBonusMult > 1 ? 'incl. 2× crit-HS' : bd.isRadialExcluded ? 'AoE excl.' : '1.0×'}
                  />
                  <CompareRow
                    label="Status / Pellet"
                    base={`${(weapon.statusChance * 100).toFixed(1)}%`}
                    opt={`${(bd.statusChancePerPellet * 100).toFixed(1)}%`}
                    mult={`${(bd.statusChancePerPellet / Math.max(0.01, weapon.statusChance)).toFixed(2)}×`}
                  />
                  <CompareRow
                    label="Multishot"
                    base={`${weapon.multishot.toFixed(1)}`}
                    opt={`${bd.multishot.toFixed(2)}`}
                    mult={`${(bd.multishot / Math.max(0.1, weapon.multishot)).toFixed(2)}×`}
                  />
                  <CompareRow
                    label={weapon.category === 'Melee' ? 'Attack Speed' : 'Fire Rate'}
                    base={`${weapon.fireRate.toFixed(2)}`}
                    opt={`${bd.fireRate.toFixed(2)}`}
                    mult={`${(bd.fireRate / Math.max(0.1, weapon.fireRate)).toFixed(2)}×`}
                  />
                  <CompareRow
                    label="Heat / Other Armor Strip"
                    base={`${bd.armorBeforeStrip.toLocaleString()}`}
                    opt={`${bd.enemyArmorFinal.toLocaleString()}`}
                    mult={`${Math.round(bd.heatStripPercent * 100)}% Heat · ${Math.round(bd.otherStripPercent * 100)}% Other`}
                  />
                  <CompareRow
                    label="Remaining Armor DR"
                    base={`${bd.armorBeforeStrip > 0 ? ((bd.armorBeforeStrip / (bd.armorBeforeStrip + 300)) * 100).toFixed(1) : '0.0'}%`}
                    opt={`${(bd.enemyArmorDR * 100).toFixed(1)}%`}
                    mult={`−${Math.round(bd.totalStripPercent * 100)}% stripped`}
                  />
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Elemental Distribution & Crit Tier Breakdown */}
          <div className="lg:col-span-5 arsenal-panel rounded-sm p-4 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#e6eef7]">
              Elemental Distribution & Status Weight
            </h3>
            <div className="space-y-2.5">
              {bd.elementalDistribution.map((entry) => (
                <div key={entry.element} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium" style={{ color: getElementColor(entry.element) }}>
                      {entry.element}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#cbd5e1]">
                      {(entry.share * 100).toFixed(1)}% · {entry.procsPerShot.toFixed(2)} procs/shot
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#09111b] rounded-sm overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.max(2, entry.share * 100)}%`,
                        backgroundColor: getElementColor(entry.element),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#1b2c40]">
              <h4 className="text-xs font-semibold text-[#cbd5e1] mb-2">
                Critical Tier Breakdown (avg {bd.avgCritMultiplier.toFixed(2)}×)
              </h4>
              <div className="space-y-1.5 text-xs font-mono tabular-nums">
                {bd.critTiers.map((tier) => (
                  <div key={tier.tier} className="flex items-center justify-between text-[#a9bdd1]">
                    <span>{tier.label}</span>
                    <span>
                      {(tier.probability * 100).toFixed(1)}% · {tier.multiplier.toFixed(2)}×
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Expandable Formula Breakdown & Calculation Log */}
      {bd && (
        <section className="arsenal-panel rounded-[2px] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowFormulas((v) => !v)}
            aria-expanded={showFormulas}
            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-[#131922] transition-colors cursor-pointer"
          >
            <span className="font-display text-lg font-semibold text-[#e2e8ee]">
              Damage Formulas & Calculation Log (Theoretical Pre-Attenuation)
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#728294] transition-transform ${showFormulas ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showFormulas && (
            <div className="p-4 pt-2 border-t border-[#1e2631] grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 space-y-2">
                {bd.formulas.map((f, i) => (
                  <div key={i} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5 border-b border-[#19202a] last:border-0 text-xs">
                    <div>
                      <span className="font-medium text-[#d8e0e8]">{f.label}:</span>{' '}
                      <span className="font-mono text-[#8c9aab]">{f.formula}</span>
                      {f.note && <span className="block text-[11px] text-[#728294] mt-0.5">{f.note}</span>}
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-[#8ab8c9] whitespace-nowrap">
                      {f.value}
                    </span>
                  </div>
                ))}
              </div>
              <div className="lg:col-span-4 space-y-2 text-[11px] text-[#95a3b3]">
                <div className="font-semibold text-[#cbd4de] text-xs">Step Log</div>
                <ul className="space-y-1 list-disc list-inside">
                  {bd.calculationLog.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
                {bd.caveats.length > 0 && (
                  <div className="pt-2 border-t border-[#1e2631] space-y-1 text-[#d4ba7a]">
                    {bd.caveats.map((c, i) => (
                      <div key={i}>{c}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Mod Swap Dialog — Authentic Equipment Selection Interface */}
      {swapSlotIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Swap mod in slot ${swapSlotIndex + 1}`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSwapSlotIndex(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[82vh] bg-[#0b0e13] border border-[#2c3645] rounded-[2px] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#10151d] border-b border-[#222b37] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold tracking-wide text-[#eaeff4]">
                  Select Mod for Slot {swapSlotIndex + 1}
                </h2>
                <p className="text-xs text-[#8c9aab]">
                  Compatible with {weapon.name} · {weapon.modClass}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapSlotIndex(null)}
                aria-label="Close mod picker"
                className="wf-btn wf-btn-ghost p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {(() => {
              const currentSlot = activeBuild?.slots.find((s) => s.slotIndex === swapSlotIndex);
              if (!currentSlot?.mod) return null;
              const currentRank = currentSlot.rank ?? currentSlot.mod.maxRank;
              return (
                <div className="px-4 py-2.5 bg-[#090c11] border-b border-[#222b37] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ModArtwork mod={currentSlot.mod} variant="thumb" className="w-10 h-10 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#eaeff4] truncate">
                        Equipped: {currentSlot.mod.name}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[#8c9aab]">
                        Rank {currentRank}/{currentSlot.mod.maxRank} · Drain {currentSlot.effectiveDrain}
                      </div>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#cbd4de]">
                    <span className="font-mono text-[11px] text-[#8ab8c9]">R{currentRank}</span>
                    <input
                      type="range"
                      min={0}
                      max={currentSlot.mod.maxRank}
                      step={1}
                      value={currentRank}
                      onChange={(e) => handleRankChange(swapSlotIndex, Number(e.target.value))}
                      aria-label={`Adjust ${currentSlot.mod.name} rank`}
                      className="w-32 accent-[#5a94a8] cursor-pointer"
                    />
                  </label>
                </div>
              );
            })()}
            <div className="p-3 border-b border-[#1f2733] bg-[#0a0d12]">
              <input
                type="text"
                autoFocus
                value={modFilter}
                onChange={(e) => setModFilter(e.target.value)}
                placeholder="Filter compatible mods..."
                aria-label="Filter compatible mods"
                className="wf-input w-full h-9 px-3 text-xs"
              />
            </div>
            <div className="p-3 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
              {compatibleMods.map((mod) => {
                const equipped = activeBuild?.slots.some((s) => s.mod?.id === mod.id);
                return (
                  <ModTooltipTrigger key={mod.id} mod={mod} rank={mod.maxRank}>
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => handleSwapMod(swapSlotIndex, mod)}
                      className={`w-full text-left p-2.5 border rounded-[2px] transition-colors flex items-start gap-2.5 focus-visible:outline-2 focus-visible:outline-[#76afc2] ${
                        equipped
                          ? 'opacity-40 border-[#1e2631] bg-[#090c11] cursor-not-allowed'
                          : 'border-[#232c38] bg-[#10151c] hover:border-[#4b697a] hover:bg-[#151d26] cursor-pointer'
                      }`}
                    >
                      <ModArtwork mod={mod} variant="thumb" className="w-11 h-11 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[15px] font-semibold text-[#eaeff4] truncate">
                            {mod.name}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-[#8c9aab] shrink-0">
                            <PolarityIcon polarity={mod.polarity} className="w-3 h-3 text-[#8ab8c9]" />
                            {getModDrainAtRank(mod, mod.maxRank)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#95a3b3] mt-0.5 line-clamp-2">{mod.description}</p>
                      </div>
                    </button>
                  </ModTooltipTrigger>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Searchable Arsenal Weapon Selector Modal */}
      {pickerOpen && (
        <WeaponPickerModal
          weapons={weapons}
          selectedWeaponId={weapon.id}
          onSelect={onWeaponChange}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

function CompareRow({
  label,
  base,
  opt,
  mult,
}: {
  label: string;
  base: string;
  opt: string;
  mult: string;
}) {
  return (
    <tr>
      <td className="py-2 font-sans text-[#c7d1db]">{label}</td>
      <td className="py-2 text-right text-[#8c9aab]">{base}</td>
      <td className="py-2 text-right text-[#eaeff4] font-medium">{opt}</td>
      <td className="py-2 text-right text-[#8ab8c9]">{mult}</td>
    </tr>
  );
}

export function formatCompactNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return Math.round(val).toLocaleString();
}
