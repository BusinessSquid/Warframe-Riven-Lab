import { Cloud, Crosshair, Flame, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import {
  computeArmorAfterStrips,
  getAverageHeatArmorStripPercent,
  getHeatArmorStripPercent,
  HIT_LOCATION_LABELS,
} from '../engine/damageEngine';
import { resolveWeaponMechanicProfile } from '../data/weaponMechanicsRegistry';
import { getAttenuationProfileForEnemy } from '../data/attenuationProfiles';
import { scaleEnemyStats } from '../data/enemies';
import type {
  DamageBreakdown,
  Enemy,
  HitLocationMode,
  SimulationConfig,
  Weapon,
} from '../types/warframe';

const HIT_LOCATION_OPTIONS: Array<{ mode: HitLocationMode; shortLabel: string; hint: string }> = [
  { mode: 'expected', shortLabel: 'Expected Mix', hint: 'Weighted mix of body & weak-point/head hits using natural crit chance.' },
  { mode: 'body', shortLabel: 'Body Shot', hint: '1.0× location multiplier (no headshot/weak-point bonuses).' },
  { mode: 'headshot', shortLabel: 'Headshot', hint: 'Head multiplier using natural crit chance (2× crit-HS bonus on crits only).' },
  { mode: 'weakpoint', shortLabel: 'Weak Point', hint: 'Enemy weak point (separates non-head weak points from heads).' },
  { mode: 'critical_headshot', shortLabel: 'Crit Headshot', hint: 'Guaranteed crit tier (min T1) × head × 2× crit-headshot bonus.' },
  { mode: 'critical_weakpoint', shortLabel: 'Crit Weak Pt', hint: 'Guaranteed crit tier on weak point (no 2× bonus for non-head weak points).' },
];

const HEAT_PRESETS: Array<{ label: string; enabled: boolean; mode: 'off' | 'timed' | 'max'; time: number }> = [
  { label: 'No Heat', enabled: false, mode: 'off', time: 0 },
  { label: '0s (0%)', enabled: true, mode: 'timed', time: 0 },
  { label: '0.5s (15%)', enabled: true, mode: 'timed', time: 0.5 },
  { label: '1.0s (30%)', enabled: true, mode: 'timed', time: 1.0 },
  { label: '1.5s (40%)', enabled: true, mode: 'timed', time: 1.5 },
  { label: '2.0s+ Max (50%)', enabled: true, mode: 'timed', time: 2.0 },
];

export function CombatScenarioControls({
  weapon,
  enemy,
  sim,
  breakdown,
  onSimChange,
  compact = false,
}: {
  weapon: Weapon;
  enemy: Enemy;
  sim: SimulationConfig;
  breakdown?: DamageBreakdown;
  onSimChange: (patch: Partial<SimulationConfig>) => void;
  compact?: boolean;
}) {
  const activeMode: HitLocationMode = sim.hitLocation ?? 'expected';
  const enemyWpType = enemy.weakpointType ?? (enemy.weakpointMult > 1 ? 'head' : 'none');
  const isRadialExcluded = weapon.mechanics.includes('noHeadshot') || weapon.mechanics.includes('explosive');
  const isHybridAoE = !isRadialExcluded && weapon.mechanics.includes('aoe');

  const heatEnabled = sim.heatStripEnabled ?? (sim.heatStripMode !== 'off' && sim.heatStripMode !== undefined);
  const heatMode = sim.heatStripMode ?? (heatEnabled ? 'timed' : 'off');
  const heatTime = sim.heatProcTimeSeconds ?? 2.0;
  const combatDuration = sim.combatDurationSeconds ?? 10;

  const liveHeatStrip =
    !heatEnabled || heatMode === 'off'
      ? 0
      : heatMode === 'timed'
      ? getHeatArmorStripPercent(heatTime)
      : 0.5;
  const liveRampAvg =
    !heatEnabled || heatMode === 'off'
      ? 0
      : heatMode === 'timed'
      ? getAverageHeatArmorStripPercent(combatDuration)
      : 0.5;

  const scaled = scaleEnemyStats(enemy, sim.enemyLevel, sim.steelPath);
  const armorPreview = computeArmorAfterStrips(scaled.armor, sim.armorStripPercent, liveHeatStrip);

  const wpRatePercent = Math.round(((enemyWpType === 'non_head' ? (sim.weakpointRate ?? sim.headshotRate) : sim.headshotRate)) * 100);

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Hit Location & Weak-Point Controls */}
      <div className="bg-[#0a0f16] border border-[#1f2c3a] rounded-[2px] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e2e8ee]">
            <Crosshair className="w-3.5 h-3.5 text-[#76afc2]" aria-hidden="true" />
            <span>Hit Location</span>
            <span className="font-normal text-[#8ea4bc]">
              · {enemy.weakpointLabel ?? `${enemy.weakpointMult.toFixed(1)}× weak point`}
            </span>
          </div>
          {breakdown && (
            <span className="font-mono text-[11px] tabular-nums text-[#8ab8c9]">
              Applied: {breakdown.appliedLocationalMult.toFixed(2)}× loc
              {breakdown.critHeadshotBonusMult > 1 ? ' (incl. 2× crit-HS)' : ''}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
          {HIT_LOCATION_OPTIONS.map((opt) => {
            const active = activeMode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                aria-pressed={active}
                title={opt.hint}
                onClick={() => onSimChange({ hitLocation: opt.mode })}
                className={`px-2 py-1.5 text-[11px] font-medium rounded-[2px] border transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-[#153047] border-[#5a94a8] text-[#f1f6fb]'
                    : 'bg-[#0d141d] border-[#212e3d] text-[#9cb3cc] hover:border-[#3c5670] hover:text-[#e6eef7]'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>

        {activeMode === 'expected' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label htmlFor={compact ? 'opt-hs-rate' : 'sim-hs-rate'} className="text-[11px] text-[#9cb3cc] whitespace-nowrap">
              {enemyWpType === 'non_head' ? 'Weak-Point Hit Rate' : 'Headshot Rate'}
            </label>
            <input
              id={compact ? 'opt-hs-rate' : 'sim-hs-rate'}
              type="range"
              min={0}
              max={100}
              step={5}
              value={wpRatePercent}
              onChange={(e) => {
                const next = Number(e.target.value) / 100;
                onSimChange(
                  enemyWpType === 'non_head'
                    ? { weakpointRate: next }
                    : { headshotRate: next }
                );
              }}
              className="flex-1 min-w-[120px] accent-[#5a94a8] cursor-pointer"
            />
            <span className="font-mono text-[11px] tabular-nums text-[#e6eef7] w-10 text-right">
              {wpRatePercent}%
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-2 text-[11px] text-[#8ea4bc] leading-relaxed">
          <span>
            {breakdown?.locationalStatusNote ?? `${HIT_LOCATION_LABELS[activeMode]} selected.`}
          </span>
          {(isRadialExcluded || isHybridAoE || enemyWpType === 'non_head') && (
            <span className="inline-flex items-center gap-1 text-[#cfb376] shrink-0">
              <ShieldAlert className="w-3 h-3" aria-hidden="true" />
              {isRadialExcluded
                ? 'Radial/AoE: No Headshots'
                : enemyWpType === 'non_head'
                ? 'Non-Head Weak Point'
                : 'Hybrid AoE: Direct Hit Only'}
            </span>
          )}
        </div>
      </div>

      {/* Heat Armor Strip & Enemy Defense Controls */}
      <div className="bg-[#0a0f16] border border-[#1f2c3a] rounded-[2px] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#e2e8ee] cursor-pointer">
            <input
              type="checkbox"
              checked={heatEnabled && heatMode !== 'off'}
              onChange={(e) =>
                onSimChange({
                  heatStripEnabled: e.target.checked,
                  heatStripMode: e.target.checked ? 'timed' : 'off',
                  heatProcTimeSeconds: e.target.checked ? (sim.heatProcTimeSeconds ?? 2.0) : 0,
                })
              }
              className="accent-[#e09145]"
            />
            <Flame className="w-3.5 h-3.5 text-[#e09145]" aria-hidden="true" />
            <span>Heat Status Armor Strip</span>
          </label>
          <span className="font-mono text-[11px] tabular-nums text-[#e09145]">
            {heatEnabled && heatMode !== 'off'
              ? `Heat Strip: ${Math.round(liveHeatStrip * 100)}% @ ${heatMode === 'timed' ? `${heatTime.toFixed(1)}s` : 'Max'}`
              : 'Heat Strip: Off (0%)'}
          </span>
        </div>

        {/* Heat timing presets */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {HEAT_PRESETS.map((preset) => {
            const isSelected =
              !preset.enabled
                ? !heatEnabled || heatMode === 'off'
                : heatEnabled && heatMode === 'timed' && Math.abs(heatTime - preset.time) < 0.05;
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onSimChange({
                    heatStripEnabled: preset.enabled,
                    heatStripMode: preset.mode,
                    heatProcTimeSeconds: preset.time,
                  })
                }
                className={`px-2 py-1.5 text-[11px] font-medium rounded-[2px] border transition-colors cursor-pointer truncate ${
                  isSelected
                    ? 'bg-[#2c1d10] border-[#e09145] text-[#fde6c4]'
                    : 'bg-[#0d141d] border-[#212e3d] text-[#9cb3cc] hover:border-[#5e442c] hover:text-[#e6eef7]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label htmlFor={compact ? 'opt-heat-time' : 'sim-heat-time'} className="flex justify-between text-[11px] text-[#9cb3cc] mb-1">
              <span>Time Since Heat Proc</span>
              <span className="font-mono tabular-nums text-[#e6eef7]">{heatTime.toFixed(1)}s</span>
            </label>
            <input
              id={compact ? 'opt-heat-time' : 'sim-heat-time'}
              type="range"
              min={0}
              max={6}
              step={0.1}
              value={heatTime}
              onChange={(e) =>
                onSimChange({
                  heatStripEnabled: true,
                  heatStripMode: 'timed',
                  heatProcTimeSeconds: Number(e.target.value),
                })
              }
              className="w-full accent-[#e09145] cursor-pointer"
            />
          </div>
          <div>
            <label htmlFor={compact ? 'opt-other-strip' : 'sim-other-strip'} className="flex justify-between text-[11px] text-[#9cb3cc] mb-1">
              <span>Other Armor Strip (Mult.)</span>
              <span className="font-mono tabular-nums text-[#e6eef7]">{sim.armorStripPercent}%</span>
            </label>
            <input
              id={compact ? 'opt-other-strip' : 'sim-other-strip'}
              type="range"
              min={0}
              max={100}
              step={5}
              value={sim.armorStripPercent}
              onChange={(e) => onSimChange({ armorStripPercent: Number(e.target.value) })}
              className="w-full accent-[#5a94a8] cursor-pointer"
            />
          </div>
          <div>
            <label htmlFor={compact ? 'opt-combat-dur' : 'sim-combat-dur'} className="flex justify-between text-[11px] text-[#9cb3cc] mb-1">
              <span>Ramp Avg Window</span>
              <span className="font-mono tabular-nums text-[#e6eef7]">
                {combatDuration}s ({(liveRampAvg * 100).toFixed(1)}% avg)
              </span>
            </label>
            <input
              id={compact ? 'opt-combat-dur' : 'sim-combat-dur'}
              type="range"
              min={2}
              max={30}
              step={1}
              value={combatDuration}
              onChange={(e) => onSimChange({ combatDurationSeconds: Number(e.target.value) })}
              className="w-full accent-[#76afc2] cursor-pointer"
            />
          </div>
        </div>

        {/* Live Pre-Strip -> Other -> Heat -> Remaining Armor -> DR Pipeline */}
        <div className="pt-2 border-t border-[#1b2735] grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums">
          <div>
            <div className="font-sans text-[10px] text-[#7e98b3]">Pre-Strip Armor</div>
            <div className="text-[#dce6f2]">{armorPreview.armorBeforeStrip.toLocaleString()}</div>
          </div>
          <div>
            <div className="font-sans text-[10px] text-[#7e98b3]">Other Strip</div>
            <div className="text-[#8ab8c9]">
              −{Math.round(armorPreview.otherStripFraction * 100)}% ({armorPreview.armorAfterOtherStrip.toLocaleString()})
            </div>
          </div>
          <div>
            <div className="font-sans text-[10px] text-[#7e98b3]">Heat Strip</div>
            <div className="text-[#e09145]">
              −{Math.round(armorPreview.heatStripFraction * 100)}%
            </div>
          </div>
          <div>
            <div className="font-sans text-[10px] text-[#7e98b3]">Remaining Armor</div>
            <div className="text-[#fde6c4] font-semibold">
              {armorPreview.effectiveArmor.toLocaleString()}
              {armorPreview.armorBeforeStrip === 0 ? ' (None)' : ''}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="font-sans text-[10px] text-[#7e98b3]">Resulting DR</div>
            <div className="text-[#f87171] font-semibold">
              {(armorPreview.effectiveArmorDR * 100).toFixed(1)}% DR
            </div>
          </div>
        </div>
      </div>

      {/* Optional Advanced Mechanics: GunCO, Boss Attenuation, Radial/PT, Gas & Blast */}
      <details className="bg-[#0a0f16] border border-[#1f2c3a] rounded-[2px] p-3 group">
        <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#e2e8ee] list-none">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#76afc2]" aria-hidden="true" />
            <span>Optional Mechanics: GunCO, Attenuation, Radial/PT &amp; Gas/Blast</span>
          </span>
          <span className="font-mono text-[10px] font-normal text-[#8ea4bc]">
            {[
              sim.attenuationEnabled ? 'Atten ON' : null,
              sim.radialFalloffEnabled ? 'Falloff ON' : null,
              sim.punchThroughEnabled ? 'PT ON' : null,
              sim.statusCloudEnabled ? 'Clouds ON' : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'Defaults (click to configure)'}
          </span>
        </summary>

        <div className="mt-3 pt-3 border-t border-[#1b2735] space-y-3 text-[11px]">
          {(() => {
            const profile = resolveWeaponMechanicProfile(weapon);
            const attenProf = getAttenuationProfileForEnemy(enemy.id);
            const expectedStatuses = sim.expectedActiveStatuses ?? 3.5;
            const radialDist = sim.radialDistanceMeters ?? 0;
            const maxRadius = profile.radialProfile?.radiusMeters ?? 6;
            const hasRadial = profile.directDamageShare < 1;
            const blastStacks = sim.blastStacks ?? 10;
            const clusterTargets = sim.cloudTargetsCount ?? 3;
            const spacing = sim.cloudTargetSpacingMeters ?? 2.0;

            return (
              <>
                {/* Priority 1: GunCO / Galvanized Aptitude */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-[#182230]">
                  <div className="space-y-1">
                    <div className="font-semibold text-[#d8e0e8]">
                      GunCO / CO Mode:{' '}
                      <span className="font-mono text-[#76afc2]">{profile.gunCoMode}</span>
                    </div>
                    <p className="text-[#8ea4bc] leading-relaxed">
                      Direct share {Math.round(profile.directDamageShare * 100)}%
                      {hasRadial ? ` · Radial ${Math.round((1 - profile.directDamageShare) * 100)}% (excluded from GunCO)` : ''}.{' '}
                      {profile.verified ? 'Verified profile.' : 'Default fallback.'}
                    </p>
                  </div>
                  <div>
                    <label htmlFor={compact ? 'opt-gunco-st' : 'sim-gunco-st'} className="flex justify-between text-[#9cb3cc] mb-1">
                      <span>Expected Active Statuses</span>
                      <span className="font-mono tabular-nums text-[#e6eef7]">{expectedStatuses.toFixed(1)}</span>
                    </label>
                    <input
                      id={compact ? 'opt-gunco-st' : 'sim-gunco-st'}
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={expectedStatuses}
                      onChange={(e) => onSimChange({ expectedActiveStatuses: Number(e.target.value) })}
                      className="w-full accent-[#5a94a8] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Priority 2: Boss Damage Attenuation */}
                <div className="space-y-2 pb-3 border-b border-[#182230]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 font-semibold text-[#d8e0e8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(sim.attenuationEnabled)}
                        onChange={(e) => onSimChange({ attenuationEnabled: e.target.checked })}
                        className="accent-[#e09145]"
                      />
                      <span>Boss Damage Attenuation (Estimate)</span>
                    </label>
                    <span className="text-[10px] font-mono text-[#cfb376]">
                      {attenProf ? 'Registered attenuated boss' : 'Ordinary enemy (custom estimate if enabled)'}
                    </span>
                  </div>
                  {sim.attenuationEnabled && (
                    <div className="space-y-2 pl-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="flex flex-col gap-0.5 text-[#9cb3cc]">
                          <span>Max Damage / Instance (optional override)</span>
                          <input
                            type="number"
                            min={1}
                            placeholder={breakdown ? `${breakdown.attenuationMaxDpi} (HP-scaled est.)` : 'Auto estimate'}
                            value={sim.attenuationMaxDpiOverride ?? ''}
                            onChange={(e) =>
                              onSimChange({
                                attenuationMaxDpiOverride: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="wf-input h-8 px-2 font-mono text-[11px]"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5 text-[#9cb3cc]">
                          <span>Max Damage / Second (optional override)</span>
                          <input
                            type="number"
                            min={1}
                            placeholder={breakdown ? `${breakdown.attenuationMaxDps} (HP-scaled est.)` : 'Auto estimate'}
                            value={sim.attenuationMaxDpsOverride ?? ''}
                            onChange={(e) =>
                              onSimChange({
                                attenuationMaxDpsOverride: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="wf-input h-8 px-2 font-mono text-[11px]"
                          />
                        </label>
                      </div>
                      {breakdown && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-[#8ea4bc]">
                          <span>Unattenuated DPS: <span className="text-[#e6eef7]">{Math.round(breakdown.unattenuatedTotalDps).toLocaleString()}</span></span>
                          <span>Attenuated DPS: <span className="text-[#cfb376]">{Math.round(breakdown.totalEffectiveDps).toLocaleString()}</span></span>
                          {breakdown.attenuationApplied && (
                            <span className="text-[#f87171]">−{(breakdown.attenuatedReductionPct * 100).toFixed(1)}% capped</span>
                          )}
                        </div>
                      )}
                      <p className="text-[10px] text-[#7e98b3]">
                        Update 40 MDPI/MDPS scale with enemy Max HP per player. Exact per-boss constants are unpublished; values are adjustable estimates.
                      </p>
                    </div>
                  )}
                </div>

                {/* Priority 3: Radial Falloff & Punch-Through */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-[#182230]">
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 font-semibold text-[#d8e0e8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(sim.radialFalloffEnabled)}
                        onChange={(e) => onSimChange({ radialFalloffEnabled: e.target.checked })}
                        className="accent-[#76afc2]"
                      />
                      <span>Radial Falloff {hasRadial ? `(${maxRadius}m ${profile.radialProfile?.verified ? 'verified' : 'est.'})` : '(No radial)'}</span>
                    </label>
                    {sim.radialFalloffEnabled && hasRadial && (
                      <div className="pl-5 space-y-1">
                        <label htmlFor={compact ? 'opt-rad-dist' : 'sim-rad-dist'} className="flex justify-between text-[#9cb3cc]">
                          <span>Target Distance</span>
                          <span className="font-mono tabular-nums text-[#e6eef7]">
                            {radialDist.toFixed(1)}m / {maxRadius}m
                          </span>
                        </label>
                        <input
                          id={compact ? 'opt-rad-dist' : 'sim-rad-dist'}
                          type="range"
                          min={0}
                          max={maxRadius}
                          step={0.1}
                          value={Math.min(radialDist, maxRadius)}
                          onChange={(e) => onSimChange({ radialDistanceMeters: Number(e.target.value) })}
                          className="w-full accent-[#76afc2] cursor-pointer"
                        />
                        {breakdown && (
                          <div className="font-mono text-[10px] text-[#8ea4bc]">
                            Direct: {Math.round(breakdown.directComponentDamage).toLocaleString()} · Radial ({Math.round(breakdown.radialFalloffMultiplier * 100)}%): {Math.round(breakdown.radialComponentDamage).toLocaleString()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 font-semibold text-[#d8e0e8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(sim.punchThroughEnabled)}
                        onChange={(e) => onSimChange({ punchThroughEnabled: e.target.checked })}
                        className="accent-[#76afc2]"
                      />
                      <span>Punch-Through Estimate (Line)</span>
                    </label>
                    {sim.punchThroughEnabled && (
                      <div className="pl-5 space-y-1">
                        <label htmlFor={compact ? 'opt-pt-t' : 'sim-pt-t'} className="flex justify-between text-[#9cb3cc]">
                          <span>Targets in Line</span>
                          <span className="font-mono tabular-nums text-[#e6eef7]">
                            {sim.punchThroughTargets ?? 2} req.
                          </span>
                        </label>
                        <input
                          id={compact ? 'opt-pt-t' : 'sim-pt-t'}
                          type="range"
                          min={1}
                          max={6}
                          step={1}
                          value={sim.punchThroughTargets ?? 2}
                          onChange={(e) => onSimChange({ punchThroughTargets: Number(e.target.value) })}
                          className="w-full accent-[#76afc2] cursor-pointer"
                        />
                        {breakdown && (
                          <div className="font-mono text-[10px] text-[#8ea4bc]">
                            PT {breakdown.punchThrough.toFixed(1)}m → {breakdown.punchThroughTargetsHit} hit ({Math.round(breakdown.punchThroughLineDamage).toLocaleString()} line dmg; no 3D physics)
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Priority 4: Gas & Blast Status-Cloud Estimates */}
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-[#d8e0e8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(sim.statusCloudEnabled)}
                      onChange={(e) => onSimChange({ statusCloudEnabled: e.target.checked })}
                      className="accent-[#4ade80]"
                    />
                    <Cloud className="w-3.5 h-3.5 text-[#4ade80]" aria-hidden="true" />
                    <span>Gas &amp; Blast Status-Cloud Estimates</span>
                  </label>
                  {sim.statusCloudEnabled && (
                    <div className="pl-5 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label htmlFor={compact ? 'opt-cl-t' : 'sim-cl-t'} className="flex justify-between text-[#9cb3cc] mb-1">
                            <span>Cluster Targets</span>
                            <span className="font-mono tabular-nums text-[#e6eef7]">{clusterTargets}</span>
                          </label>
                          <input
                            id={compact ? 'opt-cl-t' : 'sim-cl-t'}
                            type="range"
                            min={1}
                            max={8}
                            step={1}
                            value={clusterTargets}
                            onChange={(e) => onSimChange({ cloudTargetsCount: Number(e.target.value) })}
                            className="w-full accent-[#4ade80] cursor-pointer"
                          />
                        </div>
                        <div>
                          <label htmlFor={compact ? 'opt-cl-sp' : 'sim-cl-sp'} className="flex justify-between text-[#9cb3cc] mb-1">
                            <span>Target Spacing</span>
                            <span className="font-mono tabular-nums text-[#e6eef7]">{spacing.toFixed(1)}m</span>
                          </label>
                          <input
                            id={compact ? 'opt-cl-sp' : 'sim-cl-sp'}
                            type="range"
                            min={0.5}
                            max={5}
                            step={0.5}
                            value={spacing}
                            onChange={(e) => onSimChange({ cloudTargetSpacingMeters: Number(e.target.value) })}
                            className="w-full accent-[#4ade80] cursor-pointer"
                          />
                        </div>
                        <div>
                          <label htmlFor={compact ? 'opt-bl-st' : 'sim-bl-st'} className="flex justify-between text-[#9cb3cc] mb-1">
                            <span>Blast Stacks</span>
                            <span className="font-mono tabular-nums text-[#e6eef7]">
                              {blastStacks} ({blastStacks >= 10 ? '5m AoE' : '1.5s fuse'})
                            </span>
                          </label>
                          <input
                            id={compact ? 'opt-bl-st' : 'sim-bl-st'}
                            type="range"
                            min={1}
                            max={10}
                            step={1}
                            value={blastStacks}
                            onChange={(e) => onSimChange({ blastStacks: Number(e.target.value) })}
                            className="w-full accent-[#e09145] cursor-pointer"
                          />
                        </div>
                      </div>
                      {breakdown && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px] text-[#9cb3cc]">
                          <div>
                            Gas ({breakdown.gasRadiusMeters}m): Orig <span className="text-[#4ade80]">{Math.round(breakdown.gasOriginalTargetDps).toLocaleString()}</span> · Nearby ({breakdown.gasNearbyTargetsHit}) <span className="text-[#4ade80]">{Math.round(breakdown.gasNearbyTotalDps).toLocaleString()}</span> DPS
                          </div>
                          <div>
                            Blast ({breakdown.blastTriggerMode === 'early_10_stack_aoe' ? '5m AoE' : '1.5s Fuse'}): Orig <span className="text-[#e09145]">{Math.round(breakdown.blastOriginalTargetDps).toLocaleString()}</span> · Nearby ({breakdown.blastNearbyTargetsHit}) <span className="text-[#e09145]">{Math.round(breakdown.blastNearbyTotalDps).toLocaleString()}</span> DPS
                          </div>
                        </div>
                      )}
                      <p className="text-[10px] text-[#7e98b3]">
                        Assumes stationary enemies, ideal linear grouping, and continuous status application. Primary and nearby targets are separated to prevent double-counting.
                      </p>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      </details>
    </div>
  );
}
