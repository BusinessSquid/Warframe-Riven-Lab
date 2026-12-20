import { getModDrainAtRank, getModStatScale } from '../data/mods';
import { scaleEnemyStats } from '../data/enemies';
import { resolveWeaponMechanicProfile } from '../data/weaponMechanicsRegistry';
import { DEFAULT_CUSTOM_ATTENUATION_PROFILE, getAttenuationProfileForEnemy } from '../data/attenuationProfiles';
import {
  computeDamageAttenuation,
  computeGasAndBlastCloudEstimates,
  computeGunCoMultipliers,
  computePunchThroughEstimate,
  computeRadialFalloffMultiplier,
} from './advancedMechanics';
import type {
  CritTierBreakdown,
  DamageBreakdown,
  DamageElement,
  ElementalDamageEntry,
  Enemy,
  EquippedSlot,
  FormulaStep,
  HeatStripMode,
  HitLocationMode,
  Mod,
  OptimizationObjective,
  Riven,
  RivenStatKey,
  SimulationConfig,
  Weapon,
} from '../types/warframe';

type PrimaryElement = 'Heat' | 'Cold' | 'Electricity' | 'Toxin';

const ELEMENT_COMBOS: Record<string, DamageElement> = {
  'Heat+Cold': 'Blast',
  'Cold+Heat': 'Blast',
  'Heat+Electricity': 'Radiation',
  'Electricity+Heat': 'Radiation',
  'Heat+Toxin': 'Gas',
  'Toxin+Heat': 'Gas',
  'Cold+Electricity': 'Magnetic',
  'Electricity+Cold': 'Magnetic',
  'Cold+Toxin': 'Viral',
  'Toxin+Cold': 'Viral',
  'Electricity+Toxin': 'Corrosive',
  'Toxin+Electricity': 'Corrosive',
};

const RIVEN_TO_PRIMARY_ELEMENT: Partial<Record<RivenStatKey, PrimaryElement>> = {
  elementalHeat: 'Heat',
  elementalCold: 'Cold',
  elementalElectricity: 'Electricity',
  elementalToxin: 'Toxin',
};

const PRIMARY_ELEMENT_ORDER: PrimaryElement[] = ['Heat', 'Cold', 'Electricity', 'Toxin'];

function isPrimaryElement(el: DamageElement): el is PrimaryElement {
  return el === 'Heat' || el === 'Cold' || el === 'Electricity' || el === 'Toxin';
}

export function getViralMultiplier(stacks: number): number {
  const s = Math.max(0, Math.min(10, Math.round(stacks)));
  if (s === 0) return 1.0;
  return 2.0 + (s - 1) * 0.25; // 1 stack = +100% (2.0x), 10 stacks = +325% (4.25x)
}

/**
 * Verified Warframe Heat armor-strip ramp curve (single Heat proc, base 1.0x Status Duration).
 * Source: https://wiki.warframe.com/w/Status_Effect (verified 2026-12-20).
 *   0.0s .. <0.5s -> 0%
 *   0.5s .. <1.0s -> 15%
 *   1.0s .. <1.5s -> 30%
 *   1.5s .. <2.0s -> 40%
 *   >= 2.0s       -> 50% (maximum strip from Heat; extra procs refresh duration / add DoT only)
 */
export function getHeatArmorStripPercent(elapsedSeconds: number): number {
  const t = Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0);
  if (t >= 2.0) return 0.5;
  if (t >= 1.5) return 0.4;
  if (t >= 1.0) return 0.3;
  if (t >= 0.5) return 0.15;
  return 0.0;
}

/**
 * Exact time-averaged Heat armor strip over combat duration [0, T] seconds
 * by integrating the piecewise-constant Heat ramp step curve.
 */
export function getAverageHeatArmorStripPercent(combatDurationSeconds: number): number {
  const T = Math.max(0, Number.isFinite(combatDurationSeconds) ? combatDurationSeconds : 0);
  if (T <= 0) return 0;
  const segments: Array<[number, number, number]> = [
    [0.0, 0.5, 0.0],
    [0.5, 1.0, 0.15],
    [1.0, 1.5, 0.3],
    [1.5, 2.0, 0.4],
    [2.0, Infinity, 0.5],
  ];
  let area = 0;
  for (const [start, end, val] of segments) {
    if (T <= start) break;
    const hi = Math.min(T, end);
    area += (hi - start) * val;
  }
  return area / T;
}

/**
 * Computes remaining enemy armor and DR using post-Jade Shadows 2,700 cap
 * and multiplicative stacking between external non-Heat strip and Heat strip.
 * Source: https://wiki.warframe.com/w/Armor & https://wiki.warframe.com/w/Status_Effect (verified 2026-12-20).
 */
export function computeArmorAfterStrips(
  scaledArmor: number,
  otherStripPercent0to100: number,
  heatStripFraction0to1: number
): {
  armorBeforeStrip: number;
  otherStripFraction: number;
  heatStripFraction: number;
  armorAfterOtherStrip: number;
  effectiveArmor: number;
  effectiveArmorDR: number;
  totalStripFraction: number;
} {
  const armorBeforeStrip = Math.min(2700, Math.max(0, Math.round(scaledArmor)));
  const otherStripFraction = Math.max(0, Math.min(1, otherStripPercent0to100 / 100));
  const heatStripFraction = Math.max(0, Math.min(0.5, heatStripFraction0to1));

  if (armorBeforeStrip === 0) {
    return {
      armorBeforeStrip: 0,
      otherStripFraction,
      heatStripFraction,
      armorAfterOtherStrip: 0,
      effectiveArmor: 0,
      effectiveArmorDR: 0,
      totalStripFraction: 0,
    };
  }

  const armorAfterOtherStrip = armorBeforeStrip * (1 - otherStripFraction);
  const effectiveArmor = Math.min(2700, Math.max(0, Math.round(armorAfterOtherStrip * (1 - heatStripFraction))));
  const effectiveArmorDR = effectiveArmor > 0 ? effectiveArmor / (effectiveArmor + 300) : 0;
  const totalStripFraction = 1 - effectiveArmor / armorBeforeStrip;

  return {
    armorBeforeStrip,
    otherStripFraction,
    heatStripFraction,
    armorAfterOtherStrip: Math.round(armorAfterOtherStrip),
    effectiveArmor,
    effectiveArmorDR,
    totalStripFraction,
  };
}

export const HIT_LOCATION_LABELS: Record<HitLocationMode, string> = {
  expected: 'Expected Mix',
  body: 'Body Shot',
  headshot: 'Headshot',
  weakpoint: 'Weak Point',
  critical_headshot: 'Critical Headshot',
  critical_weakpoint: 'Critical Weak Point',
};

/**
 * Pure closed-form Warframe hit-location + critical-headshot multiplier calculation.
 * Avoids double-counting crit chance or treating every headshot as a guaranteed crit.
 *
 * Verified rules (https://wiki.warframe.com/w/Critical_Hit, verified 2026-12-20):
 * - Body shot: avgCritMult * 1.0
 * - Non-crit headshot: headMult * (1 + hsBonus + wpBonus)
 * - Crit headshot: critMult * headMult * (1 + hsBonus + wpBonus) * 2.0 (intrinsic 2x bonus!)
 * - Non-head weak point: critMult * nonHeadWpMult * (1 + wpBonus) (NO 2x crit-headshot bonus, NO Deadhead bonus!)
 * - Radial / explosive-only weapons ignore headshot/weak-point multipliers (1.0x).
 */
