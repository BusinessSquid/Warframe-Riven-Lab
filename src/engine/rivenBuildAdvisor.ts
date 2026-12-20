import {
  deriveScenarioSimPatch,
  getBuildObjectiveMeta,
  getSupportedBuildObjectives,
  resolveExtendedWeaponProfile,
} from '../data/weaponMechanicsRegistry';
import { RIVEN_STAT_META } from '../data/rivenPools';
import { calculateWeaponDamage } from './damageEngine';
import { assignPolaritiesAndForma, optimizeBuilds } from './optimizer';
import type {
  DamageBreakdown,
  Enemy,
  EquippedSlot,
  OptimizationObjective,
  OptimizedBuild,
  Riven,
  RivenImpactAnalysis,
  ScenarioMetricKind,
  ScenarioRecommendationRow,
  SimulationConfig,
  Weapon,
} from '../types/warframe';

function extractPrimaryMetric(bd: DamageBreakdown, kind: ScenarioMetricKind): number {
  switch (kind) {
    case 'single_shot':
      return bd.singleShotEffective;
    case 'burst_dps':
      return bd.burstDpsEffective;
    case 'sustained_direct_dps':
      return bd.sustainedDpsEffective;
    case 'status_dot_dps':
      return bd.statusDotDpsEffective;
    case 'gas_cloud_dps':
      return bd.gasOriginalTargetDps + bd.gasNearbyTotalDps;
    case 'blast_aoe_dps':
      return bd.blastOriginalTargetDps + bd.blastNearbyTotalDps;
    case 'line_pt_damage':
      return bd.punchThroughEnabled ? bd.punchThroughLineDamage : bd.radialComponentDamage + bd.directComponentDamage;
    case 'attenuated_dps':
    case 'sustained_total_dps':
    default:
      return bd.totalEffectiveDps;
  }
}

/**
 * Analyzes how the player's actual confirmed Riven impacts the optimal build for the selected
 * weapon, enemy, simulation settings, and objective.
 * Uses only real engine evaluations (no hardcoded stat advice).
 */
