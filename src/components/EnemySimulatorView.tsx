import { useMemo } from 'react';
import { scaleEnemyStats } from '../data/enemies';
import { calculateWeaponDamage } from '../engine/damageEngine';
import type { Enemy, OptimizedBuild, SimulationConfig, Weapon } from '../types/warframe';
import { CombatScenarioControls } from './CombatScenarioControls';
import { formatCompactNumber } from './WeaponOptimizerView';

export function EnemySimulatorView({
  weapon,
  enemies,
  enemy,
  sim,
  activeBuild,
  onSimChange,
}: {
  weapon: Weapon;
  enemies: Enemy[];
  enemy: Enemy;
  sim: SimulationConfig;
  activeBuild?: OptimizedBuild;
  onSimChange: (patch: Partial<SimulationConfig>) => void;
}) {
  const scaled = scaleEnemyStats(enemy, sim.enemyLevel, sim.steelPath);
  const bd = activeBuild?.breakdown;

  // Live 6-state Heat armor-strip comparison matrix using the exact active build (or unmodded weapon fallback)
  const comparisonRows = useMemo(() => {
    const slots = activeBuild?.slots ?? [];
    const exilus = activeBuild?.exilusMod;
    const otherStripExample = sim.armorStripPercent > 0 ? sim.armorStripPercent : 50;

    const scenarios: Array<{
      id: string;
      label: string;
      patch: Partial<SimulationConfig>;
      note: string;
    }> = [
      {
        id: 'no-heat',
        label: 'No Heat Proc',
        patch: { heatStripEnabled: false, heatStripMode: 'off', heatProcTimeSeconds: 0, armorStripPercent: sim.armorStripPercent },
        note: 'Baseline armor (with current external strip only)',
      },
      {
        id: 'heat-0s',
        label: 'Heat Just Applied (0.0s)',
        patch: { heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 0, armorStripPercent: sim.armorStripPercent },
        note: '0% stripped immediately upon proc 1',
      },
      {
        id: 'heat-05s',
        label: 'Early Heat Ramp (0.5s)',
        patch: { heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 0.5, armorStripPercent: sim.armorStripPercent },
        note: '15% Heat strip step',
      },
      {
        id: 'heat-10s',
        label: 'Partial Heat Strip (1.0s)',
        patch: { heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 1.0, armorStripPercent: sim.armorStripPercent },
        note: '30% Heat strip step',
      },
      {
        id: 'heat-15s',
        label: 'Late Heat Ramp (1.5s)',
        patch: { heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 1.5, armorStripPercent: sim.armorStripPercent },
        note: '40% Heat strip step',
      },
      {
        id: 'heat-max',
        label: 'Max Heat Strip (2.0s+)',
        patch: { heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 2.0, armorStripPercent: sim.armorStripPercent },
        note: '50% max strip from 1+ Heat procs',
      },
      {
        id: 'heat-plus-other',
        label: `Heat 50% + ${otherStripExample}% Other`,
        patch: { heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 2.0, armorStripPercent: otherStripExample },
        note: `Multiplicative: (1 − ${otherStripExample}%) × (1 − 50%)`,
      },
    ];

    return scenarios.map((sc) => {
      const scenarioBd = calculateWeaponDamage(weapon, slots, enemy, { ...sim, ...sc.patch }, 'steel_path', exilus);
      return {
        ...sc,
        armorBefore: scenarioBd.armorBeforeStrip,
        heatPct: Math.round(scenarioBd.heatStripPercent * 100),
        otherPct: Math.round(scenarioBd.otherStripPercent * 100),
        remainingArmor: scenarioBd.enemyArmorFinal,
        drPct: scenarioBd.enemyArmorDR * 100,
        directHit: scenarioBd.singleShotEffective,
        sustainedDps: scenarioBd.sustainedDpsEffective,
        dotDps: scenarioBd.statusDotDpsEffective,
        totalDps: scenarioBd.totalEffectiveDps,
      };
    });
  }, [weapon, activeBuild, enemy, sim]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#1b2c40] pb-4">
        <h1 className="font-display text-3xl font-bold tracking-wide text-[#f1f6fb]">
          Enemy & Defense Simulator
        </h1>
        <p className="text-sm text-[#8ea4bc] mt-1">
          Configure enemy faction, level, Steel Path modifiers, Hit Location, time-dependent Heat armor strip, and status priming. Changes immediately propagate to the optimizer and Riven recommendations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Target picker */}
        <section className="lg:col-span-4 arsenal-panel rounded-sm p-4 space-y-2.5">
          <h2 className="font-display text-lg font-semibold text-[#f1f6fb]">
            Select Simulation Target
          </h2>
          <div className="divide-y divide-[#172638] max-h-[560px] overflow-y-auto">
            {enemies.map((en) => {
              const active = en.id === enemy.id;
              return (
                <button
                  key={en.id}
                  type="button"
                  onClick={() => onSimChange({ enemyId: en.id })}
                  className={`w-full text-left py-2.5 px-2.5 transition-colors cursor-pointer ${
                    active ? 'bg-[#12263b] text-[#f1f6fb]' : 'hover:bg-[#101c2a] text-[#cbd5e1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium truncate">{en.name}</span>
                    <span className="text-[11px] font-mono text-[#8ea4bc] shrink-0">{en.faction}</span>
                  </div>
                  <div className="text-[11px] text-[#7e98b3] mt-0.5 line-clamp-1">
                    {en.weakpointLabel ?? `WP ${en.weakpointMult.toFixed(1)}×`} · {en.specialNotes}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Controls + live EHP & TTK */}
        <section className="lg:col-span-8 space-y-5">
          <div className="arsenal-panel rounded-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1b2c40]">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f1f6fb]">{enemy.name}</h2>
                <p className="text-xs text-[#8ea4bc]">
                  {enemy.faction} · Base Lv {enemy.baseLevel} · {enemy.weakpointLabel ?? `Weakpoint ${enemy.weakpointMult.toFixed(1)}×`}
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#e2c567] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sim.steelPath}
                  onChange={(e) => onSimChange({ steelPath: e.target.checked })}
                  className="accent-[#d4af37]"
                />
                Steel Path (+150% EHP/Armor)
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sim-level" className="flex justify-between text-xs text-[#9cb3cc] mb-1">
                  <span>Enemy Level</span>
                  <span className="font-mono tabular-nums text-[#e6eef7]">{sim.enemyLevel}</span>
                </label>
                <input
                  id="sim-level"
                  type="range"
                  min={1}
                  max={2000}
                  step={5}
                  value={sim.enemyLevel}
                  onChange={(e) => onSimChange({ enemyLevel: Number(e.target.value) })}
                  className="w-full accent-[#5a94a8]"
                />
              </div>
              <div>
                <label htmlFor="sim-viral" className="flex justify-between text-xs text-[#9cb3cc] mb-1">
                  <span>Viral Stacks</span>
                  <span className="font-mono tabular-nums text-[#e879f9]">{sim.viralStacks}</span>
                </label>
                <input
                  id="sim-viral"
                  type="range"
                  min={0}
                  max={10}
                  value={sim.viralStacks}
                  onChange={(e) => onSimChange({ viralStacks: Number(e.target.value) })}
                  className="w-full accent-[#e879f9]"
                />
              </div>
              <div>
                <label htmlFor="sim-arcane" className="block text-xs text-[#9cb3cc] mb-1">
                  Weapon Arcane Assumption
                </label>
                <select
                  id="sim-arcane"
                  value={sim.arcaneMode}
                  onChange={(e) => onSimChange({ arcaneMode: e.target.value as SimulationConfig['arcaneMode'] })}
                  className="w-full h-9 px-2.5 bg-[#09111b] border border-[#243952] text-xs text-[#e6eef7] rounded-sm"
                >
                  <option value="merciless">Merciless (+360% DMG, +30% Reload)</option>
                  <option value="deadhead">Deadhead (+360% DMG, +30% Headshot Only)</option>
                  <option value="dexterity">Dexterity (+360% DMG)</option>
                  <option value="none">No Arcane</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-combo" className="flex justify-between text-xs text-[#9cb3cc] mb-1">
                  <span>Melee Combo Multiplier</span>
                  <span className="font-mono tabular-nums text-[#e6eef7]">{sim.comboMultiplier}×</span>
                </label>
                <input
                  id="sim-combo"
                  type="range"
                  min={1}
                  max={12}
                  value={sim.comboMultiplier}
                  onChange={(e) => onSimChange({ comboMultiplier: Number(e.target.value) })}
                  className="w-full accent-[#d4af37]"
                />
              </div>
            </div>

            <CombatScenarioControls
              weapon={weapon}
              enemy={enemy}
              sim={sim}
              breakdown={bd}
              onSimChange={onSimChange}
            />

            <div className="pt-3 border-t border-[#1b2c40] text-xs text-[#9ab0c7]">
              <span className="font-medium text-[#dce6f2]">Resistances & Notes:</span>{' '}
              {Object.entries(enemy.resistances)
                .map(([el, val]) => `${el} ${(val ?? 0) > 0 ? `+${Math.round((val ?? 0) * 100)}% vuln` : `${Math.round((val ?? 0) * 100)}% res`}`)
                .join(' · ') || 'Neutral'}
              <p className="mt-1 text-[#7e98b3]">{enemy.specialNotes}</p>
            </div>
          </div>

          {/* Scaled Telemetry */}
          <div className="arsenal-panel rounded-sm p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono tabular-nums">
            <div>
              <div className="text-[11px] font-sans text-[#8ea4bc]">Scaled Health</div>
              <div className="text-lg font-semibold text-[#f87171]">{formatCompactNumber(scaled.health)}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#8ea4bc]">Pre-Strip Armor (Cap 2,700)</div>
              <div className="text-lg font-semibold text-[#fbbf24]">
                {scaled.armor.toLocaleString()} ({(scaled.armorDR * 100).toFixed(0)}%)
              </div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#8ea4bc]">Scaled Shields</div>
              <div className="text-lg font-semibold text-[#8ab8c9]">{formatCompactNumber(scaled.shields)}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-[#8ea4bc]">
                {weapon.name.split(' ')[0]} Est. TTK
              </div>
              <div className="text-lg font-semibold text-[#4ade80]">
                {bd ? `${bd.estimatedTtkSeconds.toFixed(2)}s` : '—'}
              </div>
            </div>
          </div>

          {/* Heat Armor-Strip Scenario Comparison Matrix */}
          <div className="arsenal-panel rounded-sm p-5 space-y-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#f1f6fb]">
                Heat Armor-Strip Timeline Comparison
              </h3>
              <p className="text-xs text-[#8ea4bc] mt-0.5">
                Compares {weapon.name} {activeBuild ? '(active optimized build)' : '(unmodded base)'} across verified Heat ramp milestones (0.5s → 15%, 1.0s → 30%, 1.5s → 40%, 2.0s+ → 50% max) and multiplicative external strip.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                    <th className="py-2 pr-3 font-medium">Scenario</th>
                    <th className="py-2 pr-3 font-medium text-right">Heat Strip</th>
                    <th className="py-2 pr-3 font-medium text-right">Armor Left</th>
                    <th className="py-2 pr-3 font-medium text-right">DR</th>
                    <th className="py-2 pr-3 font-medium text-right">Direct Hit</th>
                    <th className="py-2 pr-3 font-medium text-right">DoT Est.</th>
                    <th className="py-2 font-medium text-right">Total DPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#152333] font-mono tabular-nums">
                  {comparisonRows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3 font-sans">
                        <div className="font-medium text-[#e6eef7]">{row.label}</div>
                        <div className="text-[10px] text-[#7e98b3]">{row.note}</div>
                      </td>
                      <td className="py-2 pr-3 text-right text-[#e09145]">{row.heatPct}%</td>
                      <td className="py-2 pr-3 text-right text-[#fde6c4]">{row.remainingArmor.toLocaleString()}</td>
                      <td className="py-2 pr-3 text-right text-[#f87171]">{row.drPct.toFixed(1)}%</td>
                      <td className="py-2 pr-3 text-right text-[#dce6f2]">{formatCompactNumber(row.directHit)}</td>
                      <td className="py-2 pr-3 text-right text-[#cfb376]">{formatCompactNumber(row.dotDps)}</td>
                      <td className="py-2 text-right font-semibold text-[#8ab8c9]">{formatCompactNumber(row.totalDps)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
