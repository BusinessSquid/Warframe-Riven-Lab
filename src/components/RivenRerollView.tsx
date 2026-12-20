import { useMemo, useState } from 'react';
import {
  formatRivenStat,
  getApplicableNegativeStats,
  getApplicablePositiveStats,
  getExpectedRivenRange,
  RIVEN_STAT_META,
} from '../data/rivenPools';
import { optimizeBuilds } from '../engine/optimizer';
import { createSyntheticRiven } from '../engine/rivenEngine';
import type {
  Enemy,
  OptimizationObjective,
  Riven,
  RivenStatKey,
  SimulationConfig,
  Weapon,
  WeaponRivenProfile,
} from '../types/warframe';
import { DispositionPips } from './ArsenalIcons';
import { formatCompactNumber } from './WeaponOptimizerView';

export function RivenRerollView({
  weapon,
  enemy,
  sim,
  objective,
  currentRiven,
  profile,
  onApplyRivenToOptimizer,
  onSendToComparison,
}: {
  weapon: Weapon;
  enemy: Enemy;
  sim: SimulationConfig;
  objective: OptimizationObjective;
  currentRiven: Riven | null;
  profile: WeaponRivenProfile;
  onApplyRivenToOptimizer: (riven: Riven) => void;
  onSendToComparison?: (hypotheticalRiven: Riven) => void;
}) {
  const posPool = getApplicablePositiveStats(weapon.modClass);
  const negPool = getApplicableNegativeStats(weapon.modClass);

  const [hypoStats, setHypoStats] = useState<RivenStatKey[]>(() =>
    profile.topCombos[0]?.positives ?? posPool.slice(0, 3)
  );
  const [hypoNeg, setHypoNeg] = useState<RivenStatKey | 'none'>(() =>
    profile.topCombos[0]?.suggestedNegative ?? 'zoom'
  );

  const currentBest = useMemo(() => {
    return optimizeBuilds(weapon, currentRiven, enemy, sim, objective, true)[0];
  }, [weapon, currentRiven, enemy, sim, objective]);

  const hypoRiven = useMemo(() => {
    return createSyntheticRiven(
      weapon,
      hypoStats.filter(Boolean),
      hypoNeg === 'none' ? null : hypoNeg,
      'Hypothetical Roll'
    );
  }, [weapon, hypoStats, hypoNeg]);

  const hypoBest = useMemo(() => {
    return optimizeBuilds(weapon, hypoRiven, enemy, sim, objective, true)[0];
  }, [weapon, hypoRiven, enemy, sim, objective]);

  const curDps = currentBest?.breakdown.totalEffectiveDps ?? 0;
  const hypDps = hypoBest?.breakdown.totalEffectiveDps ?? 0;
  const deltaPct = curDps > 0 ? ((hypDps - curDps) / curDps) * 100 : 0;

  const optimalCombo = profile.topCombos[0];
  const optGainVsCurrent =
    optimalCombo && curDps > 0
      ? ((optimalCombo.sustainedDps - curDps) / curDps) * 100
      : 0;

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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1b2c40] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#f1f6fb]">
            Riven Reroll Assistant
          </h1>
          <p className="text-sm text-[#8ea4bc] mt-1">
            Compare your current roll against mathematically stronger combinations and test hypothetical rolls with full 8-mod optimization.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#9cb3cc]">
          <span>{weapon.name}</span>
          <span aria-hidden="true">·</span>
          <DispositionPips pips={weapon.dispositionPips} value={weapon.disposition} />
        </div>
      </div>

      {/* Verdict Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="arsenal-panel rounded-sm p-4">
          <div className="text-xs text-[#8ea4bc]">Current Roll Optimized DPS</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#e6eef7] mt-1">
            {formatCompactNumber(curDps)}
          </div>
          <div className="mt-1.5 text-[11px] text-[#9cb3cc]">
            {currentRiven
              ? currentRiven.positives.map((p) => RIVEN_STAT_META[p.stat].shortLabel).join(' / ')
              : 'No Riven currently equipped'}
          </div>
        </div>
        <div className="arsenal-panel rounded-sm p-4">
          <div className="text-xs text-[#8ea4bc]">Top Recommended Roll DPS</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#8ab8c9] mt-1">
            {formatCompactNumber(optimalCombo?.sustainedDps ?? 0)}
          </div>
          <div className="mt-1.5 text-[11px] text-[#cbd5e1]">
            {optimalCombo?.label ?? '—'}
          </div>
        </div>
        <div className="arsenal-panel rounded-sm p-4">
          <div className="text-xs text-[#8ea4bc]">Upside from Rerolling</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              optGainVsCurrent > 5 ? 'text-[#d4af37]' : 'text-[#4ade80]'
            }`}
          >
            {optGainVsCurrent >= 0 ? '+' : ''}
            {optGainVsCurrent.toFixed(1)}%
          </div>
          <div className="mt-1.5 text-[11px] text-[#9cb3cc]">
            {optGainVsCurrent > 15
              ? 'Strong reroll potential for this objective'
              : optGainVsCurrent > 5
              ? 'Moderate improvement possible'
              : 'Near-ceiling roll — consider keeping'}
          </div>
        </div>
      </div>

      {/* Hypothetical Riven Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 arsenal-panel rounded-sm p-5 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Hypothetical Riven Builder
            </h2>
            <p className="text-xs text-[#8ea4bc] mt-0.5">
              Select 2 or 3 positive stats and an optional negative to calculate expected avg roll values at {weapon.disposition.toFixed(2)} disposition.
            </p>
          </div>

          <div>
            <div className="text-xs font-medium text-[#d8b4fe] mb-2">
              Positive Stats ({hypoStats.length}/3 selected)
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
                    className={`wf-tab px-2.5 py-1.5 text-xs ${selected ? 'wf-tab-active' : ''}`}
                  >
                    {RIVEN_STAT_META[stat].shortLabel} (+{range.avg.toFixed(0)})
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="hypo-neg-select" className="block text-xs font-medium text-[#d99aa1] mb-1.5">
              Negative Stat
            </label>
            <select
              id="hypo-neg-select"
              value={hypoNeg}
              onChange={(e) => setHypoNeg(e.target.value as RivenStatKey | 'none')}
              className="wf-input w-full h-9 px-2.5 text-xs"
            >
              <option value="none">No Negative (0.99× / 0.75× positive multiplier)</option>
              {negPool.map((k) => (
                <option key={k} value={k}>
                  −{RIVEN_STAT_META[k].label}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[#1e2631] font-mono text-xs tabular-nums space-y-1">
            {hypoRiven.positives.map((p, i) => (
              <div key={i} className="text-[#d9cde6]">
                {formatRivenStat(p)}
              </div>
            ))}
            {hypoRiven.negative && (
              <div className="text-[#d99aa1]">{formatRivenStat(hypoRiven.negative)}</div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => onApplyRivenToOptimizer(hypoRiven)}
              className="wf-btn wf-btn-primary flex-1 h-9"
            >
              Load Into Optimizer
            </button>
            {onSendToComparison && (
              <button
                type="button"
                onClick={() => onSendToComparison(hypoRiven)}
                className="wf-btn wf-btn-secondary flex-1 h-9"
              >
                Compare vs Original Roll
              </button>
            )}
          </div>
        </section>

        {/* Hypothetical Optimized Result */}
        <section className="lg:col-span-6 arsenal-panel rounded-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1e3148] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Optimized Build Performance
            </h2>
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                deltaPct >= 0 ? 'text-[#4ade80]' : 'text-[#f87171]'
              }`}
            >
              {deltaPct >= 0 ? '+' : ''}
              {deltaPct.toFixed(1)}% vs Current
            </span>
          </div>

          {hypoBest && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                <div>
                  <div className="text-[11px] font-sans text-[#8ea4bc]">Total DPS</div>
                  <div className="text-lg font-semibold text-[#8ab8c9]">
                    {formatCompactNumber(hypoBest.breakdown.totalEffectiveDps)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-sans text-[#8ea4bc]">Burst DPS</div>
                  <div className="text-lg font-semibold text-[#e6eef7]">
                    {formatCompactNumber(hypoBest.breakdown.burstDpsEffective)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-sans text-[#8ea4bc]">Crit / Mult</div>
                  <div className="text-lg font-semibold text-[#e2c567]">
                    {(hypoBest.breakdown.critChance * 100).toFixed(0)}% / {hypoBest.breakdown.critMultiplier.toFixed(1)}×
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#cbd5e1] mb-2">
                  Optimal 8-Mod Loadout Generated
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {hypoBest.slots.map((s) => (
                    <div
                      key={s.slotIndex}
                      className={`px-2.5 py-1.5 rounded-[2px] border truncate ${
                        s.isRiven
                          ? 'bg-[#17131e] border-[#5f4778] text-[#d9cde6]'
                          : 'bg-[#090c11] border-[#222b37] text-[#dce4ec]'
                      }`}
                    >
                      {s.isRiven ? 'Riven (Locked)' : s.mod?.name}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