export function analyzeConfirmedRivenImpact(
  weapon: Weapon,
  riven: Riven,
  enemy: Enemy,
  sim: SimulationConfig,
  objective: OptimizationObjective,
  precomputedWithRiven?: OptimizedBuild,
  precomputedNoRiven?: OptimizedBuild
): RivenImpactAnalysis {
  const scenarioSim: SimulationConfig = {
    ...sim,
    ...deriveScenarioSimPatch(objective, weapon, enemy, sim),
  };

  const withRivenBuild =
    precomputedWithRiven ?? optimizeBuilds(weapon, riven, enemy, scenarioSim, objective, false)[0];
  const noRivenBuild =
    precomputedNoRiven ?? optimizeBuilds(weapon, null, enemy, scenarioSim, objective, false)[0];

  const withRivenScore = withRivenBuild.breakdown.objectiveScore;
  const noRivenScore = Math.max(1e-6, noRivenBuild.breakdown.objectiveScore);
  const withRivenDps = withRivenBuild.breakdown.totalEffectiveDps;
  const noRivenDps = Math.max(1e-6, noRivenBuild.breakdown.totalEffectiveDps);

  const deltaScorePercent = ((withRivenScore - noRivenScore) / noRivenScore) * 100;
  const deltaDpsPercent = ((withRivenDps - noRivenDps) / noRivenDps) * 100;

  // Test replacing each single mod in the optimal No-Riven build with the confirmed Riven
  let bestReplacedModId: string | null = null;
  let bestReplacedModName: string | null = null;
  let bestReplaceScore = -Infinity;

  for (const slot of noRivenBuild.slots) {
    if (!slot.mod) continue;
    const swappedSlots: EquippedSlot[] = noRivenBuild.slots.map((s) =>
      s.slotIndex === slot.slotIndex
        ? {
            slotIndex: s.slotIndex,
            isRiven: true,
            riven,
            effectiveDrain: riven.drain,
          }
        : { ...s }
    );
    const evaluated = calculateWeaponDamage(weapon, swappedSlots, enemy, scenarioSim, objective);
    if (evaluated.objectiveScore > bestReplaceScore) {
      bestReplaceScore = evaluated.objectiveScore;
      bestReplacedModId = slot.mod.id;
      bestReplacedModName = slot.mod.name;
    }
  }

  const replacedModGainPercent =
    bestReplaceScore > -Infinity ? ((bestReplaceScore - noRivenScore) / noRivenScore) * 100 : 0;

  // Compare actual mod sets between with-Riven and no-Riven optimal builds
  const withModIds = new Set(
    withRivenBuild.slots.filter((s) => !s.isRiven && s.mod).map((s) => s.mod!.id)
  );
  const noRivenModIds = new Set(
    noRivenBuild.slots.filter((s) => !s.isRiven && s.mod).map((s) => s.mod!.id)
  );

  const addedModsVsNoRiven = withRivenBuild.slots
    .filter((s) => !s.isRiven && s.mod && !noRivenModIds.has(s.mod.id))
    .map((s) => s.mod!.name);
  const droppedModsVsNoRiven = noRivenBuild.slots
    .filter((s) => !s.isRiven && s.mod && !withModIds.has(s.mod.id))
    .map((s) => s.mod!.name);
  const buildCompositionChanged = addedModsVsNoRiven.length > 0 || droppedModsVsNoRiven.length > 0;

  // Measure the real impact of the confirmed negative stat by comparing with vs without negative
  let negativeImpactPercent: number | null = null;
  let negativeImpactNote = 'No negative stat on this Riven.';
  if (riven.negative) {
    const negLabel = RIVEN_STAT_META[riven.negative.stat].label;
    const withoutNeg: Riven = { ...riven, negative: null };
    const slotsNoNeg = withRivenBuild.slots.map((s) =>
      s.isRiven ? { ...s, riven: withoutNeg } : { ...s }
    );
    const noNegScore = Math.max(
      1e-6,
      calculateWeaponDamage(weapon, slotsNoNeg, enemy, scenarioSim, objective).objectiveScore
    );
    const pct = ((withRivenScore - noNegScore) / noNegScore) * 100;
    negativeImpactPercent = Number(pct.toFixed(1));
    if (pct > 1) {
      negativeImpactNote = `−${negLabel} HELPS this objective by +${pct.toFixed(1)}% (e.g., Attrition or proc-weight shift).`;
    } else if (pct < -1) {
      negativeImpactNote = `−${negLabel} reduces score by ${pct.toFixed(1)}% on the equipped loadout.`;
    } else {
      negativeImpactNote = `−${negLabel} has negligible impact (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%) for this objective.`;
    }
  }

  // Detect real diminishing returns and weapon-specific interactions
  const extProfile = resolveExtendedWeaponProfile(weapon);
  const diminishingReturns: string[] = [];
  const equippedMods = withRivenBuild.slots.filter((s) => !s.isRiven && s.mod).map((s) => s.mod!);
  const posStats = new Set(riven.positives.map((p) => p.stat));

  if (posStats.has('damage')) {
    const hasBaseMod = equippedMods.some((m) => (m.stats.damage ?? 0) > 0);
    const hasMercilessOrDeadhead = scenarioSim.arcaneMode === 'merciless' || scenarioSim.arcaneMode === 'deadhead';
    if (hasBaseMod || hasMercilessOrDeadhead) {
      diminishingReturns.push(
        `+Damage on Riven stacks additively with ${[
          hasBaseMod ? 'base-damage mod(s)' : null,
          hasMercilessOrDeadhead ? `${scenarioSim.arcaneMode} arcane` : null,
        ]
          .filter(Boolean)
          .join(' and ')}.`
      );
    }
  }
  if (posStats.has('critChance') && extProfile.profileClass === 'attrition') {
    diminishingReturns.push(
      `+Critical Chance reduces Devouring/Devastating Attrition 21× non-crit proc rate on ${weapon.name}.`
    );
  }
  if (posStats.has('critChance') && equippedMods.some((m) => (m.stats.critChance ?? 0) > 0)) {
    diminishingReturns.push(
      `+Critical Chance stacks additively with equipped crit-chance mods (diminishing tier returns past 100%).`
    );
  }
  if (
    extProfile.directDamageShare < 0.5 &&
    equippedMods.some((m) => (m.stats.conditionalDamagePerStatus ?? 0) > 0)
  ) {
    diminishingReturns.push(
      `${weapon.name} deals ${Math.round((1 - extProfile.directDamageShare) * 100)}% radial damage, which does not scale with Galvanized Aptitude/CO.`
    );
  }
  if (
    extProfile.profileClass === 'aoe' &&
    (objective === 'headshot_damage' || objective === 'weakpoint_damage')
  ) {
    diminishingReturns.push(
      `Radial/explosive attacks on ${weapon.name} cannot trigger headshot or weak-point multipliers.`
    );
  }

  const positiveRoleSummary = riven.positives.map((p) => {
    const label = RIVEN_STAT_META[p.stat].label;
    if (p.stat === 'elementalToxin' || p.stat === 'elementalCold' || p.stat === 'elementalElectricity' || p.stat === 'elementalHeat') {
      return `+${p.value}% ${label}: supplies elemental weight & enables slot compression.`;
    }
    if (p.stat === 'multishot') {
      return `+${p.value}% ${label}: multiplies hits, status procs, and Hunter Munitions checks.`;
    }
    if (p.stat === 'critDamage') {
      return `+${p.value}% ${label}: scales every crit tier multiplier.`;
    }
    return `+${p.value}% ${label}`;
  });

  return {
    weaponId: weapon.id,
    rivenId: riven.id,
    objective,
    withRivenScore,
    noRivenScore,
    withRivenDps,
    noRivenDps,
    deltaDpsPercent: Number(deltaDpsPercent.toFixed(1)),
    deltaScorePercent: Number(deltaScorePercent.toFixed(1)),
    bestReplacedModId,
    bestReplacedModName,
    replacedModGainPercent: Number(replacedModGainPercent.toFixed(1)),
    addedModsVsNoRiven,
    droppedModsVsNoRiven,
    buildCompositionChanged,
    negativeImpactPercent,
    negativeImpactNote,
    diminishingReturns,
    positiveRoleSummary,
    withRivenBuild,
    noRivenBuild,
  };
}

