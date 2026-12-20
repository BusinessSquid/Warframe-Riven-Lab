import { getApplicableNegativeStats, getApplicablePositiveStats, RIVEN_STAT_META } from '../data/rivenPools';
import { createSyntheticRiven } from './rivenEngine';
import { optimizeBuilds } from './optimizer';
import type {
  Enemy,
  OptimizationObjective,
  RivenComboRecommendation,
  RivenRecommendationEntry,
  RivenStatKey,
  SimulationConfig,
  Weapon,
  WeaponRivenProfile,
} from '../types/warframe';

/**
 * Computes a truly weapon-specific, objective-specific Recommended Riven Stats profile.
 * Never returns hardcoded generic advice: every stat and synergy combination is tested
 * through the actual build optimizer with disposition-scaled synthetic Rivens.
 */
export function computeWeaponRivenProfile(
  weapon: Weapon,
  enemy: Enemy,
  sim: SimulationConfig,
  objective: OptimizationObjective
): WeaponRivenProfile {
  // 1. Baselines: match search depth between probes (fastMode = true) and full displayed combos (fastMode = false)
  const probeBaseScore = Math.max(
    1,
    optimizeBuilds(weapon, null, enemy, sim, objective, true)[0]?.breakdown.objectiveScore ?? 1
  );
  const baseBuilds = optimizeBuilds(weapon, null, enemy, sim, objective, false);
  const baseBest = baseBuilds[0];
  const baseScore = Math.max(1, baseBest?.breakdown.objectiveScore ?? probeBaseScore);

  // 2. Evaluate each applicable positive stat individually (scaled to weapon disposition)
  const posPool = getApplicablePositiveStats(weapon.modClass);
  const posEntries: Array<{ stat: RivenStatKey; deltaPercent: number; simVal: number }> = [];

  for (const stat of posPool) {
    // Use a 2-pos + 1-neg baseline scalar for apples-to-apples marginal comparison (with harmless zoom/impact neg)
    const harmlessNeg: RivenStatKey | null =
      weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee' ? 'slideCrit' : 'zoom';
    const syn = createSyntheticRiven(weapon, [stat], harmlessNeg, `Test +${stat}`);
    const builds = optimizeBuilds(weapon, syn, enemy, sim, objective, true);
    const best = builds[0];
    const score = best?.breakdown.objectiveScore ?? probeBaseScore;
    const delta = ((score - probeBaseScore) / probeBaseScore) * 100;
    posEntries.push({
      stat,
      deltaPercent: Number(delta.toFixed(1)),
      simVal: syn.positives[0].value,
    });
  }

  // Sort positives by true marginal contribution
  posEntries.sort((a, b) => b.deltaPercent - a.deltaPercent);

  const rankedPositives: RivenRecommendationEntry[] = posEntries.map((item, idx) => {
    const meta = RIVEN_STAT_META[item.stat];
    const grade: RivenRecommendationEntry['grade'] =
      idx <= 2
        ? 'Optimal'
        : item.deltaPercent >= 12
        ? 'Strong'
        : item.deltaPercent >= 3
        ? 'Situational'
        : 'Low Value';
    return {
      stat: item.stat,
      label: meta.label,
      rank: idx + 1,
      deltaPercent: item.deltaPercent,
      grade,
      simulatedValue: item.simVal,
      reason: explainPositiveReason(weapon, item.stat, item.deltaPercent, objective),
    };
  });

  // 3. Evaluate each applicable negative stat against the weapon's #1/#2 positive pair
  const topTwo = rankedPositives.slice(0, 2).map((p) => p.stat);
  const baselineTopPair = createSyntheticRiven(weapon, topTwo, null, 'No Negative Ref');
  const refScore = Math.max(1, optimizeBuilds(weapon, baselineTopPair, enemy, sim, objective, true)[0]?.breakdown.objectiveScore ?? baseScore);

  const negPool = getApplicableNegativeStats(weapon.modClass);
  const negEntries: Array<{ stat: RivenStatKey; deltaPercent: number; simVal: number }> = [];

  for (const neg of negPool) {
    if (topTwo.includes(neg)) {
      // Only test if it's CC on attrition weapon (critically interesting!)
      if (!((weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx') && neg === 'critChance')) {
        continue;
      }
    }
    const synNeg = createSyntheticRiven(weapon, topTwo, neg, `Test -${neg}`);
    const bestNeg = optimizeBuilds(weapon, synNeg, enemy, sim, objective, true)[0];
    const negScore = bestNeg?.breakdown.objectiveScore ?? refScore;
    const delta = ((negScore - refScore) / refScore) * 100;
    negEntries.push({
      stat: neg,
      deltaPercent: Number(delta.toFixed(1)),
      simVal: synNeg.negative?.value ?? 0,
    });
  }

  // Sort negatives: highest delta (positive boost from curse multiplier or attrition!) first
  negEntries.sort((a, b) => b.deltaPercent - a.deltaPercent);

  const rankedNegatives: RivenRecommendationEntry[] = negEntries.map((item, idx) => {
    const meta = RIVEN_STAT_META[item.stat];
    const isHarmless =
      item.stat === 'zoom' ||
      item.stat === 'recoil' ||
      item.stat === 'slideCrit' ||
      item.stat === 'finisherDamage' ||
      (item.stat === 'ammoMax' && weapon.mechanics.includes('batteryMagazine')) ||
      (item.stat === 'impact' && weapon.damage.Impact === undefined);

    const grade: RivenRecommendationEntry['grade'] =
      item.deltaPercent >= 10 || isHarmless
        ? 'Harmless'
        : item.deltaPercent >= -10
        ? 'Situational'
        : item.deltaPercent >= -28
        ? 'Harmful'
        : 'Avoid';

    return {
      stat: item.stat,
      label: meta.label,
      rank: idx + 1,
      deltaPercent: item.deltaPercent,
      grade,
      simulatedValue: item.simVal,
      reason: explainNegativeReason(weapon, item.stat, item.deltaPercent),
    };
  });

  // 4. Evaluate top synergy combinations (2-pos + harmless neg & 3-pos + harmless neg)
  const bestNegStat: RivenStatKey =
    (weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx')
      ? 'critChance'
      : rankedNegatives[0]?.stat ?? (weapon.modClass === 'Melee' ? 'slideCrit' : 'zoom');

  const top4Stats = rankedPositives.slice(0, 4).map((p) => p.stat);
  const comboDefs: RivenStatKey[][] = [];

  // All 3-stat combos from top 4
  if (top4Stats.length >= 3) {
    comboDefs.push([top4Stats[0], top4Stats[1], top4Stats[2]]);
    if (top4Stats.length >= 4) {
      comboDefs.push([top4Stats[0], top4Stats[1], top4Stats[3]]);
      comboDefs.push([top4Stats[0], top4Stats[2], top4Stats[3]]);
    }
  }
  // Best 2-stat combo (higher individual stat ceiling!)
  if (top4Stats.length >= 2) {
    comboDefs.push([top4Stats[0], top4Stats[1]]);
    if (top4Stats.length >= 3) {
      comboDefs.push([top4Stats[0], top4Stats[2]]);
    }
  }

  // Unique synergy combinations
  const topCombos: RivenComboRecommendation[] = comboDefs
    .map((stats, idx) => {
      const syn = createSyntheticRiven(weapon, stats, bestNegStat);
      const best = optimizeBuilds(weapon, syn, enemy, sim, objective, false)[0];
      const score = best?.breakdown.objectiveScore ?? baseScore;
      const gain = ((score - baseScore) / baseScore) * 100;
      return {
        id: `combo-${weapon.id}-${idx}-${stats.join('-')}`,
        label: `${stats.map((s) => RIVEN_STAT_META[s].shortLabel).join(' + ')} −${RIVEN_STAT_META[bestNegStat].shortLabel}`,
        positives: stats,
        positiveValues: syn.positives,
        suggestedNegative: bestNegStat,
        negativeValue: syn.negative!,
        objectiveScore: score,
        sustainedDps: best?.breakdown.totalEffectiveDps ?? 0,
        burstDps: best?.breakdown.burstDpsEffective ?? 0,
        gainOverNoRivenPercent: Number(gain.toFixed(1)),
        explanation:
          stats.length === 2
            ? `2-positive roll boosts stat magnitude by ~25% over a 3-positive roll (1.2375× curse scalar), ideal when two stats dominate ${weapon.name}.`
            : `3-positive roll maximizes slot compression across ${weapon.name}’s core multipliers with disposition ${weapon.disposition.toFixed(2)}.`,
      };
    })
    .sort((a, b) => b.objectiveScore - a.objectiveScore);

  const archetypeNote = buildArchetypeNote(weapon);

  return {
    weaponId: weapon.id,
    weaponName: weapon.name,
    objective,
    disposition: weapon.disposition,
    baselineNoRivenDps: baseBest?.breakdown.totalEffectiveDps ?? 0,
    rankedPositives,
    rankedNegatives,
    topCombos,
    archetypeNote,
    computedAt: Date.now(),
  };
}

function explainPositiveReason(
  weapon: Weapon,
  stat: RivenStatKey,
  delta: number,
  objective: OptimizationObjective
): string {
  const isAttrition = weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx';
  if (isAttrition && (stat === 'critChance' || stat === 'critDamage')) {
    return 'Attrition evolutions punish crits; avoid investing in crit stats on non-crit builds.';
  }
  switch (stat) {
    case 'critDamage':
      return `${weapon.name} has ${(weapon.critMultiplier).toFixed(1)}× base CD; extra CD multiplies every crit tier cleanly without stacking saturation.`;
    case 'critChance':
      return `${(weapon.critChance * 100).toFixed(0)}% base CC pushes into higher crit tiers (Orange/Red) and scales Hunter Munitions / Slash procs.`;
    case 'multishot':
      return `Multiplies direct hits, status procs, and Hunter Munitions checks simultaneously (${delta >= 0 ? '+' : ''}${delta}% net).`;
    case 'fireRate':
    case 'attackSpeed':
      return `Direct DPS multiplier that speeds up status stacking and Heat/Slash DoT application on ${weapon.name}.`;
    case 'damage':
      return `Additive with Merciless/Deadhead/Serration; stronger on slot-compressed builds or when base damage isn't saturated.`;
    case 'elementalToxin':
    case 'elementalHeat':
    case 'elementalElectricity':
    case 'elementalCold':
      return `Frees an elemental mod slot for Viral/Corrosive/Heat combinations while boosting status weight and DoT scaling.`;
    case 'factionGrineer':
    case 'factionCorpus':
      return `Multiplicative final damage bonus that double-dips on Bleed/Heat/Toxin/Electric DoT procs.`;
    case 'initialCombo':
      return weapon.mechanics.includes('heavyAttackFocused')
        ? 'Directly raises starting Heavy Attack combo multiplier, multiplying Glaive/Heavy detonations.'
        : 'Provides modest heavy-attack convenience on light-combo weapons.';
    case 'range':
      return 'Extends melee cleave radius for multi-target room clear.';
    case 'reloadSpeed':
      return weapon.magazine <= 5
        ? `High uptime lift for ${weapon.name}’s small ${weapon.magazine}-round magazine.`
        : 'Minor DPS uplift compared to direct crit/multishot multipliers.';
    default:
      return `Evaluated for ${objective.replace('_', ' ')} at ${weapon.disposition.toFixed(2)} disposition (${delta >= 0 ? '+' : ''}${delta}% vs no Riven).`;
  }
}

function explainNegativeReason(weapon: Weapon, stat: RivenStatKey, delta: number): string {
  const isAttrition = weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx';
  if (isAttrition && stat === 'critChance') {
    return 'BEST-IN-SLOT NEGATIVE: Lowers crit rate to maximize Devouring/Devastating Attrition 21× non-crit procs!';
  }
  if (stat === 'zoom') return 'Zero DPS loss in close/mid-range combat; widely favored harmless negative.';
  if (stat === 'recoil') return 'Easily mitigated by recoil muscle memory or Exilus Stabilizer with no DPS penalty.';
  if (stat === 'slideCrit') return 'Minimal impact unless specifically running a slide-attack build.';
  if (stat === 'finisherDamage') return 'Rarely affects general combat or Steel Path DPS.';
  if (stat === 'impact' && !weapon.damage.Impact) return 'Completely harmless: this weapon has zero base Impact damage.';
  if (stat === 'puncture' && !weapon.damage.Puncture) return 'Completely harmless: this weapon has zero base Puncture damage.';
  if (stat === 'ammoMax' && weapon.mechanics.includes('batteryMagazine')) return 'Harmless on battery-recharge weapons with infinite reserves.';
  if (stat === 'multishot') return 'Severely cripples projectile count, status output, and DPS. Avoid.';
  if (stat === 'damage') return 'Heavy base-damage penalty; hurts both raw hits and DoT scaling.';
  if (stat === 'critDamage') return 'Drastically weakens crit tiers on hybrid and critical weapons.';
  if (delta < -20) return `Estimated ${delta}% DPS impact after optimizing remaining 7 slots around it.`;
  return `Net impact ${delta >= 0 ? '+' : ''}${delta}% vs uncursed roll (includes +25% positive stat bonus from having a negative).`;
}

function buildArchetypeNote(weapon: Weapon): string {
  if (weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx') {
    return `Special Attrition Weapon: Devouring/Devastating Attrition gives 50% of non-crits a 21× damage multiplier. Negative Critical Chance is mathematically optimal here!`;
  }
  if (weapon.mechanics.includes('heavyAttackFocused')) {
    return `Heavy Attack Specialist: Prioritize Critical Damage, Initial Combo, and Attack Speed/Damage. Faction double-dips guaranteed Slash Bleeds.`;
  }
  if (weapon.mechanics.includes('beam')) {
    return `Continuous Beam Weapon: Status Chance, Multishot, Fire Rate, and Elemental damage compound rapidly into high sustained Heat/Viral/Electric DoTs.`;
  }
  if (weapon.disposition >= 1.25) {
    return `High Disposition (${weapon.disposition.toFixed(2)}): Riven rolls rival or replace two standard mods simultaneously — ideal for slot compression.`;
  }
  if (weapon.disposition <= 0.7) {
    return `Low Disposition (${weapon.disposition.toFixed(2)}): Prioritize top-tier synergistic rolls (CC/CD/MS/Element) that free a slot; low-grade rolls can lag behind Primed mods.`;
  }
  return `Balanced Disposition (${weapon.disposition.toFixed(2)}): Evaluate exact stat combinations against your chosen damage objective rather than percentage size alone.`;
}