export function computeLocationalMultiplier(params: {
  mode: HitLocationMode;
  critChance: number;
  critMultiplier: number;
  avgCritMult: number;
  headshotRate: number;
  weakpointRate: number;
  modHeadshotBonus: number;
  modWeakpointBonus: number;
  enemy: Enemy;
  isMelee: boolean;
  isRadialExcluded: boolean;
}): {
  combinedCritAndLocationMult: number;
  appliedLocationalMult: number;
  critHeadshotBonusMult: number;
  headshotBaseMult: number;
  weakpointBaseMult: number;
  effectiveHeadShare: number;
  isForcedCritTier: boolean;
  statusNote: string;
} {
  const {
    mode,
    critChance,
    critMultiplier,
    avgCritMult,
    headshotRate,
    weakpointRate,
    modHeadshotBonus,
    modWeakpointBonus,
    enemy,
    isMelee,
    isRadialExcluded,
  } = params;

  const cc = Math.max(0, critChance);
  const cm = Math.max(1, critMultiplier);
  const p0 = Math.max(0, 1 - cc); // probability of white (non-crit) hit

  const weakpointType = enemy.weakpointType ?? (enemy.weakpointMult > 1 ? 'head' : 'none');
  const enemyHasHead = weakpointType === 'head';
  const enemyHasNonHeadWp = weakpointType === 'non_head';
  const headshotBaseMult = enemyHasHead ? (enemy.headshotMult ?? enemy.weakpointMult ?? 1) : 1;
  const weakpointBaseMult = enemyHasNonHeadWp
    ? (enemy.nonHeadWeakpointMult ?? enemy.weakpointMult ?? 1)
    : enemyHasHead
    ? headshotBaseMult
    : 1;

  // Cannot score locational bonuses on radial/explosive-only hits or melee baseline
  if (isMelee || isRadialExcluded || mode === 'body') {
    const isForcedCrit = mode === 'critical_headshot' || mode === 'critical_weakpoint';
    const critOnly = isForcedCrit ? (cc < 1 ? cm : avgCritMult) : avgCritMult;
    const statusNote = isMelee
      ? 'Melee attacks use body-shot baseline (headshot geometry excluded).'
      : isRadialExcluded
      ? 'Radial/explosive weapon ignores headshot, weak-point, and 2× critical-headshot bonuses.'
      : 'Body shot selected: 1.0× location multiplier, no headshot or weak-point bonuses.';
    return {
      combinedCritAndLocationMult: critOnly,
      appliedLocationalMult: 1.0,
      critHeadshotBonusMult: 1.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: 0,
      isForcedCritTier: isForcedCrit && cc < 1,
      statusNote,
    };
  }

  // Exact expectation for a single hit landing on a head (natural CC split between non-crit and crit tiers)
  const headLocFactor = headshotBaseMult * (1 + modHeadshotBonus + modWeakpointBonus);
  const expectedHeadHit = enemyHasHead
    ? p0 * headLocFactor + (avgCritMult - p0) * (headLocFactor * 2.0)
    : avgCritMult;

  // Exact expectation for a single hit landing on a non-head weak point (no 2x crit-headshot bonus, no Deadhead bonus)
  const nonHeadWpLocFactor = weakpointBaseMult * (1 + modWeakpointBonus);
  const expectedNonHeadWpHit = enemyHasNonHeadWp
    ? avgCritMult * nonHeadWpLocFactor
    : avgCritMult;

  if (mode === 'headshot') {
    if (!enemyHasHead) {
      return {
        combinedCritAndLocationMult: avgCritMult,
        appliedLocationalMult: 1.0,
        critHeadshotBonusMult: 1.0,
        headshotBaseMult,
        weakpointBaseMult,
        effectiveHeadShare: 0,
        isForcedCritTier: false,
        statusNote: `${enemy.name} has a non-head weak point (${enemy.weakpointLabel ?? 'no head'}); headshot bonus does not apply.`,
      };
    }
    const appliedLoc = avgCritMult > 0 ? expectedHeadHit / avgCritMult : headLocFactor;
    return {
      combinedCritAndLocationMult: expectedHeadHit,
      appliedLocationalMult: appliedLoc,
      critHeadshotBonusMult: cc > 0 ? 2.0 : 1.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: 1,
      isForcedCritTier: false,
      statusNote:
        cc > 0
          ? `Head hit (${headshotBaseMult.toFixed(1)}×) with natural ${(Math.min(1, cc) * 100).toFixed(0)}% crit rate receiving 2× critical-headshot bonus on crits only.`
          : `Non-critical headshot: ${headshotBaseMult.toFixed(1)}× head multiplier without the 2× critical-headshot bonus.`,
    };
  }

  if (mode === 'weakpoint') {
    if (enemyHasHead) {
      const appliedLoc = avgCritMult > 0 ? expectedHeadHit / avgCritMult : headLocFactor;
      return {
        combinedCritAndLocationMult: expectedHeadHit,
        appliedLocationalMult: appliedLoc,
        critHeadshotBonusMult: cc > 0 ? 2.0 : 1.0,
        headshotBaseMult,
        weakpointBaseMult,
        effectiveHeadShare: 1,
        isForcedCritTier: false,
        statusNote: `${enemy.weakpointLabel ?? 'Head'} is a head weak point: receives head (${headshotBaseMult.toFixed(1)}×), weak-point mods, and 2× crit-headshot bonus on crits.`,
      };
    }
    if (enemyHasNonHeadWp) {
      return {
        combinedCritAndLocationMult: expectedNonHeadWpHit,
        appliedLocationalMult: nonHeadWpLocFactor,
        critHeadshotBonusMult: 1.0,
        headshotBaseMult,
        weakpointBaseMult,
        effectiveHeadShare: 0,
        isForcedCritTier: false,
        statusNote: `${enemy.weakpointLabel ?? 'Non-head weak point'}: ${weakpointBaseMult.toFixed(1)}× base × weak-point mods. No 2× crit-headshot or headshot-only bonus.`,
      };
    }
    return {
      combinedCritAndLocationMult: avgCritMult,
      appliedLocationalMult: 1.0,
      critHeadshotBonusMult: 1.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: 0,
      isForcedCritTier: false,
      statusNote: `${enemy.name} has no weak-point bonus configured.`,
    };
  }

  if (mode === 'critical_headshot') {
    const forcedCrit = cc < 1 ? cm : avgCritMult;
    const isForced = cc < 1;
    if (!enemyHasHead) {
      return {
        combinedCritAndLocationMult: forcedCrit,
        appliedLocationalMult: 1.0,
        critHeadshotBonusMult: 1.0,
        headshotBaseMult,
        weakpointBaseMult,
        effectiveHeadShare: 0,
        isForcedCritTier: isForced,
        statusNote: `${enemy.name} has no head weak point; critical hit evaluated without headshot or 2× crit-headshot bonus.`,
      };
    }
    const combined = forcedCrit * headLocFactor * 2.0;
    return {
      combinedCritAndLocationMult: combined,
      appliedLocationalMult: headLocFactor * 2.0,
      critHeadshotBonusMult: 2.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: 1,
      isForcedCritTier: isForced,
      statusNote: isForced
        ? `Forced Tier 1 yellow crit (${cm.toFixed(2)}×) × head (${headLocFactor.toFixed(2)}×) × 2× crit-headshot bonus.`
        : `Guaranteed crit tier avg (${avgCritMult.toFixed(2)}×) × head (${headLocFactor.toFixed(2)}×) × 2× crit-headshot bonus.`,
    };
  }

  if (mode === 'critical_weakpoint') {
    const forcedCrit = cc < 1 ? cm : avgCritMult;
    const isForced = cc < 1;
    if (enemyHasHead) {
      const combined = forcedCrit * headLocFactor * 2.0;
      return {
        combinedCritAndLocationMult: combined,
        appliedLocationalMult: headLocFactor * 2.0,
        critHeadshotBonusMult: 2.0,
        headshotBaseMult,
        weakpointBaseMult,
        effectiveHeadShare: 1,
        isForcedCritTier: isForced,
        statusNote: `${enemy.weakpointLabel ?? 'Head'} crit weak-point hit: crit (${forcedCrit.toFixed(2)}×) × ${headLocFactor.toFixed(2)}× × 2× crit-headshot bonus.`,
      };
    }
    if (enemyHasNonHeadWp) {
      const combined = forcedCrit * nonHeadWpLocFactor;
      return {
        combinedCritAndLocationMult: combined,
        appliedLocationalMult: nonHeadWpLocFactor,
        critHeadshotBonusMult: 1.0,
        headshotBaseMult,
        weakpointBaseMult,
        effectiveHeadShare: 0,
        isForcedCritTier: isForced,
        statusNote: `${enemy.weakpointLabel ?? 'Non-head weak point'} crit hit: crit (${forcedCrit.toFixed(2)}×) × ${nonHeadWpLocFactor.toFixed(2)}×. No 2× crit-headshot bonus.`,
      };
    }
    return {
      combinedCritAndLocationMult: forcedCrit,
      appliedLocationalMult: 1.0,
      critHeadshotBonusMult: 1.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: 0,
      isForcedCritTier: isForced,
      statusNote: `${enemy.name} has no weak-point multiplier; evaluated as standard critical hit.`,
    };
  }

  // 'expected' probability-weighted mix across body and head / weak point
  const hsRate = Math.max(0, Math.min(1, headshotRate));
  const wpRate = Math.max(0, Math.min(1, weakpointRate));

  if (enemyHasHead) {
    const combined = (1 - hsRate) * avgCritMult + hsRate * expectedHeadHit;
    const appliedLoc = avgCritMult > 0 ? combined / avgCritMult : 1;
    return {
      combinedCritAndLocationMult: combined,
      appliedLocationalMult: appliedLoc,
      critHeadshotBonusMult: hsRate > 0 && cc > 0 ? 2.0 : 1.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: hsRate,
      isForcedCritTier: false,
      statusNote: `Expected mix: ${Math.round(hsRate * 100)}% head (${headshotBaseMult.toFixed(1)}× + 2× on crits) / ${Math.round((1 - hsRate) * 100)}% body.`,
    };
  }
  if (enemyHasNonHeadWp) {
    const combined = (1 - wpRate) * avgCritMult + wpRate * expectedNonHeadWpHit;
    const appliedLoc = avgCritMult > 0 ? combined / avgCritMult : 1;
    return {
      combinedCritAndLocationMult: combined,
      appliedLocationalMult: appliedLoc,
      critHeadshotBonusMult: 1.0,
      headshotBaseMult,
      weakpointBaseMult,
      effectiveHeadShare: 0,
      isForcedCritTier: false,
      statusNote: `Expected mix: ${Math.round(wpRate * 100)}% non-head weak point (${weakpointBaseMult.toFixed(1)}×, no 2× crit-headshot bonus) / ${Math.round((1 - wpRate) * 100)}% body.`,
    };
  }

  return {
    combinedCritAndLocationMult: avgCritMult,
    appliedLocationalMult: 1.0,
    critHeadshotBonusMult: 1.0,
    headshotBaseMult,
    weakpointBaseMult,
    effectiveHeadShare: 0,
    isForcedCritTier: false,
    statusNote: `${enemy.name} has no weak point multiplier; expected mix equals body-shot damage.`,
  };
}