/** Default compact scenario list evaluated in the Scenario Comparison Table (applicable scenarios only). */
const DEFAULT_SCENARIO_OBJECTIVES: OptimizationObjective[] = [
  'balanced_dps',
  'burst_dps',
  'sustained_dps',
  'max_crit',
  'headshot_damage',
  'weakpoint_damage',
  'status_output',
  'heat_armor_strip',
  'gas_area',
  'blast_area',
  'gunco_synergy',
  'radial_multi_target',
  'boss_attenuation',
];

/**
 * Evaluates applicable damage scenarios independently under each scenario's own documented assumptions.
 * Uses fast bounded search so comparing many scenarios stays responsive in the browser.
 */
export function evaluateScenarioMatrix(
  weapon: Weapon,
  riven: Riven | null,
  currentBuild: OptimizedBuild | null,
  enemy: Enemy,
  sim: SimulationConfig,
  objectives: OptimizationObjective[] = DEFAULT_SCENARIO_OBJECTIVES
): ScenarioRecommendationRow[] {
  const supported = getSupportedBuildObjectives(weapon, enemy);
  const supportMap = new Map(supported.map((s) => [s.value, s]));
  const rows: ScenarioRecommendationRow[] = [];

  for (const obj of objectives) {
    const meta = supportMap.get(obj) ?? getBuildObjectiveMeta(obj, weapon, enemy);
    if (!meta.applicable) continue;

    // Only evaluate Boss Attenuation automatically when enemy is a boss/attenuated OR user toggled it
    if (obj === 'boss_attenuation' && !enemy.isBoss && !enemy.hasAttenuation && !sim.attenuationEnabled) {
      continue;
    }

    const patch = deriveScenarioSimPatch(obj, weapon, enemy, sim);
    const scenarioSim: SimulationConfig = { ...sim, ...patch };

    const recList = optimizeBuilds(weapon, riven, enemy, scenarioSim, obj, true);
    const noRivenList = riven ? optimizeBuilds(weapon, null, enemy, scenarioSim, obj, true) : recList;
    const rec = recList[0];
    const base = noRivenList[0];
    if (!rec || !base) continue;

    const primaryValue = extractPrimaryMetric(rec.breakdown, meta.metricKind);
    const baseValue = Math.max(1e-6, extractPrimaryMetric(base.breakdown, meta.metricKind));
    const deltaVsNoRivenPercent = riven ? Number((((primaryValue - baseValue) / baseValue) * 100).toFixed(1)) : 0;

    let deltaVsCurrentPercent: number | null = null;
    if (currentBuild && currentBuild.weaponId === weapon.id) {
      const normalizedSlots = assignPolaritiesAndForma(currentBuild.slots, weapon.polaritySlots ?? []).updatedSlots;
      const curBd = calculateWeaponDamage(weapon, normalizedSlots, enemy, scenarioSim, obj);
      const curVal = extractPrimaryMetric(curBd, meta.metricKind);
      if (curVal > 0) {
        deltaVsCurrentPercent = Number((((primaryValue - curVal) / curVal) * 100).toFixed(1));
      }
    }

    rows.push({
      objective: obj,
      label: meta.label,
      supportLevel: meta.supportLevel,
      metricKind: meta.metricKind,
      metricLabel: meta.metricLabel,
      primaryValue,
      statusDotValue: rec.breakdown.statusDotDpsEffective,
      recommendedBuild: rec,
      noRivenBuild: base,
      deltaVsCurrentPercent,
      deltaVsNoRivenPercent,
      assumptionsSummary: meta.assumptionsNote,
      caveats: rec.breakdown.caveats.slice(0, 2),
      enemyId: enemy.id,
      enemyLevel: scenarioSim.enemyLevel,
      steelPath: scenarioSim.steelPath,
    });
  }

  return rows;
}
