import { useMemo, useState } from 'react';
import { Lock, AlertTriangle, ArrowRight } from 'lucide-react';
import { formatRivenStat } from '../data/rivenPools';
import {
  getSupportedBuildObjectives,
  resolveExtendedWeaponProfile,
} from '../data/weaponMechanicsRegistry';
import type {
  Enemy,
  OptimizationObjective,
  OptimizedBuild,
  Riven,
  RivenImpactAnalysis,
  ScenarioRecommendationRow,
  Weapon,
  WeaponRivenProfile,
} from '../types/warframe';
import { DispositionPips } from './ArsenalIcons';
import { WeaponArtwork } from './WeaponArtwork';
import { formatCompactNumber } from './WeaponOptimizerView';

export function RecommendedRivensFullView({
  weapon,
  weapons,
  enemy,
  profile,
  objective,
  confirmedRiven,
  rivenImpact,
  scenarioRows,
  onWeaponChange,
  onObjectiveChange,
  onLoadScenarioBuild,
  onLoadHypothetical,
}: {
  weapon: Weapon;
  weapons: Weapon[];
  enemy: Enemy;
  profile: WeaponRivenProfile;
  objective: OptimizationObjective;
  confirmedRiven: Riven | null;
  rivenImpact: RivenImpactAnalysis | null;
  scenarioRows: ScenarioRecommendationRow[];
  onWeaponChange: (id: string) => void;
  onObjectiveChange: (obj: OptimizationObjective) => void;
  onLoadScenarioBuild: (obj: OptimizationObjective, build: OptimizedBuild) => void;
  onLoadHypothetical: (riven: Riven) => void;
}) {
  const [pendingHypothetical, setPendingHypothetical] = useState<Riven | null>(null);
  const [expandedScenario, setExpandedScenario] = useState<OptimizationObjective | null>(null);

  const supportedObjectives = useMemo(
    () => getSupportedBuildObjectives(weapon, enemy),
    [weapon, enemy]
  );
  const extProfile = useMemo(() => resolveExtendedWeaponProfile(weapon), [weapon]);

  const handleRequestTheoretical = (riven: Riven) => {
    if (confirmedRiven && confirmedRiven.source !== 'hypothetical' && confirmedRiven.source !== 'preset') {
      // Never silently replace the user's confirmed Riven without explicit confirmation
      setPendingHypothetical(riven);
      return;
    }
    onLoadHypothetical(riven);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222831] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#e5e9ee]">
            Build &amp; Riven Recommendations
          </h1>
          <p className="text-sm text-[#939eac] mt-1">
            Weapon-aware recommendations calculated from {weapon.name} ({weapon.variant}, {weapon.disposition.toFixed(2)} disp.) against {enemy.name}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select weapon for Riven recommendations"
            value={weapon.id}
            onChange={(e) => onWeaponChange(e.target.value)}
            className="wf-input h-9 px-3 text-xs"
          >
            {weapons.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.disposition.toFixed(2)})
              </option>
            ))}
          </select>
          <select
            aria-label="Select optimization objective"
            value={objective}
            onChange={(e) => onObjectiveChange(e.target.value as OptimizationObjective)}
            className="wf-input h-9 px-3 text-xs"
          >
            {!supportedObjectives.some((o) => o.value === objective) && (
              <option value={objective}>{objective.replace(/_/g, ' ')}</option>
            )}
            {supportedObjectives.map((o) => (
              <option key={o.value} value={o.value} disabled={!o.applicable}>
                {o.label}
                {!o.applicable ? ' — N/A' : o.supportLevel === 'partial' && !o.label.includes('(Est.)') ? ' (Est.)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Explicit confirmation banner when user clicks a theoretical roll while holding a confirmed Riven */}
      {pendingHypothetical && (
        <div
          role="alertdialog"
          aria-label="Confirm replacing active Riven"
          className="rounded-sm border border-[#7a581c] bg-[#241c0d] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-1.5 font-semibold text-[#fcd34d]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Replace your confirmed Riven with a theoretical roll?
            </div>
            <p className="text-[#e8d9b5]">
              Your active roll ({confirmedRiven?.rivenName || confirmedRiven?.weaponName}) will be replaced in the Optimizer by the theoretical roll <span className="font-mono">{pendingHypothetical.label}</span>. You can keep it untouched instead.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingHypothetical(null)}
              className="wf-btn wf-btn-ghost h-8 px-3"
            >
              Keep My Riven
            </button>
            <button
              type="button"
              onClick={() => {
                onLoadHypothetical(pendingHypothetical);
                setPendingHypothetical(null);
              }}
              className="wf-btn wf-btn-primary h-8 px-3"
            >
              Replace With Theoretical Roll
            </button>
          </div>
        </div>
      )}

      {/* 1. Weapon Mechanics & Active Confirmed Riven Separation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="arsenal-panel rounded-sm p-4 lg:col-span-7 flex flex-col sm:flex-row gap-4 items-center">
          <div className="w-36 shrink-0">
            <WeaponArtwork weapon={weapon} size="md" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-2xl font-bold text-[#f1f6fb]">{weapon.name}</h2>
              <DispositionPips pips={weapon.dispositionPips} value={weapon.disposition} />
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-[2px] border border-[#2a3b4e] bg-[#0e1621] text-[#8ab8c9]">
                {extProfile.profileClass} · {extProfile.supportLevel}
              </span>
            </div>
            <p className="text-xs text-[#a5bbd1] leading-relaxed">
              GunCO: <span className="font-mono text-[#76afc2]">{extProfile.gunCoMode}</span> ({Math.round(extProfile.directDamageShare * 100)}% direct / {Math.round((1 - extProfile.directDamageShare) * 100)}% radial) · {extProfile.multishotNote}
            </p>
            <p className="text-[11px] text-[#7e98b3] leading-relaxed">
              {profile.archetypeNote} {weapon.specialNotes}
            </p>
          </div>
        </div>

        <div className="arsenal-panel rounded-sm p-4 lg:col-span-5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#f1f6fb] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#c084fc]" aria-hidden="true" />
              {confirmedRiven ? 'Your Confirmed Riven' : 'No Riven Equipped'}
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-[#8ea4bc]">
              No-Riven: {formatCompactNumber(profile.baselineNoRivenDps)} DPS
            </span>
          </div>
          {confirmedRiven && rivenImpact ? (
            <div className="space-y-1.5 text-[11px]">
              <div className="font-mono text-[#d8b4fe]">
                {confirmedRiven.positives.map((p) => formatRivenStat(p)).join(' · ')}
                {confirmedRiven.negative ? ` · ${formatRivenStat(confirmedRiven.negative)}` : ''}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[#cfd8e0]">
                <span>
                  Best Build: <span className="font-mono text-[#4ade80]">{formatCompactNumber(rivenImpact.withRivenDps)} DPS</span>
                </span>
                <span className="font-mono text-[#8ab8c9]">
                  ({rivenImpact.deltaDpsPercent >= 0 ? '+' : ''}
                  {rivenImpact.deltaDpsPercent.toFixed(1)}% vs No-Riven)
                </span>
              </div>
              <div className="text-[#9cb3cc]">
                Replaces: <span className="text-[#e6eef7]">{rivenImpact.bestReplacedModName ?? 'N/A'}</span> · {rivenImpact.negativeImpactNote}
              </div>
              {rivenImpact.diminishingReturns.length > 0 && (
                <div className="text-[#fbbf24]">
                  Trade-off: {rivenImpact.diminishingReturns[0]}
                </div>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-[#8ea4bc] leading-relaxed">
              Evaluating the best valid 8-mod No-Riven baseline across scenarios. Scan or manually enter your actual Riven in Riven Lab to compare how your roll replaces specific mod slots.
            </p>
          )}
        </div>
      </div>

      {/* 2. Compact Scenario Comparison Table */}
      <section className="arsenal-panel rounded-sm p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Scenario Comparison Matrix
            </h2>
            <p className="text-[11px] text-[#8ea4bc]">
              Each row is independently evaluated under its own documented assumptions against {enemy.name} (Lv {scenarioRows[0]?.enemyLevel ?? 100}{scenarioRows[0]?.steelPath ? ' SP' : ''}). Do not compare different metrics directly as universal DPS.
            </p>
          </div>
          <span className="text-[10px] font-mono text-[#7e98b3]">
            {scenarioRows.length} applicable scenarios
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[780px]">
            <thead>
              <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                <th className="py-2 pr-3 font-medium">Scenario</th>
                <th className="py-2 pr-3 font-medium">Recommended Build</th>
                <th className="py-2 pr-3 font-medium text-right">Metric Value</th>
                <th className="py-2 pr-3 font-medium text-right">Status DoT</th>
                <th className="py-2 pr-3 font-medium text-right">vs Current</th>
                <th className="py-2 pr-3 font-medium text-right">vs No-Riven</th>
                <th className="py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152333]">
              {scenarioRows.map((row) => {
                const isExpanded = expandedScenario === row.objective;
                return (
                  <tr
                    key={row.objective}
                    className={`hover:bg-[#111e2e] ${row.objective === objective ? 'bg-[#0e1b29]' : ''}`}
                  >
                    <td className="py-2.5 pr-3 align-top">
                      <div className="font-medium text-[#f1f6fb] flex items-center gap-1.5">
                        <span>{row.label}</span>
                        <span
                          className={`text-[9px] font-mono uppercase px-1 rounded-[2px] border ${
                            row.supportLevel === 'confirmed'
                              ? 'border-[#1f4d3b] bg-[#0c241b] text-[#4ade80]'
                              : 'border-[#5a4a23] bg-[#211a0c] text-[#fbbf24]'
                          }`}
                        >
                          {row.supportLevel === 'confirmed' ? 'Verified' : 'Est.'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedScenario(isExpanded ? null : row.objective)}
                        className="text-[10px] text-[#76afc2] hover:text-[#a8d4e3] mt-0.5 cursor-pointer"
                      >
                        {isExpanded ? 'Hide assumptions & mods' : 'Show assumptions & mods'}
                      </button>
                      {isExpanded && (
                        <div className="mt-1.5 space-y-1 text-[10px] text-[#9cb3cc] max-w-sm">
                          <div>{row.assumptionsSummary}</div>
                          <div className="font-mono text-[#cfd8e0]">
                            Mods: {row.recommendedBuild.slots.map((s) => (s.isRiven ? '[Riven]' : s.mod?.name)).filter(Boolean).join(', ')}
                          </div>
                          {row.recommendedBuild.explanation && (
                            <div className="text-[#7e98b3]">{row.recommendedBuild.explanation}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      <div className="text-[#d8e0e8]">{row.recommendedBuild.name.replace('Top Build — ', '')}</div>
                      <div className="text-[10px] text-[#7e98b3] font-mono">
                        {row.recommendedBuild.totalCapacityUsed}/{row.recommendedBuild.capacityLimit} drain · {row.recommendedBuild.formaRequired} Forma
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-right align-top">
                      <div className="font-mono tabular-nums text-[#f1f6fb]">
                        {formatCompactNumber(row.primaryValue)}
                      </div>
                      <div className="text-[10px] text-[#7e98b3]">{row.metricLabel}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-right align-top font-mono tabular-nums text-[#a5bbd1]">
                      {row.statusDotValue > 0 ? formatCompactNumber(row.statusDotValue) : '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-right align-top font-mono tabular-nums">
                      {row.deltaVsCurrentPercent === null ? (
                        <span className="text-[#687382]">—</span>
                      ) : (
                        <span className={row.deltaVsCurrentPercent >= 0 ? 'text-[#4ade80]' : 'text-[#f87171]'}>
                          {row.deltaVsCurrentPercent >= 0 ? '+' : ''}
                          {row.deltaVsCurrentPercent.toFixed(1)}%
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right align-top font-mono tabular-nums">
                      {confirmedRiven ? (
                        <span className={row.deltaVsNoRivenPercent >= 0 ? 'text-[#8ab8c9]' : 'text-[#f87171]'}>
                          {row.deltaVsNoRivenPercent >= 0 ? '+' : ''}
                          {row.deltaVsNoRivenPercent.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[#687382]">Baseline</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right align-top">
                      <button
                        type="button"
                        onClick={() => onLoadScenarioBuild(row.objective, row.recommendedBuild)}
                        className="wf-btn wf-btn-secondary h-7 px-2.5 text-[11px] inline-flex items-center gap-1"
                      >
                        Open
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Theoretical Alternative Riven Combinations (Strictly Separated!) */}
      <section className="arsenal-panel rounded-sm p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Theoretical Alternative Riven Rolls (Not Your Roll)
            </h2>
            <p className="text-[11px] text-[#8ea4bc]">
              Disposition-scaled average roll magnitudes ({weapon.disposition.toFixed(2)} disp.) tested for the active objective. Never overwrites your confirmed Riven without explicit confirmation.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                <th className="py-2 font-medium">Rank</th>
                <th className="py-2 font-medium">Theoretical Combination</th>
                <th className="py-2 font-medium">Est. Avg Roll Values</th>
                <th className="py-2 font-medium text-right">Est. DPS</th>
                <th className="py-2 font-medium text-right">vs No Riven</th>
                <th className="py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152333]">
              {profile.topCombos.map((c, idx) => (
                <tr key={c.id} className="hover:bg-[#111e2e]">
                  <td className="py-2.5 font-mono text-[#8ea4bc]">#{idx + 1}</td>
                  <td className="py-2.5 font-medium text-[#f1f6fb]">{c.label}</td>
                  <td className="py-2.5 font-mono text-[11px] tabular-nums text-[#bea3d8]">
                    {c.positiveValues.map((pv) => formatRivenStat(pv)).join(' · ')}
                    <span className="text-[#d99aa1] ml-2">{formatRivenStat(c.negativeValue)}</span>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#e2e8ee]">
                    {formatCompactNumber(c.sustainedDps)}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#8ab8c9]">
                    +{c.gainOverNoRivenPercent.toFixed(1)}%
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestTheoretical({
                          id: `rec-${c.id}`,
                          label: c.label,
                          weaponId: weapon.id,
                          weaponName: weapon.name,
                          rivenName: `${weapon.name.split(' ')[0]} ${c.label}`,
                          polarity: 'Madurai',
                          rank: 8,
                          maxRank: 8,
                          drain: 18,
                          masteryRank: 16,
                          rerolls: 0,
                          positives: c.positiveValues,
                          negative: c.negativeValue,
                          confirmed: true,
                          source: 'hypothetical',
                        })
                      }
                      className="wf-btn wf-btn-secondary h-7 px-2.5 text-[11px]"
                    >
                      Test Roll
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Positive & Negative Breakdown Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="arsenal-panel rounded-sm p-4 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
            All Positive Stats Ranked
          </h2>
          <div className="divide-y divide-[#162536]">
            {profile.rankedPositives.map((p) => (
              <div key={p.stat} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#e6eef7]">
                    #{p.rank} {p.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#8ab8c9] whitespace-nowrap">
                    {p.deltaPercent >= 0 ? '+' : ''}
                    {p.deltaPercent.toFixed(1)}% · {p.grade}
                  </span>
                </div>
                <p className="text-[11px] text-[#8ea4bc]">{p.reason}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="arsenal-panel rounded-sm p-4 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
            Negative Stat Impact Matrix
          </h2>
          <div className="divide-y divide-[#162536]">
            {profile.rankedNegatives.map((n) => (
              <div key={n.stat} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#e6eef7]">
                    −{n.label}
                  </span>
                  <span
                    className={`font-mono tabular-nums whitespace-nowrap ${
                      n.grade === 'Harmless'
                        ? 'text-[#4ade80]'
                        : n.grade === 'Avoid'
                        ? 'text-[#f87171]'
                        : 'text-[#fbbf24]'
                    }`}
                  >
                    {n.deltaPercent >= 0 ? '+' : ''}
                    {n.deltaPercent.toFixed(1)}% · {n.grade}
                  </span>
                </div>
                <p className="text-[11px] text-[#8ea4bc]">{n.reason}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
