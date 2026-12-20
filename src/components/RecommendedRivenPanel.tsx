import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { formatRivenStat } from '../data/rivenPools';
import type {
  OptimizationObjective,
  Riven,
  RivenComboRecommendation,
  RivenRecommendationEntry,
  Weapon,
  WeaponRivenProfile,
} from '../types/warframe';
import { DispositionPips } from './ArsenalIcons';
import { WeaponArtwork } from './WeaponArtwork';

const OBJECTIVE_OPTIONS: Array<{ value: OptimizationObjective; label: string }> = [
  { value: 'steel_path', label: 'Steel Path' },
  { value: 'boss_damage', label: 'Boss Damage' },
  { value: 'max_crit', label: 'Max Critical' },
  { value: 'sustained_dps', label: 'Sustained DPS' },
  { value: 'burst_dps', label: 'Burst DPS' },
  { value: 'status_output', label: 'Status Output' },
  { value: 'general_purpose', label: 'General Purpose' },
];

export function RecommendedRivenPanel({
  weapon,
  profile,
  objective,
  onObjectiveChange,
  onTestCombo,
  onOpenFullView,
}: {
  weapon: Weapon;
  profile: WeaponRivenProfile;
  objective: OptimizationObjective;
  onObjectiveChange: (obj: OptimizationObjective) => void;
  onTestCombo: (comboRiven: Riven) => void;
  onOpenFullView?: () => void;
}) {
  const [selectedStat, setSelectedStat] = useState<RivenRecommendationEntry | null>(null);
  const [selectedCombo, setSelectedCombo] = useState<RivenComboRecommendation | null>(null);

  const top3 = profile.rankedPositives.slice(0, 3);
  const alternatives = profile.rankedPositives.slice(3, 6);
  const lowValue = profile.rankedPositives.slice(-2);
  const bestNegatives = profile.rankedNegatives.slice(0, 4);
  const avoidNegatives = profile.rankedNegatives.slice(-3).reverse();

  return (
    <aside
      aria-label="Recommended Riven Stats"
      className="arsenal-panel rounded-sm flex flex-col overflow-hidden h-full"
    >
      {/* Header */}
      <div className="p-4 border-b border-[#1e2631]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-[#eaeff4] leading-tight">
              Recommended Riven Stats
            </h2>
            <div className="text-[10px] text-[#cfb376] mt-0.5">
              Theoretical reference · not your Riven
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-[#8c9aab]">
              <span className="truncate max-w-[165px]">{weapon.name}</span>
              <span aria-hidden="true" className="text-[#3e4a59]">·</span>
              <DispositionPips pips={weapon.dispositionPips} value={weapon.disposition} />
            </div>
          </div>
          {onOpenFullView && (
            <button
              type="button"
              onClick={onOpenFullView}
              className="wf-btn wf-btn-ghost px-1.5 py-1 text-[11px]"
            >
              Expand
            </button>
          )}
        </div>

        <div className="mt-3">
          <WeaponArtwork weapon={weapon} size="sm" />
        </div>

        <div className="mt-3">
          <label htmlFor="side-panel-objective" className="block text-[11px] text-[#8c9aab] mb-1">
            Evaluation Objective
          </label>
          <select
            id="side-panel-objective"
            value={objective}
            onChange={(e) => onObjectiveChange(e.target.value as OptimizationObjective)}
            className="wf-input w-full h-9 px-2.5 text-xs"
          >
            {OBJECTIVE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <p className="mt-2.5 text-[11px] leading-relaxed text-[#8c9aab]">
          {profile.archetypeNote}
        </p>
      </div>

      {/* Scrollable analysis content */}
      <div className="p-4 space-y-5 overflow-y-auto flex-1">
        {/* Top Combinations */}
        <section>
          <h3 className="text-xs font-semibold text-[#cbd5e1] tracking-wide mb-2">
            Strongest Synergy Combos
          </h3>
          <div className="space-y-1.5">
            {profile.topCombos.slice(0, 3).map((combo, idx) => {
              const isSelected = selectedCombo?.id === combo.id;
              return (
                <div
                  key={combo.id}
                  className={`border rounded-[2px] transition-colors ${
                    isSelected
                      ? 'bg-[#141720] border-[#59476b]'
                      : 'bg-[#0a0d12] border-[#1f2733] hover:border-[#344254]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCombo(isSelected ? null : combo)}
                    className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#76afc2]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#e2e8ee] truncate">
                        {idx + 1}. {combo.label}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[#8c9aab] mt-0.5">
                        +{combo.gainOverNoRivenPercent.toFixed(1)}% vs no Riven <span className="font-sans text-[10px] text-[#6d7a88]">(theoretical est.)</span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-3.5 h-3.5 text-[#697787] shrink-0 transition-transform ${
                        isSelected ? 'rotate-90 text-[#bea3d8]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isSelected && (
                    <div className="px-3 pb-2.5 pt-1.5 border-t border-[#262130] space-y-2">
                      <div className="font-mono text-[11px] tabular-nums space-y-0.5 text-[#d9cde6]">
                        {combo.positiveValues.map((pv, i) => (
                          <div key={i}>{formatRivenStat(pv)}</div>
                        ))}
                        <div className="text-[#d99aa1]">{formatRivenStat(combo.negativeValue)}</div>
                      </div>
                      <p className="text-[11px] text-[#8c9aab] leading-snug">{combo.explanation}</p>
                      <button
                        type="button"
                        onClick={() =>
                          onTestCombo({
                            id: `test-${combo.id}`,
                            label: combo.label,
                            weaponId: weapon.id,
                            weaponName: weapon.name,
                            rivenName: `${weapon.name.split(' ')[0]} ${combo.label}`,
                            polarity: 'Madurai',
                            rank: 8,
                            maxRank: 8,
                            drain: 18,
                            masteryRank: 16,
                            rerolls: 0,
                            positives: combo.positiveValues,
                            negative: combo.negativeValue,
                            confirmed: true,
                            source: 'hypothetical',
                          })
                        }
                        className="wf-btn wf-btn-secondary w-full h-8"
                      >
                        Load & Optimize This Roll
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Ranked Positive Stats */}
        <section>
          <h3 className="text-xs font-semibold text-[#cbd5e1] tracking-wide mb-2">
            Ranked Positive Stats
          </h3>
          <div className="divide-y divide-[#1a2c40] border-t border-b border-[#1a2c40]">
            {top3.map((entry) => (
              <button
                key={entry.stat}
                type="button"
                onClick={() => setSelectedStat(selectedStat?.stat === entry.stat ? null : entry)}
                className="w-full text-left py-2 flex items-center justify-between gap-2 hover:bg-[#111e2d] px-1 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#e6eef7] font-medium truncate">
                    #{entry.rank} {entry.label}
                  </div>
                  <div className="text-[11px] text-[#7e98b3] font-mono tabular-nums">
                    avg +{entry.simulatedValue.toFixed(1)}
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#8ab8c9] whitespace-nowrap">
                  {entry.deltaPercent >= 0 ? '+' : ''}
                  {entry.deltaPercent.toFixed(1)}%
                </span>
              </button>
            ))}
          </div>

          {selectedStat && (
            <div className="mt-2 p-2.5 bg-[#09121e] border border-[#24405f] rounded-sm text-[11px] text-[#b4c8dc] leading-relaxed">
              <div className="font-medium text-[#e6eef7] mb-0.5">
                {selectedStat.label} · {selectedStat.grade}
              </div>
              {selectedStat.reason}
            </div>
          )}

          <div className="mt-3 text-[11px] text-[#8ea4bc] space-y-1">
            <div>
              <span className="text-[#cbd5e1]">Strong alternatives:</span>{' '}
              {alternatives
                .map((a) => `${a.label} (${a.deltaPercent >= 0 ? '+' : ''}${a.deltaPercent.toFixed(0)}%)`)
                .join(' · ')}
            </div>
            <div>
              <span className="text-[#cbd5e1]">Low value:</span>{' '}
              {lowValue.map((a) => a.label).join(' · ')}
            </div>
          </div>
        </section>

        {/* Negative Stat Analysis */}
        <section>
          <h3 className="text-xs font-semibold text-[#cbd5e1] tracking-wide mb-2">
            Negative Stat Impact
          </h3>
          <div className="space-y-1">
            <div className="text-[11px] text-[#8ea4bc] mb-1">Desirable / Harmless</div>
            {bestNegatives.map((neg) => (
              <button
                key={neg.stat}
                type="button"
                onClick={() => setSelectedStat(selectedStat?.stat === neg.stat ? null : neg)}
                className="w-full text-left flex items-center justify-between py-1 px-1.5 hover:bg-[#111e2d] rounded-sm cursor-pointer"
              >
                <span className="text-xs text-[#d6e4f2] truncate">−{neg.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#4ade80] whitespace-nowrap">
                  {neg.deltaPercent >= 0 ? '+' : ''}
                  {neg.deltaPercent.toFixed(1)}%
                </span>
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-1">
            <div className="text-[11px] text-[#8ea4bc] mb-1">Avoid</div>
            {avoidNegatives.map((neg) => (
              <button
                key={neg.stat}
                type="button"
                onClick={() => setSelectedStat(selectedStat?.stat === neg.stat ? null : neg)}
                className="w-full text-left flex items-center justify-between py-1 px-1.5 hover:bg-[#111e2d] rounded-sm cursor-pointer"
              >
                <span className="text-xs text-[#e6eef7] truncate">−{neg.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#f87171] whitespace-nowrap">
                  {neg.deltaPercent.toFixed(1)}%
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