export function computeCritTiers(critChance: number, critMultiplier: number): {
  avgCritMult: number;
  tiers: CritTierBreakdown[];
} {
  const cc = Math.max(0, critChance);
  const cm = Math.max(1.0, critMultiplier);

  // Expected multiplier formula: 1 + CC * (CM - 1) (exact for all tiers in Warframe!)
  const avgCritMult = 1 + cc * (cm - 1);

  const floorTier = Math.floor(cc);
  const remainder = cc - floorTier;

  const tiers: CritTierBreakdown[] = [];
  const tierName = (t: number) => {
    if (t === 0) return 'Normal (White)';
    if (t === 1) return 'Crit (Yellow)';
    if (t === 2) return 'Super (Orange)';
    if (t === 3) return 'Red Crit (T3)';
    return `Tier ${t} Red!!`;
  };

  if (remainder < 0.9999 && (1 - remainder) > 0.0001) {
    tiers.push({
      tier: floorTier,
      label: tierName(floorTier),
      probability: Number((1 - remainder).toFixed(4)),
      multiplier: Number((1 + floorTier * (cm - 1)).toFixed(3)),
    });
  }
  if (remainder > 0.0001 || floorTier === 0) {
    const t = floorTier + 1;
    if (remainder > 0.0001) {
      tiers.push({
        tier: t,
        label: tierName(t),
        probability: Number(remainder.toFixed(4)),
        multiplier: Number((1 + t * (cm - 1)).toFixed(3)),
      });
    }
  }
  if (tiers.length === 0) {
    tiers.push({
      tier: floorTier,
      label: tierName(floorTier),
      probability: 1,
      multiplier: Number((1 + floorTier * (cm - 1)).toFixed(3)),
    });
  }

  return { avgCritMult, tiers };
}

export function getElementalLabelFromSlots(
  weapon: Weapon,
  orderedItems: Array<{ mod?: Mod; riven?: Riven }>
): string[] {
  const sequence: PrimaryElement[] = [];
  const seen = new Set<PrimaryElement>();
  const push = (el: PrimaryElement) => {
    if (!seen.has(el)) {
      seen.add(el);
      sequence.push(el);
    }
  };
  for (const item of orderedItems) {
    if (item.riven) {
      for (const p of item.riven.positives) {
        const el = RIVEN_TO_PRIMARY_ELEMENT[p.stat];
        if (el) push(el);
      }
    } else if (item.mod) {
      for (const el of PRIMARY_ELEMENT_ORDER) {
        const k = el.toLowerCase() as 'heat' | 'cold' | 'electricity' | 'toxin';
        if ((item.mod.stats[k] ?? 0) > 0) push(el);
      }
    }
  }
  // Innate primary elements combine last
  for (const el of Object.keys(weapon.damage) as DamageElement[]) {
    if (isPrimaryElement(el) && (weapon.damage[el] ?? 0) > 0) {
      push(el);
    }
  }
  const out: string[] = [];
  for (let i = 0; i < sequence.length; i += 2) {
    if (i + 1 < sequence.length) {
      out.push(ELEMENT_COMBOS[`${sequence[i]}+${sequence[i + 1]}`]);
    } else {
      out.push(sequence[i]);
    }
  }
  return out;
}

export function calculateWeaponDamage(
  weapon: Weapon,
  slots: EquippedSlot[],
  enemy: Enemy,
  sim: SimulationConfig,
  objective: OptimizationObjective = 'steel_path',
  exilusMod?: Mod
): DamageBreakdown {
  const log: string[] = [];
  const caveats: string[] = [];
  const formulas: FormulaStep[] = [];

  // 1. Apply active Incarnon evolutions to base weapon stats
  let baseTotal = weapon.totalBaseDamage;
  let baseCC = weapon.critChance;
  let baseCD = weapon.critMultiplier;
  let baseSC = weapon.statusChance;
  let baseFR = weapon.fireRate;
  let baseReload = weapon.reload;
  let baseMultishot = weapon.multishot;
  let baseRange = weapon.range ?? 0;

  if (weapon.incarnonEvolutions) {
    for (const evo of weapon.incarnonEvolutions) {
      if (sim.activeIncarnonEvolutions[evo.tier] === evo.name) {
        if (evo.bonuses.baseDamageFlat) baseTotal += evo.bonuses.baseDamageFlat;
        if (evo.bonuses.critChanceFlat) baseCC = Math.max(0.01, baseCC + evo.bonuses.critChanceFlat);
        if (evo.bonuses.critMultiplierFlat) baseCD += evo.bonuses.critMultiplierFlat;
        if (evo.bonuses.statusChanceFlat) baseSC += evo.bonuses.statusChanceFlat;
        if (evo.bonuses.fireRateMult) baseFR *= 1 + evo.bonuses.fireRateMult;
        if (evo.bonuses.reloadSpeedMult) baseReload /= 1 + evo.bonuses.reloadSpeedMult;
        if (evo.bonuses.multishotFlat) baseMultishot += evo.bonuses.multishotFlat;
        if (evo.bonuses.rangeFlat) baseRange += evo.bonuses.rangeFlat;
        log.push(`Incarnon Evo T${evo.tier}: ${evo.name} applied`);
      }
    }
  }

  // Scale individual base damage proportions if Incarnon added flat damage
  const origTotal = weapon.totalBaseDamage > 0 ? weapon.totalBaseDamage : 1;
  const baseDamageRatio = baseTotal / origTotal;
  const baseDamageMap: Partial<Record<DamageElement, number>> = {};
  for (const [k, v] of Object.entries(weapon.damage) as Array<[DamageElement, number]>) {
    if (v && v > 0) baseDamageMap[k] = v * baseDamageRatio;
  }

  // 2. Collect modifiers from equipped slots + optional exilus
  let addBaseDmg = 0;
  let addMultishot = 0;
  let addCC = 0;
  let addCD = 0;
  let addSC = 0;
  let addSD = 0;
  let addFR = 0;
  let addReload = 0;
  let addMag = 0;
  let addPT = 0;
  let addRange = 0;
  let addInitialCombo = 0;
  let addFaction = 0;
  let addImpact = 0;
  let addPuncture = 0;
  let addSlash = 0;
  let condDmgPerStatus = 0;
  let bleedOnCritChance = 0;
  let forcedBleedOnImpactChance = 0;
  let modHeadshotBonus = 0;
  let modWeakpointBonus = 0;
  let statusDamageBonus = 0;
  let standaloneCorrosiveBonus = 0;
  let tauBonus = 0;
  let rivenIncluded = false;

  const isMelee = weapon.category === 'Melee' || weapon.modClass === 'Melee';
  const isHeavyAttack = isMelee && weapon.mechanics.includes('heavyAttackFocused');
  const activeCombo = isMelee ? Math.max(1, sim.comboMultiplier) : 1;
  const hitLocationMode: HitLocationMode = sim.hitLocation ?? 'expected';
  const isRadialExcluded = weapon.mechanics.includes('noHeadshot') || weapon.mechanics.includes('explosive');
  const enemyHasHead = (enemy.weakpointType ?? (enemy.weakpointMult > 1 ? 'head' : 'none')) === 'head';
  const conditionalHeadshotShare =
    isMelee || isRadialExcluded || !enemyHasHead
      ? 0
      : hitLocationMode === 'headshot' || hitLocationMode === 'critical_headshot'
      ? 1.0
      : hitLocationMode === 'body'
      ? 0
      : hitLocationMode === 'weakpoint' || hitLocationMode === 'critical_weakpoint'
      ? 1.0
      : Math.max(0, Math.min(1, sim.headshotRate));

  // Ordered elemental additions (respecting Warframe slot ordering)
  const modElementOrder: Array<{ element: PrimaryElement; amount: number }> = [];
  const addModElement = (el: PrimaryElement, amount: number) => {
    if (amount === 0) return;
    modElementOrder.push({ element: el, amount });
  };

  // Arcane bonuses (Steel Path primary/secondary standard)
  if (sim.includeConditionals && !isMelee && sim.arcaneMode !== 'none') {
    addBaseDmg += 3.6; // Primary/Secondary Merciless / Deadhead / Dexterity at max stacks
    if (sim.arcaneMode === 'merciless') addReload += 0.3;
    if (sim.arcaneMode === 'deadhead') modHeadshotBonus += 0.3;
    log.push(`Arcane (${sim.arcaneMode}): +360% additive base damage`);
  }

  const allSlots = exilusMod
    ? [...slots, { slotIndex: 8, mod: exilusMod, rank: exilusMod.maxRank, effectiveDrain: getModDrainAtRank(exilusMod, exilusMod.maxRank) }]
    : slots;

  for (const slot of allSlots) {
    if (slot.isRiven && slot.riven) {
      rivenIncluded = true;
      const r = slot.riven;
      const rankScale = r.statsAreBaseRank && r.maxRank > 0 ? (r.rank + 1) / (r.maxRank + 1) : 1;
      const allEntries = [...r.positives, ...(r.negative ? [r.negative] : [])];
      // Preserve Riven element order (reverse inside Warframe UI usually combines bottom-to-top, here top-to-bottom explicitly logged)
      for (const entry of allEntries) {
        const pct = (entry.value / 100) * rankScale;
        const flat = entry.value * rankScale;
        switch (entry.stat) {
          case 'damage': addBaseDmg += pct; break;
          case 'multishot': addMultishot += pct; break;
          case 'critChance': addCC += pct * (isHeavyAttack ? 2 : 1); break;
          case 'critDamage': addCD += pct; break;
          case 'statusChance': addSC += pct; break;
          case 'statusDuration': addSD += pct; break;
          case 'fireRate':
          case 'attackSpeed': addFR += pct; break;
          case 'reloadSpeed': addReload += pct; break;
          case 'magazineCapacity': addMag += pct; break;
          case 'punchThrough': addPT += flat; break;
          case 'range': addRange += flat; break;
          case 'initialCombo': addInitialCombo += flat; break;
          case 'impact': addImpact += pct; break;
          case 'puncture': addPuncture += pct; break;
          case 'slash': addSlash += pct; break;
          case 'elementalHeat': addModElement('Heat', pct); break;
          case 'elementalCold': addModElement('Cold', pct); break;
          case 'elementalElectricity': addModElement('Electricity', pct); break;
          case 'elementalToxin': addModElement('Toxin', pct); break;
          case 'factionGrineer':
            if (enemy.faction === 'Grineer') addFaction += pct;
            break;
          case 'factionCorpus':
            if (enemy.faction === 'Corpus') addFaction += pct;
            break;
          case 'factionInfested':
            if (enemy.faction === 'Infested') addFaction += pct;
            break;
          default:
            break;
        }
      }
      log.push(`Riven locked in slot ${slot.slotIndex + 1}: ${r.rivenName ?? r.weaponName}`);
    } else if (slot.mod) {
      const m = slot.mod;
      const scale = getModStatScale(m, slot.rank ?? m.maxRank);
      const s = m.stats;
      if (s.damage) addBaseDmg += s.damage * scale;
      if (s.multishot) addMultishot += s.multishot * scale;
      if (s.critChance) {
        const heavyMult = s.critChanceHeavyDouble && isHeavyAttack ? 2 : 1;
        addCC += s.critChance * scale * heavyMult;
      }
      if (s.critDamage) addCD += s.critDamage * scale;
      if (s.statusChance) addSC += s.statusChance * scale;
      if (s.statusDuration) addSD += s.statusDuration * scale;
      if (s.fireRate) addFR += s.fireRate * scale * (weapon.archetype === 'bow' ? (s.fireRate > 0 ? 2 : 2) : 1);
      if (s.attackSpeed) addFR += s.attackSpeed * scale * (m.conditional && !sim.includeConditionals ? 0 : 1);
      if (s.reloadSpeed) addReload += s.reloadSpeed * scale;
      if (s.magazineCapacity) addMag += s.magazineCapacity * scale;
      if (s.punchThrough) addPT += s.punchThrough * scale;
      if (s.range) addRange += s.range * scale;
      if (s.initialCombo) addInitialCombo += s.initialCombo * scale;
      if (s.impact) addImpact += s.impact * scale;
      if (s.puncture) addPuncture += s.puncture * scale;
      if (s.slash) addSlash += s.slash * scale;
      if (s.heat) addModElement('Heat', s.heat * scale);
      if (s.cold) addModElement('Cold', s.cold * scale);
      if (s.electricity) addModElement('Electricity', s.electricity * scale);
      if (s.toxin) addModElement('Toxin', s.toxin * scale);
      if (s.corrosive) standaloneCorrosiveBonus += s.corrosive * scale;
      if (s.tau) tauBonus += s.tau * scale;
      if (s.bleedOnCrit) bleedOnCritChance += s.bleedOnCrit * scale;
      if (s.forcedBleedOnImpact) forcedBleedOnImpactChance += s.forcedBleedOnImpact * scale * (baseFR < 2.5 ? 2 : 1);
      if (s.headshotMultiplier) modHeadshotBonus += s.headshotMultiplier * scale;
      if (s.weakpointDamage) modWeakpointBonus += s.weakpointDamage * scale;
      if (s.statusDamage) statusDamageBonus += s.statusDamage * scale;

      if (s.factionGrineer && enemy.faction === 'Grineer') addFaction += s.factionGrineer * scale;
      if (s.factionCorpus && enemy.faction === 'Corpus') addFaction += s.factionCorpus * scale;
      if (s.factionInfested && enemy.faction === 'Infested') addFaction += s.factionInfested * scale;
      if (s.factionCorrupted && enemy.faction === 'Corrupted') addFaction += s.factionCorrupted * scale;
      if (s.factionMurmur && enemy.faction === 'Murmur') addFaction += s.factionMurmur * scale;
      if (s.factionSentient && enemy.faction === 'Sentient') addFaction += s.factionSentient * scale;

      if (sim.includeConditionals) {
        if (s.conditionalMultishotOnKill) addMultishot += s.conditionalMultishotOnKill * scale;
        if (s.conditionalDamagePerStatus) condDmgPerStatus += s.conditionalDamagePerStatus * scale;
        if (s.conditionalCritOnKill && conditionalHeadshotShare > 0.15) {
          addCC += s.conditionalCritOnKill * scale * Math.min(1, conditionalHeadshotShare * 1.4);
        }
        if (s.critChancePerCombo) addCC += s.critChancePerCombo * scale * (activeCombo - 1);
        if (s.statusChancePerCombo) addSC += s.statusChancePerCombo * scale * (activeCombo - 1);
        if (m.id === 'galvanized-steel') addCD += 1.2 * scale;
      }
    }
  }

  // 3. Base Damage & Weapon-Specific GunCO / Condition Overload (via typed registry)
  const weaponProfile = resolveWeaponMechanicProfile(weapon);
  const expectedActiveStatuses = Math.max(0, Number.isFinite(sim.expectedActiveStatuses) ? (sim.expectedActiveStatuses as number) : 3.5);
  const gunCoResult = computeGunCoMultipliers({
    baseDamageBonus: addBaseDmg,
    condDmgPerStatus,
    expectedActiveStatuses,
    gunCoMode: weaponProfile.gunCoMode,
    directDamageShare: weaponProfile.directDamageShare,
  });

  const radialFalloffEnabled = Boolean(sim.radialFalloffEnabled);
  const radialDistanceMeters = Math.max(0, Number.isFinite(sim.radialDistanceMeters) ? (sim.radialDistanceMeters as number) : 0);
  const radialShare = 1 - weaponProfile.directDamageShare;
  const radialFalloffMult = computeRadialFalloffMultiplier(
    radialDistanceMeters,
    weaponProfile.radialProfile,
    radialFalloffEnabled && radialShare > 0
  );

  const directTotalBaseMult = gunCoResult.directAdditiveBaseMult * gunCoResult.directGunCoMult;
  const radialTotalBaseMult = gunCoResult.radialAdditiveBaseMult * gunCoResult.radialGunCoMult;
  const effectiveBaseMultWithFalloff =
    weaponProfile.directDamageShare * directTotalBaseMult +
    radialShare * radialTotalBaseMult * radialFalloffMult;

  const additiveBaseMult = gunCoResult.directAdditiveBaseMult;
  const gunCoMult = gunCoResult.directGunCoMult;
  const combinedBaseMultForDamage = effectiveBaseMultWithFalloff;

  if (gunCoResult.gunCoBonusRaw > 0) {
    log.push(
      `GunCO/CO (${weaponProfile.gunCoMode}, direct share ${Math.round(weaponProfile.directDamageShare * 100)}%): +${(gunCoResult.gunCoBonusRaw * 100).toFixed(0)}% at ${expectedActiveStatuses} statuses`
    );
  }
  if (radialFalloffEnabled && radialShare > 0) {
    log.push(
      `Radial falloff at ${radialDistanceMeters.toFixed(1)}m: ${(radialFalloffMult * 100).toFixed(0)}% radial retained`
    );
  }

  // 4. Elemental combination (Warframe HCET / slot-order)
  const elementTotals: Partial<Record<PrimaryElement, number>> = {};
  const orderedPrimaryElements: PrimaryElement[] = [];
  for (const item of modElementOrder) {
    elementTotals[item.element] = Math.max(0, (elementTotals[item.element] ?? 0) + item.amount);
    if (!orderedPrimaryElements.includes(item.element)) {
      orderedPrimaryElements.push(item.element);
    }
  }
  // Innate primary elements combine LAST
  for (const el of Object.keys(baseDamageMap) as DamageElement[]) {
    if (isPrimaryElement(el) && (baseDamageMap[el] ?? 0) > 0 && !orderedPrimaryElements.includes(el)) {
      orderedPrimaryElements.push(el);
    }
  }

  const finalElementValues: Partial<Record<DamageElement, number>> = {};
  const finalElementalBonusTotal =
    Object.values(elementTotals).reduce((a, b) => a + (b ?? 0), 0) +
    standaloneCorrosiveBonus +
    tauBonus;

  // Add physical damage (with IPS mods)
  const baseImpact = baseDamageMap.Impact ?? 0;
  const basePuncture = baseDamageMap.Puncture ?? 0;
  const baseSlash = baseDamageMap.Slash ?? 0;

  if (baseImpact > 0) finalElementValues.Impact = baseImpact * Math.max(0, 1 + addImpact);
  if (basePuncture > 0) finalElementValues.Puncture = basePuncture * Math.max(0, 1 + addPuncture);
  if (baseSlash > 0) finalElementValues.Slash = baseSlash * Math.max(0, 1 + addSlash);

  // Add innate combined elements directly
  for (const [el, val] of Object.entries(baseDamageMap) as Array<[DamageElement, number]>) {
    if (el !== 'Impact' && el !== 'Puncture' && el !== 'Slash' && !isPrimaryElement(el) && val > 0) {
      finalElementValues[el] = (finalElementValues[el] ?? 0) + val;
    }
  }

  // Combine ordered primary elements in pairs
  for (let i = 0; i < orderedPrimaryElements.length; i += 2) {
    if (i + 1 < orderedPrimaryElements.length) {
      const e1 = orderedPrimaryElements[i];
      const e2 = orderedPrimaryElements[i + 1];
      const combo = ELEMENT_COMBOS[`${e1}+${e2}`];
      const v1 = Math.max(0, (baseDamageMap[e1] ?? 0) + baseTotal * (elementTotals[e1] ?? 0));
      const v2 = Math.max(0, (baseDamageMap[e2] ?? 0) + baseTotal * (elementTotals[e2] ?? 0));
      if (v1 + v2 > 0) finalElementValues[combo] = (finalElementValues[combo] ?? 0) + v1 + v2;
    } else {
      const e1 = orderedPrimaryElements[i];
      const v1 = Math.max(0, (baseDamageMap[e1] ?? 0) + baseTotal * (elementTotals[e1] ?? 0));
      if (v1 > 0) finalElementValues[e1] = (finalElementValues[e1] ?? 0) + v1;
    }
  }

  // Standalone combined / Tau elemental mods (Caustic series & Sensate series)
  // Do NOT combine with slot-ordered primary elements (Heat/Cold/Electricity/Toxin).
  if (standaloneCorrosiveBonus > 0) {
    finalElementValues.Corrosive = (finalElementValues.Corrosive ?? 0) + baseTotal * standaloneCorrosiveBonus;
    log.push(`Standalone Corrosive mod bonus: +${(standaloneCorrosiveBonus * 100).toFixed(0)}% (does not combine)`);
  }
  if (tauBonus > 0) {
    finalElementValues.Tau = (finalElementValues.Tau ?? 0) + baseTotal * tauBonus;
    log.push(`Tau damage mod bonus: +${(tauBonus * 100).toFixed(0)}%`);
  }

  const rawPelletPreBase = Object.values(finalElementValues).reduce((a, b) => a + (b ?? 0), 0);
  const rawPelletTotal = rawPelletPreBase * combinedBaseMultForDamage;

  // 5. Critical, Multishot, Fire Rate, Reload, Status
  const finalCC = Math.max(0, baseCC * Math.max(0, 1 + addCC));
  const finalCD = Math.max(1.0, baseCD * Math.max(0.2, 1 + addCD));
  const finalMultishot = isMelee ? 1 : Math.max(0.1, baseMultishot * Math.max(0.1, 1 + addMultishot));
  const finalFR = Math.max(0.15, baseFR * Math.max(0.15, 1 + addFR));
  const finalMag = isMelee ? 1 : Math.max(1, Math.round(weapon.magazine * Math.max(0.2, 1 + addMag)));
  const finalReload = isMelee ? 0 : weapon.reload <= 0 ? 0 : weapon.reload / Math.max(0.2, 1 + addReload);
  const finalSC = Math.max(0, baseSC * Math.max(0, 1 + addSC));
  const finalSD = Math.max(0.1, 1 + addSD);
  const finalPT = Math.max(0, weapon.punchThrough + addPT);
  const finalRange = Math.max(0, baseRange + addRange);
  const finalInitialCombo = Math.round(Math.max(0, addInitialCombo));
  const meleeComboMult = isHeavyAttack
    ? Math.max(1, 1 + Math.floor(finalInitialCombo / 20))
    : isMelee
    ? 1 + (activeCombo - 1) * 0.25
    : 1;

  const { avgCritMult, tiers: critTiers } = computeCritTiers(finalCC, finalCD);

  // Special Zariman Incarnon Devouring / Devastating Attrition mechanic (50% non-crit = +2000% dmg)
  let attritionMultiplier = 1.0;
  const isAttritionWeapon = weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx';
  if (isAttritionWeapon) {
    const nonCritChance = Math.max(0, 1 - finalCC);
    // Expected damage boost from 50% of non-crits hitting for 21x (+2000%)
    const nonCritExpected = nonCritChance * (0.5 * 1 + 0.5 * 21);
    const critExpected = Math.min(1, finalCC) * avgCritMult;
    const combinedExpected = nonCritExpected + critExpected;
    attritionMultiplier = combinedExpected / avgCritMult;
    log.push(
      `Attrition Evolution active: non-crit chance ${(nonCritChance * 100).toFixed(1)}% -> effective crit/attrition mult ${combinedExpected.toFixed(2)}x`
    );
  }

  const effectiveCritAndAttrition = avgCritMult * attritionMultiplier;

  // Faction multiplier (exact final multiplicative term)
  const factionMult = Math.max(0.1, 1 + addFaction);

  // Weakpoint / Headshot / Critical Headshot multiplier (separates non-head weak points, crit tier, 2x crit-headshot bonus, radial AoE)
  const locational = computeLocationalMultiplier({
    mode: hitLocationMode,
    critChance: finalCC,
    critMultiplier: finalCD,
    avgCritMult,
    headshotRate: sim.headshotRate,
    weakpointRate: sim.weakpointRate ?? sim.headshotRate,
    modHeadshotBonus,
    modWeakpointBonus,
    enemy,
    isMelee,
    isRadialExcluded,
  });

  // Combine attrition multiplier cleanly only when not forcing a guaranteed crit hit
  const effectiveCritAndLocationMult =
    locational.combinedCritAndLocationMult * (locational.isForcedCritTier ? 1.0 : attritionMultiplier);
  const headshotMult = locational.appliedLocationalMult;

  // 6. Enemy Scaling & Time-Dependent Heat Armor-Strip + Multiplicative Stacking
  const scaled = scaleEnemyStats(enemy, sim.enemyLevel, sim.steelPath);
  const weaponHasHeatStatus = (finalElementValues.Heat ?? 0) > 0 && finalSC > 0;
  const resolvedHeatStripMode: HeatStripMode =
    sim.heatStripMode ??
    (sim.heatStripEnabled === false ? 'off' : 'steady_state');
  const heatStripEnabled =
    sim.heatStripEnabled === true
      ? resolvedHeatStripMode !== 'off'
      : sim.heatStripEnabled === false
      ? false
      : resolvedHeatStripMode === 'max' ||
        sim.heatStacks > 0 ||
        (resolvedHeatStripMode === 'timed' && (sim.heatProcTimeSeconds ?? 0) > 0) ||
        (weaponHasHeatStatus && sim.includeConditionals);

  const heatProcTimeSeconds = Math.max(0, Number.isFinite(sim.heatProcTimeSeconds) ? (sim.heatProcTimeSeconds as number) : 2.0);
  const combatDurationSeconds = Math.max(0.5, Number.isFinite(sim.combatDurationSeconds) ? (sim.combatDurationSeconds as number) : 10);

  const heatStripPercent = !heatStripEnabled || resolvedHeatStripMode === 'off'
    ? 0
    : resolvedHeatStripMode === 'timed'
    ? getHeatArmorStripPercent(heatProcTimeSeconds)
    : 0.5;

  const armorResult = computeArmorAfterStrips(scaled.armor, sim.armorStripPercent, heatStripPercent);
  const effectiveArmor = armorResult.effectiveArmor;
  const effectiveArmorDR = armorResult.effectiveArmorDR;

  // Compute time-averaged Heat ramp strip for sustained ramp DPS transparency
  const heatRampAvgStripPercent =
    heatStripEnabled && resolvedHeatStripMode !== 'off'
      ? resolvedHeatStripMode === 'timed'
        ? getAverageHeatArmorStripPercent(combatDurationSeconds)
        : 0.5
      : 0;
  const rampArmorResult = computeArmorAfterStrips(scaled.armor, sim.armorStripPercent, heatRampAvgStripPercent);

  const viralMult = getViralMultiplier(sim.viralStacks);
  const effectiveHealthAfterViral = scaled.health / viralMult;
  const enemyEHP = scaled.shields + effectiveHealthAfterViral / Math.max(0.05, 1 - effectiveArmorDR);

  // 7. Per-element damage, resistance mitigation & DoT estimation
  // Verified Warframe status math (wiki.warframe.com/wiki/Damage):
  //   - Expected procs/shot already includes multishot (finalSC * finalMultishot * share).
  //   - Therefore each DoT proc's tick MUST use per-PELLET modded base damage (never per-shot with multishot!)
  //     to avoid double-counting multishot.
  //   - Steady-state DoT DPS = procsPerSec * totalDamagePerProc:
  //       Slash (Bleed): 0.35 * moddedBase * (1+faction)^2 * avgCrit * viral * elementalist, 6 ticks over 6s * SD.
  //       Heat:          0.50 * moddedBase * (1+heatMods) * (1+faction)^2 * avgCrit * armor * res * viral * elementalist, 6 ticks over 6s * SD.
  //       Toxin:         0.50 * moddedBase * (1+toxinMods) * (1+faction)^2 * avgCrit * armor * res * viral * elementalist, 6 ticks over 6s * SD (bypasses shields).
  //       Electricity:   0.50 * moddedBase * (1+elecMods) * (1+faction)^2 * avgCrit * armor * res * viral * elementalist, 1 instant + 6 ticks over 6s * SD.
  const elementalDistribution: ElementalDamageEntry[] = [];
  const totalBaseForShare = Math.max(0.001, rawPelletPreBase);
  const expectedProcsPerShot = finalSC * finalMultishot;
  const elementalistMult = 1 + statusDamageBonus;

  let weightedDirectHitEffective = 0;
  let weightedDirectHitRampEffective = 0;
  let weightedDirectHitNoArmorMitigation = 0;
  let totalDotDpsEffective = 0;
  const moddedBasePerPellet = baseTotal * combinedBaseMultForDamage * meleeComboMult;

  for (const [el, val] of Object.entries(finalElementValues) as Array<[DamageElement, number]>) {
    if (!val || val <= 0) continue;
    const share = val / totalBaseForShare;
    const elemDmgPerShot = val * combinedBaseMultForDamage * finalMultishot * meleeComboMult;
    const resistanceBonus = enemy.resistances[el] ?? 0; // +0.5 vuln, -0.5 resist
    const resMult = Math.max(0.1, 1 + resistanceBonus);

    // True damage bypasses armor; Toxin bypasses shields to hit health directly (no invented 1.25x bonus).
    const armorMult = el === 'True' ? 1 : 1 - effectiveArmorDR;
    const rampArmorMult = el === 'True' ? 1 : 1 - rampArmorResult.effectiveArmorDR;
    const directMitigation = resMult * armorMult * viralMult;

    weightedDirectHitEffective += elemDmgPerShot * directMitigation;
    weightedDirectHitRampEffective += elemDmgPerShot * resMult * rampArmorMult * viralMult;
    weightedDirectHitNoArmorMitigation += elemDmgPerShot * resMult * viralMult;

    const procsPerShot = expectedProcsPerShot * share;
    const procsPerSec = procsPerShot * finalFR;
    let dotTick = 0;

    if (el === 'Slash') {
      // Bleed ignores armor & does not scale with elemental/IPS mods.
      dotTick =
        0.35 *
        moddedBasePerPellet *
        factionMult *
        factionMult *
        effectiveCritAndAttrition *
        viralMult *
        elementalistMult;
      totalDotDpsEffective += procsPerSec * dotTick * (6 * finalSD);
    } else if (el === 'Heat') {
      const heatPct = elementTotals.Heat ?? 0;
      dotTick =
        0.5 *
        moddedBasePerPellet *
        (1 + heatPct) *
        factionMult *
        factionMult *
        effectiveCritAndAttrition *
        (1 - effectiveArmorDR) *
        resMult *
        viralMult *
        elementalistMult;
      totalDotDpsEffective += procsPerSec * dotTick * (6 * finalSD);
    } else if (el === 'Toxin') {
      const toxPct = elementTotals.Toxin ?? 0;
      dotTick =
        0.5 *
        moddedBasePerPellet *
        (1 + toxPct) *
        factionMult *
        factionMult *
        effectiveCritAndAttrition *
        (1 - effectiveArmorDR) *
        resMult *
        viralMult *
        elementalistMult;
      totalDotDpsEffective += procsPerSec * dotTick * (6 * finalSD);
    } else if (el === 'Electricity') {
      const elecPct = elementTotals.Electricity ?? 0;
      dotTick =
        0.5 *
        moddedBasePerPellet *
        (1 + elecPct) *
        factionMult *
        factionMult *
        effectiveCritAndAttrition *
        (1 - effectiveArmorDR) *
        resMult *
        viralMult *
        elementalistMult;
      // Electricity procs deal an immediate tick plus 6 ticks over 6s * SD (continuous approx: 1 + 6 * SD).
      totalDotDpsEffective += procsPerSec * dotTick * (1 + 6 * finalSD);
    }

    elementalDistribution.push({
      element: el,
      damage: elemDmgPerShot * effectiveCritAndAttrition * factionMult,
      share,
      statusWeight: share,
      procsPerShot,
      dotDamagePerTick: dotTick,
    });
  }

  elementalDistribution.sort((a, b) => b.damage - a.damage);

  // Forced Bleed procs (Hunter Munitions, Internal Bleeding/Hemorrhage, Glaive Prime heavy!)
  // Hunter Munitions rolls once per pellet (capped at 100% crit chance per pellet — super-crits do not multi-roll).
  let forcedBleedProcsPerShot = 0;
  if (bleedOnCritChance > 0) {
    forcedBleedProcsPerShot += Math.min(1, finalCC) * bleedOnCritChance * finalMultishot;
  }
  if (forcedBleedOnImpactChance > 0) {
    const impactShare = (finalElementValues.Impact ?? 0) / totalBaseForShare;
    forcedBleedProcsPerShot += expectedProcsPerShot * impactShare * forcedBleedOnImpactChance;
  }
  if (weapon.mechanics.includes('forcedSlash')) {
    forcedBleedProcsPerShot += 1.0 * finalMultishot;
  }
  if (forcedBleedProcsPerShot > 0) {
    // Forced Bleed uses per-pellet modded base damage (no double-counted locational multiplier here; direct hits show locational scaling separately).
    const bleedTick =
      0.35 *
      moddedBasePerPellet *
      factionMult *
      factionMult *
      effectiveCritAndAttrition *
      viralMult *
      elementalistMult;
    const forcedBleedDps = forcedBleedProcsPerShot * finalFR * bleedTick * (6 * finalSD);
    totalDotDpsEffective += forcedBleedDps;
    log.push(
      `Forced Slash procs: ${forcedBleedProcsPerShot.toFixed(2)}/shot (+${Math.round(forcedBleedDps).toLocaleString()} steady-state armor-ignoring Bleed DPS)`
    );
  }

  // Transparent simulation caveats
  if (enemy.hasAttenuation) {
    caveats.push(
      `${enemy.name} uses dynamic damage attenuation in live Warframe; values represent pre-attenuation theoretical output.`
    );
  }
  if (enemy.headshotExceptionNote) {
    caveats.push(enemy.headshotExceptionNote);
  }
  if (isRadialExcluded) {
    caveats.push(
      'Radial/explosive weapon excludes headshot, weak-point, and 2× critical-headshot bonuses (radial splash does not trigger headshots in Warframe).'
    );
  } else if (weapon.mechanics.includes('aoe')) {
    caveats.push(
      'Hybrid AoE / chain-beam weapon: direct primary hits benefit from headshots/weak points; secondary chain/radial spread ignores locational bonuses.'
    );
  }
  if (heatStripEnabled && heatStripPercent > 0) {
    caveats.push(
      resolvedHeatStripMode === 'timed'
        ? `Heat armor strip simulated at ${heatProcTimeSeconds.toFixed(1)}s (${Math.round(heatStripPercent * 100)}% strip; stacks multiplicatively with external strip). Ramp average over ${combatDurationSeconds.toFixed(1)}s is ${(heatRampAvgStripPercent * 100).toFixed(1)}%.`
        : 'Heat armor strip (50% max) assumes steady-state full ramp (≥2.0s active burn).'
    );
    if (Math.abs(finalSD - 1.0) > 0.05) {
      caveats.push(
        `Status Duration is ${(finalSD * 100).toFixed(0)}%; Heat ramp milestone timing shown uses standard base 0.5s intervals (wiki.warframe.com/w/Status_Effect).`
      );
    }
  }
  if (sim.includeConditionals) {
    caveats.push(
      'Conditional stacks (Galvanized/Arcane/CO/Blood Rush) are modeled at full combat uptime.'
    );
  }
  if (finalElementValues.Gas || finalElementValues.Blast) {
    caveats.push(
      'Gas/Blast AoE status cloud damage is not simulated; only direct hits and Slash/Heat/Toxin/Electric DoTs are included.'
    );
  }
  if (weapon.category === 'Exalted') {
    caveats.push('Exalted weapons cannot equip Riven mods in-game; simulated slot is provided for comparison only.');
  }

  const rawDamagePerShot =
    rawPelletTotal * finalMultishot * meleeComboMult * effectiveCritAndLocationMult * factionMult;

  const effectiveDamagePerShot =
    weightedDirectHitEffective * effectiveCritAndLocationMult * factionMult;

  const effectiveDamagePerShotRamp =
    weightedDirectHitRampEffective * effectiveCritAndLocationMult * factionMult;

  const directDamageNoMitigation =
    weightedDirectHitNoArmorMitigation * effectiveCritAndLocationMult * factionMult;

  // Separate direct vs radial share of effective single-shot damage for transparent display
  const directShareRatio =
    effectiveBaseMultWithFalloff > 0
      ? (weaponProfile.directDamageShare * directTotalBaseMult) / effectiveBaseMultWithFalloff
      : weaponProfile.directDamageShare;
  const directComponentDamage = effectiveDamagePerShot * directShareRatio;
  const radialComponentDamage = effectiveDamagePerShot * (1 - directShareRatio);

  const burstDpsRaw = rawDamagePerShot * finalFR;
  const burstDpsEffective = effectiveDamagePerShot * finalFR;

  // Sustained DPS with magazine & reload downtime
  const magDuration = isMelee || weapon.magazine >= 900 || finalReload <= 0 ? 1 : finalMag / finalFR;
  const cycleTime = isMelee || weapon.magazine >= 900 || finalReload <= 0 ? 1 : magDuration + finalReload;
  const uptimeFactor = isMelee || weapon.magazine >= 900 || finalReload <= 0 ? 1 : magDuration / cycleTime;

  const sustainedDpsRaw = burstDpsRaw * uptimeFactor;
  const sustainedDpsEffective = burstDpsEffective * uptimeFactor;
  const sustainedRampDpsEffective = effectiveDamagePerShotRamp * finalFR * uptimeFactor;
  const statusDotDpsEffective = totalDotDpsEffective * (isMelee ? 1 : uptimeFactor) * (enemy.isBoss && enemy.id.includes('eidolon') ? 0 : 1);
  const unattenuatedTotalDps = sustainedDpsEffective + statusDotDpsEffective;
  const unattenuatedSingleShot = effectiveDamagePerShot;

  // Optional Boss Damage Attenuation (Update 40 MDPI/MDPS proportional to Max HP)
  const attenProfile = getAttenuationProfileForEnemy(enemy.id) ?? DEFAULT_CUSTOM_ATTENUATION_PROFILE;
  const attenuationEnabled = Boolean(sim.attenuationEnabled);
  const attenResult = computeDamageAttenuation({
    enabled: attenuationEnabled,
    scaledMaxHealth: scaled.health,
    unattenuatedSingleShot,
    unattenuatedTotalDps,
    profile: attenProfile,
    customMaxDpiOverride: sim.attenuationMaxDpiOverride,
    customMaxDpsOverride: sim.attenuationMaxDpsOverride,
  });

  const singleShotEffective = attenResult.attenuatedSingleShot;
  const totalEffectiveDps = attenResult.attenuatedTotalDps;
  const ttk = totalEffectiveDps > 0 ? enemyEHP / totalEffectiveDps : 9999;

  // Optional deterministic Punch-Through estimate (skipped unless enabled)
  const ptEstimate = computePunchThroughEstimate({
    enabled: Boolean(sim.punchThroughEnabled),
    directHitDamage: directComponentDamage,
    weaponPunchThroughMeters: finalPT,
    requestedTargets: sim.punchThroughTargets ?? 2,
  });

  // Optional simplified Gas & Blast status-cloud estimates (skipped unless enabled)
  const gasEntry = elementalDistribution.find((e) => e.element === 'Gas');
  const blastEntry = elementalDistribution.find((e) => e.element === 'Blast');
  const cloudEstimate = computeGasAndBlastCloudEstimates({
    enabled: Boolean(sim.statusCloudEnabled),
    moddedBasePerPellet,
    factionMult,
    critAndAttritionMult: effectiveCritAndAttrition,
    viralMult,
    elementalistMult,
    armorDR: effectiveArmorDR,
    statusDuration: finalSD,
    uptimeFactor: isMelee ? 1 : uptimeFactor,
    fireRate: finalFR,
    gasProcsPerShot: gasEntry?.procsPerShot ?? 0,
    blastProcsPerShot: blastEntry?.procsPerShot ?? 0,
    gasStacks: 10,
    blastStacks: sim.blastStacks ?? 10,
    totalTargetsInCluster: sim.cloudTargetsCount ?? 3,
    targetSpacingMeters: sim.cloudTargetSpacingMeters ?? 2.0,
  });

  if (attenuationEnabled && attenResult.applied) {
    caveats.push(
      `Boss Damage Attenuation estimate active (${attenProfile.label}): MDPI ${attenResult.maxDamagePerInstance.toLocaleString()}, MDPS ${attenResult.maxDamagePerSecond.toLocaleString()} (adjustable estimate; DE does not publish exact per-boss ratios).`
    );
  }
  if (radialFalloffEnabled && radialShare > 0 && weaponProfile.radialProfile) {
    caveats.push(
      `Radial falloff at ${radialDistanceMeters.toFixed(1)}m (${weaponProfile.radialProfile.verified ? 'verified wiki' : 'estimated'} ${weaponProfile.radialProfile.radiusMeters}m / ${Math.round(weaponProfile.radialProfile.falloffPct * 100)}% max loss).`
    );
  }
  if (sim.statusCloudEnabled) {
    caveats.push(cloudEstimate.assumptionsNote);
  }

  // Objective scoring function (uses attenuation consistently across all builds & baseline when enabled)
  const attenScale = unattenuatedTotalDps > 0 ? totalEffectiveDps / unattenuatedTotalDps : 1;
  const objectiveScore = computeObjectiveScore(objective, {
    singleShotEffective,
    burstDpsEffective: burstDpsEffective * attenScale,
    sustainedDpsEffective: sustainedDpsEffective * attenScale,
    sustainedRampDpsEffective: sustainedRampDpsEffective * attenScale,
    totalEffectiveDps,
    statusDotDpsEffective: statusDotDpsEffective * attenScale,
    expectedProcsPerShot,
    finalCC,
    finalCD,
    finalFR,
    avgCritMult,
    rawDamagePerShot,
    rivenIncluded,
    gunCoEffectiveMult: gunCoResult.effectiveCombinedBaseMult,
    directComponentDamage: directComponentDamage * attenScale,
    radialComponentDamage: radialComponentDamage * attenScale,
    punchThroughLineDamage: ptEstimate.totalPenetratedLineDamage * attenScale,
    gasTotalDps: (cloudEstimate.gasOriginalTargetDps + cloudEstimate.gasNearbyTotalDps) * attenScale,
    blastTotalDps: (cloudEstimate.blastOriginalTargetDps + cloudEstimate.blastNearbyTotalDps) * attenScale,
    appliedLocationalMult: locational.appliedLocationalMult,
  });

  // Formulas breakdown for transparent inspection (with verified source references)
  formulas.push(
    {
      label: 'Base Damage & GunCO',
      formula: `${weaponProfile.gunCoMode} · direct ${Math.round(weaponProfile.directDamageShare * 100)}% · GunCO +${(gunCoResult.gunCoBonusRaw * 100).toFixed(0)}% @ ${expectedActiveStatuses} statuses`,
      value: `${combinedBaseMultForDamage.toFixed(2)}×`,
      note: `${weaponProfile.notes} (verified 2026-12-20)`,
    },
    {
      label: 'Elemental Bonus',
      formula: `1 + Σ(Elemental Mods ${(finalElementalBonusTotal * 100).toFixed(0)}%)`,
      value: `${(1 + finalElementalBonusTotal).toFixed(2)}×`,
      note: 'Slot-ordered primary element pairing; innate weapon elements combine last',
    },
    {
      label: 'Expected Critical Multiplier',
      formula: `1 + CC (${(finalCC * 100).toFixed(1)}%) × (CD (${finalCD.toFixed(2)}×) − 1)`,
      value: `${avgCritMult.toFixed(2)}×`,
      note: isAttritionWeapon ? `Attrition adjusted: ${effectiveCritAndAttrition.toFixed(2)}×` : 'Exact expectation across all crit tiers (wiki.warframe.com/w/Critical_Hit)',
    },
    {
      label: 'Multishot',
      formula: `${baseMultishot.toFixed(1)} × (1 + ${(addMultishot * 100).toFixed(0)}%)`,
      value: `${finalMultishot.toFixed(2)} proj/shot`,
      note: 'Applies once to direct hits and once to proc counts; DoT ticks use per-pellet base damage',
    },
    {
      label: 'Hit Location / Weak Point',
      formula: `${HIT_LOCATION_LABELS[hitLocationMode]} · Base ${enemyHasHead ? `${locational.headshotBaseMult.toFixed(1)}× head` : `${locational.weakpointBaseMult.toFixed(1)}× weak point`} · Crit-HS ${locational.critHeadshotBonusMult.toFixed(1)}×`,
      value: `${locational.appliedLocationalMult.toFixed(2)}× loc`,
      note: `${locational.statusNote} (wiki.warframe.com/w/Critical_Hit · verified 2026-12-20)`,
    },
    {
      label: 'Armor Mitigation & Heat Strip',
      formula: `${armorResult.armorBeforeStrip} × (1 − ${(armorResult.otherStripFraction * 100).toFixed(0)}%) × (1 − ${(heatStripPercent * 100).toFixed(0)}% Heat @ ${resolvedHeatStripMode === 'timed' ? `${heatProcTimeSeconds.toFixed(1)}s` : resolvedHeatStripMode}) → ${effectiveArmor} / (${effectiveArmor} + 300)`,
      value: `${(effectiveArmorDR * 100).toFixed(1)}% DR`,
      note: 'Multiplicative non-ability armor strip + 2,700 armor cap (wiki.warframe.com/w/Status_Effect · verified 2026-12-20)',
    },
    {
      label: 'Status DoT Equilibrium DPS',
      formula: `Procs/sec × Per-Pellet Tick × Ticks (6×SD Slash/Heat/Tox; 1+6×SD Elec)`,
      value: `${Math.round(statusDotDpsEffective).toLocaleString()} DPS`,
      note: 'Steady-state estimate after strip takes effect; DoTs shown separately from direct hit DPS',
    },
    ...(attenuationEnabled
      ? [
          {
            label: 'Boss Damage Attenuation (Estimate)',
            formula: `MDPI ${attenResult.maxDamagePerInstance.toLocaleString()} · MDPS ${attenResult.maxDamagePerSecond.toLocaleString()} (Update 40 HP-scaled estimate)`,
            value: attenResult.applied ? `−${(attenResult.reductionPct * 100).toFixed(1)}%` : 'Below cap',
            note: attenProfile.notes,
          },
        ]
      : []),
    ...(radialFalloffEnabled && radialShare > 0
      ? [
          {
            label: 'Radial Falloff',
            formula: `Direct ${Math.round(weaponProfile.directDamageShare * 100)}% + Radial ${Math.round(radialShare * 100)}% × ${(radialFalloffMult * 100).toFixed(0)}% @ ${radialDistanceMeters.toFixed(1)}m`,
            value: `${(radialFalloffMult * 100).toFixed(0)}% radial`,
            note: weaponProfile.radialProfile?.sourceNote,
          },
        ]
      : []),
    {
      label: 'Uptime / Reload Cycle',
      formula: isMelee || finalReload <= 0 ? 'Continuous (no reload)' : `(${finalMag} / ${finalFR.toFixed(2)}) / (${magDuration.toFixed(2)}s + ${finalReload.toFixed(2)}s)`,
      value: `${(uptimeFactor * 100).toFixed(1)}%`,
    },
    {
      label: 'Faction Multiplier',
      formula: `1 + ${(addFaction * 100).toFixed(0)}% (DoTs double-dip: ${(factionMult * factionMult).toFixed(2)}×)`,
      value: `${factionMult.toFixed(2)}×`,
      note: 'Final multiplicative bucket (wiki.warframe.com/w/Faction_Damage_Mods)',
    }
  );

  return {
    baseDamagePerShot: baseTotal * baseMultishot,
    modifiedDamagePerPellet: rawPelletTotal,
    damagePerShot: rawDamagePerShot,
    effectiveDamagePerShot,
    critChance: finalCC,
    critMultiplier: finalCD,
    avgCritMultiplier: avgCritMult * attritionMultiplier,
    critTiers,
    statusChancePerPellet: finalSC,
    expectedProcsPerShot,
    multishot: finalMultishot,
    fireRate: finalFR,
    magazine: finalMag,
    reload: finalReload,
    statusDuration: finalSD,
    punchThrough: finalPT,
    range: finalRange,
    initialCombo: finalInitialCombo,
    factionMultiplier: factionMult,
    baseDamageMultiplier: additiveBaseMult,
    gunCOMultiplier: gunCoMult,
    elementalBonusTotal: finalElementalBonusTotal,
    headshotEffectiveMult: headshotMult,
    hitLocationMode,
    hitLocationLabel: HIT_LOCATION_LABELS[hitLocationMode],
    headshotBaseMult: locational.headshotBaseMult,
    weakpointBaseMult: locational.weakpointBaseMult,
    critHeadshotBonusMult: locational.critHeadshotBonusMult,
    modHeadshotBonus,
    modWeakpointBonus,
    appliedLocationalMult: locational.appliedLocationalMult,
    effectiveCritAndLocationMult,
    locationalStatusNote: locational.statusNote,
    isForcedCritTier: locational.isForcedCritTier,
    isRadialExcluded,
    armorBeforeStrip: armorResult.armorBeforeStrip,
    heatStripEnabled: heatStripEnabled && resolvedHeatStripMode !== 'off',
    heatStripMode: resolvedHeatStripMode,
    heatProcTimeSeconds,
    heatStripPercent,
    otherStripPercent: armorResult.otherStripFraction,
    armorAfterOtherStrip: armorResult.armorAfterOtherStrip,
    totalStripPercent: armorResult.totalStripFraction,
    heatRampAvgStripPercent,
    combatDurationSeconds,
    sustainedRampDpsEffective,
    directDamageNoMitigation,
    gunCoMode: weaponProfile.gunCoMode,
    directDamageShare: weaponProfile.directDamageShare,
    expectedActiveStatuses,
    gunCoNotes: weaponProfile.notes,
    attenuationApplied: attenResult.applied,
    attenuationEnabled,
    attenuationLabel: attenProfile.label,
    attenuationMaxDpi: attenResult.maxDamagePerInstance,
    attenuationMaxDps: attenResult.maxDamagePerSecond,
    unattenuatedSingleShot,
    unattenuatedTotalDps,
    attenuatedReductionPct: attenResult.reductionPct,
    radialFalloffEnabled,
    radialDistanceMeters,
    radialFalloffMultiplier: radialFalloffMult,
    radialRadiusMeters: weaponProfile.radialProfile?.radiusMeters ?? 0,
    radialFalloffVerified: Boolean(weaponProfile.radialProfile?.verified),
    directComponentDamage,
    radialComponentDamage,
    punchThroughEnabled: Boolean(sim.punchThroughEnabled),
    punchThroughTargetsHit: ptEstimate.targetsHitTotal,
    punchThroughLineDamage: ptEstimate.totalPenetratedLineDamage,
    statusCloudEnabled: cloudEstimate.enabled,
    gasRadiusMeters: cloudEstimate.gasRadiusMeters,
    gasOriginalTargetDps: cloudEstimate.gasOriginalTargetDps,
    gasNearbyTargetsHit: cloudEstimate.gasNearbyTargetsHit,
    gasNearbyTotalDps: cloudEstimate.gasNearbyTotalDps,
    blastRadiusMeters: cloudEstimate.blastRadiusMeters,
    blastTriggerMode: cloudEstimate.blastTriggerMode,
    blastOriginalTargetDps: cloudEstimate.blastOriginalTargetDps,
    blastNearbyTargetsHit: cloudEstimate.blastNearbyTargetsHit,
    blastNearbyTotalDps: cloudEstimate.blastNearbyTotalDps,
    cloudAssumptionsNote: cloudEstimate.assumptionsNote,
    elementalDistribution,
    burstDpsRaw,
    sustainedDpsRaw,
    burstDpsEffective,
    sustainedDpsEffective,
    statusDotDpsEffective,
    totalEffectiveDps,
    singleShotEffective,
    estimatedTtkSeconds: Number(Math.min(9999, ttk).toFixed(2)),
    enemyEffectiveHealth: Math.round(enemyEHP),
    enemyArmorFinal: effectiveArmor,
    enemyArmorDR: effectiveArmorDR,
    enemyShieldsFinal: scaled.shields,
    enemyHealthFinal: scaled.health,
    objectiveScore,
    formulas,
    calculationLog: log,
    caveats,
  };
}

function computeObjectiveScore(
  objective: OptimizationObjective,
  m: {
    singleShotEffective: number;
    burstDpsEffective: number;
    sustainedDpsEffective: number;
    sustainedRampDpsEffective: number;
    totalEffectiveDps: number;
    statusDotDpsEffective: number;
    expectedProcsPerShot: number;
    finalCC: number;
    finalCD: number;
    finalFR: number;
    avgCritMult: number;
    rawDamagePerShot: number;
    rivenIncluded: boolean;
    gunCoEffectiveMult: number;
    directComponentDamage: number;
    radialComponentDamage: number;
    punchThroughLineDamage: number;
    gasTotalDps: number;
    blastTotalDps: number;
    appliedLocationalMult: number;
  }
): number {
  switch (objective) {
    case 'single_shot':
    case 'headshot_damage':
    case 'weakpoint_damage':
      return m.singleShotEffective;
    case 'burst_dps':
      return m.burstDpsEffective + m.statusDotDpsEffective * 0.2;
    case 'sustained_dps':
      return m.sustainedDpsEffective + m.statusDotDpsEffective * 0.15;
    case 'max_crit':
      return m.singleShotEffective * 0.6 + m.avgCritMult * m.finalCC * m.finalCD * 1000;
    case 'status_output':
      return m.statusDotDpsEffective * 1.4 + m.expectedProcsPerShot * m.finalFR * 1200 + m.sustainedDpsEffective * 0.25;
    case 'heat_armor_strip':
      return m.sustainedDpsEffective * 0.65 + m.sustainedRampDpsEffective * 0.35 + m.statusDotDpsEffective * 0.45;
    case 'gas_area':
      return m.gasTotalDps * 2.0 + m.sustainedDpsEffective * 0.2 + m.statusDotDpsEffective * 0.15;
    case 'blast_area':
      return m.blastTotalDps * 2.0 + m.sustainedDpsEffective * 0.2 + m.statusDotDpsEffective * 0.1;
    case 'gunco_synergy':
      return m.totalEffectiveDps * (0.85 + Math.min(0.6, m.gunCoEffectiveMult * 0.04));
    case 'radial_multi_target':
      return m.radialComponentDamage * 3.0 + m.punchThroughLineDamage * 1.0 + m.burstDpsEffective * 0.1;
    case 'boss_damage':
      return m.burstDpsEffective * 0.75 + m.singleShotEffective * 0.55;
    case 'boss_attenuation':
      return m.totalEffectiveDps * 0.8 + m.sustainedDpsEffective * 0.2;
    case 'melee_damage':
      return m.sustainedDpsEffective * 0.5 + m.statusDotDpsEffective * 0.9 + m.singleShotEffective * 0.25;
    case 'general_purpose':
    case 'balanced_dps':
      return m.totalEffectiveDps * 0.65 + m.burstDpsEffective * 0.35;
    case 'selected_enemy':
    case 'steel_path':
    default:
      return m.totalEffectiveDps;
  }
}
