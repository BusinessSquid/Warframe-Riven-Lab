import type { GunCoMode, RadialFalloffProfile } from '../data/weaponMechanicsRegistry';
import type { AttenuationProfile } from '../data/attenuationProfiles';

// ── 1. GunCO / Galvanized Aptitude Direct-vs-Radial Calculation ──────────────

/**
 * Computes effective additive and multiplicative base-damage factors from GunCO / CO,
 * cleanly excluding radial explosion damage share when a weapon splits direct vs radial hits.
 */
export function computeGunCoMultipliers(params: {
  baseDamageBonus: number; // additive base damage mods (e.g. Serration + Arcane)
  condDmgPerStatus: number; // sum of Galvanized Aptitude/Shot/Savvy or Condition Overload
  expectedActiveStatuses: number; // configurable active status count
  gunCoMode: GunCoMode;
  directDamageShare: number; // 0..1 fraction of damage that is direct impact
}): {
  gunCoBonusRaw: number;
  directAdditiveBaseMult: number;
  directGunCoMult: number;
  radialAdditiveBaseMult: number;
  radialGunCoMult: number;
  effectiveCombinedBaseMult: number;
} {
  const { baseDamageBonus, condDmgPerStatus, expectedActiveStatuses, gunCoMode } = params;
  const directShare = Math.max(0, Math.min(1, params.directDamageShare));
  const radialShare = 1 - directShare;
  const statuses = Math.max(0, expectedActiveStatuses);
  const gunCoBonusRaw = Math.max(0, condDmgPerStatus * statuses);

  const baseOnlyMult = Math.max(0.1, 1 + baseDamageBonus);

  if (gunCoMode === 'none' || gunCoBonusRaw === 0) {
    return {
      gunCoBonusRaw: 0,
      directAdditiveBaseMult: baseOnlyMult,
      directGunCoMult: 1,
      radialAdditiveBaseMult: baseOnlyMult,
      radialGunCoMult: 1,
      effectiveCombinedBaseMult: baseOnlyMult,
    };
  }

  let directAdditiveBaseMult = baseOnlyMult;
  let directGunCoMult = 1;
  let radialAdditiveBaseMult = baseOnlyMult;
  let radialGunCoMult = 1;

  if (gunCoMode === 'multiplicative') {
    directGunCoMult = 1 + gunCoBonusRaw;
    radialGunCoMult = 1 + gunCoBonusRaw;
  } else if (gunCoMode === 'additive') {
    directAdditiveBaseMult = Math.max(0.1, 1 + baseDamageBonus + gunCoBonusRaw);
    radialAdditiveBaseMult = directAdditiveBaseMult;
  } else if (gunCoMode === 'direct_only_multiplicative') {
    directGunCoMult = 1 + gunCoBonusRaw;
    // Radial portion receives ZERO GunCO bonus
  } else if (gunCoMode === 'direct_only_additive') {
    directAdditiveBaseMult = Math.max(0.1, 1 + baseDamageBonus + gunCoBonusRaw);
    // Radial portion receives ZERO GunCO bonus
  }

  const directTotal = directAdditiveBaseMult * directGunCoMult;
  const radialTotal = radialAdditiveBaseMult * radialGunCoMult;
  const effectiveCombinedBaseMult = directShare * directTotal + radialShare * radialTotal;

  return {
    gunCoBonusRaw,
    directAdditiveBaseMult,
    directGunCoMult,
    radialAdditiveBaseMult,
    radialGunCoMult,
    effectiveCombinedBaseMult,
  };
}

// ── 2. Lightweight Boss Damage Attenuation (Update 40 MDPI / MDPS model) ─────

export function computeDamageAttenuation(params: {
  enabled: boolean;
  scaledMaxHealth: number;
  unattenuatedSingleShot: number;
  unattenuatedTotalDps: number;
  profile: AttenuationProfile;
  customMaxDpiOverride?: number;
  customMaxDpsOverride?: number;
}): {
  applied: boolean;
  maxDamagePerInstance: number;
  maxDamagePerSecond: number;
  attenuatedSingleShot: number;
  attenuatedTotalDps: number;
  dpiCapped: boolean;
  dpsCapped: boolean;
  reductionPct: number;
} {
  const { enabled, scaledMaxHealth, unattenuatedSingleShot, unattenuatedTotalDps, profile } = params;

  const maxDpi =
    params.customMaxDpiOverride && params.customMaxDpiOverride > 0
      ? params.customMaxDpiOverride
      : Math.max(1, Math.round(scaledMaxHealth * profile.maxDpiFractionOfMaxHp));
  const maxDps =
    params.customMaxDpsOverride && params.customMaxDpsOverride > 0
      ? params.customMaxDpsOverride
      : Math.max(1, Math.round(scaledMaxHealth * profile.maxDpsFractionOfMaxHp));

  if (!enabled) {
    return {
      applied: false,
      maxDamagePerInstance: maxDpi,
      maxDamagePerSecond: maxDps,
      attenuatedSingleShot: unattenuatedSingleShot,
      attenuatedTotalDps: unattenuatedTotalDps,
      dpiCapped: false,
      dpsCapped: false,
      reductionPct: 0,
    };
  }

  const attenuatedSingleShot = Math.min(unattenuatedSingleShot, maxDpi);
  const dpiCapped = unattenuatedSingleShot > maxDpi;

  // Scale DPS proportionally if single-hit was capped, then enforce MDPS ceiling.
  const shotRatio = unattenuatedSingleShot > 0 ? attenuatedSingleShot / unattenuatedSingleShot : 1;
  const postDpiDps = unattenuatedTotalDps * shotRatio;
  const attenuatedTotalDps = Math.min(postDpiDps, maxDps);
  const dpsCapped = postDpiDps > maxDps;

  const reductionPct =
    unattenuatedTotalDps > 0 ? Math.max(0, 1 - attenuatedTotalDps / unattenuatedTotalDps) : 0;

  return {
    applied: dpiCapped || dpsCapped,
    maxDamagePerInstance: maxDpi,
    maxDamagePerSecond: maxDps,
    attenuatedSingleShot,
    attenuatedTotalDps,
    dpiCapped,
    dpsCapped,
    reductionPct,
  };
}

// ── 3. Deterministic Radial Falloff & Punch-Through Estimates ────────────────

/**
 * Computes linear radial explosion falloff multiplier at distance `d` meters.
 * Matches Warframe's documented linear falloff across [0, radius] down to (1 - falloffPct).
 * Beyond radius -> 0.
 */
export function computeRadialFalloffMultiplier(
  distanceMeters: number,
  profile: RadialFalloffProfile | undefined,
  enabled: boolean
): number {
  if (!enabled || !profile || profile.radiusMeters <= 0) return 1.0;
  const d = Math.max(0, distanceMeters);
  if (d <= 0) return 1.0;
  if (d > profile.radiusMeters) return 0.0;
  const frac = d / profile.radiusMeters;
  const maxLoss = Math.max(0, Math.min(1, profile.falloffPct));
  return Math.max(0, 1 - frac * maxLoss);
}

/**
 * Lightweight deterministic punch-through estimate (no 3D collision or travel-time physics).
 * Distinguishes primary intervening target (1x direct hit) from subsequent penetrated targets.
 */
export function computePunchThroughEstimate(params: {
  enabled: boolean;
  directHitDamage: number;
  weaponPunchThroughMeters: number;
  requestedTargets: number;
}): {
  active: boolean;
  interveningTargetDamage: number;
  targetsHitTotal: number;
  subsequentTargetsHit: number;
  totalPenetratedLineDamage: number;
} {
  const { enabled, directHitDamage, weaponPunchThroughMeters, requestedTargets } = params;
  if (!enabled) {
    return {
      active: false,
      interveningTargetDamage: directHitDamage,
      targetsHitTotal: 1,
      subsequentTargetsHit: 0,
      totalPenetratedLineDamage: directHitDamage,
    };
  }

  // Conservative deterministic capacity: 1 target per ~0.6m punch-through (minimum 1 if >0m).
  const pt = Math.max(0, weaponPunchThroughMeters);
  const maxSupportedTargets = pt <= 0 ? 1 : Math.max(2, 1 + Math.floor(pt / 0.6));
  const targetsHitTotal = Math.max(1, Math.min(Math.round(requestedTargets), maxSupportedTargets));
  const subsequentTargetsHit = Math.max(0, targetsHitTotal - 1);

  return {
    active: subsequentTargetsHit > 0,
    interveningTargetDamage: directHitDamage,
    targetsHitTotal,
    subsequentTargetsHit,
    totalPenetratedLineDamage: directHitDamage * targetsHitTotal,
  };
}

// ── 4. Simplified Gas & Blast Status-Cloud Estimates ─────────────────────────

/**
 * Computes simplified deterministic Gas and Blast status-cloud estimates.
 * Assumes stationary enemies, ideal grouping, and continuous status application.
 * Strictly avoids double-counting primary vs nearby targets.
 *
 * Verified rules (https://wiki.warframe.com/w/Status_Effect, verified 2026-12-20):
 * - Gas: 0.5x per-pellet modded base per tick, 6*SD ticks; radius = 3.0m + 0.3m/stack (cap 6.0m at 10 stacks).
 * - Blast (Update 36 rework): 1.5s fuse, 0.3x per-pellet base on PRIMARY target per stack;
 *   on 10 stacks (or target death), early detonation deals 3.0x per-pellet base per stack in 5.0m AoE
 *   to NEARBY targets (primary target is NOT double-counted with the 3.0x radial blast).
 */
export function computeGasAndBlastCloudEstimates(params: {
  enabled: boolean;
  moddedBasePerPellet: number;
  factionMult: number;
  critAndAttritionMult: number;
  viralMult: number;
  elementalistMult: number;
  armorDR: number;
  statusDuration: number;
  uptimeFactor: number;
  fireRate: number;
  gasProcsPerShot: number;
  blastProcsPerShot: number;
  gasStacks: number;
  blastStacks: number;
  totalTargetsInCluster: number; // >= 1 (includes original target)
  targetSpacingMeters: number;
}): {
  enabled: boolean;
  gasRadiusMeters: number;
  gasOriginalTargetDps: number;
  gasNearbyTargetsHit: number;
  gasNearbyTotalDps: number;
  blastRadiusMeters: number;
  blastTriggerMode: 'fuse_1_5s' | 'early_10_stack_aoe' | 'none';
  blastOriginalTargetDps: number;
  blastNearbyTargetsHit: number;
  blastNearbyTotalDps: number;
  assumptionsNote: string;
} {
  const {
    enabled,
    moddedBasePerPellet,
    factionMult,
    critAndAttritionMult,
    viralMult,
    elementalistMult,
    armorDR,
    statusDuration,
    uptimeFactor,
    fireRate,
    gasProcsPerShot,
    blastProcsPerShot,
    gasStacks,
    blastStacks,
    totalTargetsInCluster,
    targetSpacingMeters,
  } = params;

  const empty = {
    enabled: false,
    gasRadiusMeters: 3.0,
    gasOriginalTargetDps: 0,
    gasNearbyTargetsHit: 0,
    gasNearbyTotalDps: 0,
    blastRadiusMeters: 5.0,
    blastTriggerMode: 'none' as const,
    blastOriginalTargetDps: 0,
    blastNearbyTargetsHit: 0,
    blastNearbyTotalDps: 0,
    assumptionsNote: 'Optional Gas/Blast cloud estimate is disabled.',
  };

  if (!enabled) return empty;

  const nearbyAvailable = Math.max(0, Math.round(totalTargetsInCluster) - 1);
  const spacing = Math.max(0.1, targetSpacingMeters);
  const sharedDoTScale =
    moddedBasePerPellet *
    factionMult *
    factionMult *
    critAndAttritionMult *
    (1 - armorDR) *
    viralMult *
    elementalistMult;

  // Gas cloud: 3.0m base + 0.3m per stack (max 10 stacks = 6.0m). Original target takes 1x cloud; each nearby target in radius takes 1x cloud (no double count).
  const gStacks = Math.max(0, Math.min(10, Math.round(gasStacks)));
  const gasRadiusMeters = Math.min(6.0, 3.0 + gStacks * 0.3);
  const gasNearbyTargetsHit =
    gasProcsPerShot > 0 ? Math.min(nearbyAvailable, Math.floor(gasRadiusMeters / spacing)) : 0;
  const gasTick = 0.5 * sharedDoTScale;
  const gasOriginalTargetDps = gasProcsPerShot * fireRate * uptimeFactor * gasTick * (6 * statusDuration);
  const gasNearbyTotalDps = gasOriginalTargetDps * gasNearbyTargetsHit;

  // Blast (Update 36 rework): 1.5s fuse deals 0.3x per stack to PRIMARY target.
  // Reaching 10 stacks forces immediate 5.0m AoE detonation dealing 3.0x per stack to NEARBY targets ONLY (not double-counted onto primary).
  const bStacks = Math.max(1, Math.min(10, Math.round(blastStacks || 1)));
  const blastRadiusMeters = 5.0;
  let blastTriggerMode: 'fuse_1_5s' | 'early_10_stack_aoe' | 'none' = 'none';
  let blastOriginalTargetDps = 0;
  let blastNearbyTargetsHit = 0;
  let blastNearbyTotalDps = 0;

  if (blastProcsPerShot > 0) {
    const primaryDetonate = 0.3 * sharedDoTScale;
    blastOriginalTargetDps = blastProcsPerShot * fireRate * uptimeFactor * primaryDetonate;
    if (bStacks >= 10) {
      blastTriggerMode = 'early_10_stack_aoe';
      blastNearbyTargetsHit = Math.min(nearbyAvailable, Math.floor(blastRadiusMeters / spacing));
      const aoeDetonatePerProc = 3.0 * sharedDoTScale;
      blastNearbyTotalDps = blastProcsPerShot * fireRate * uptimeFactor * aoeDetonatePerProc * blastNearbyTargetsHit;
    } else {
      blastTriggerMode = 'fuse_1_5s';
      blastNearbyTargetsHit = 0;
      blastNearbyTotalDps = 0;
    }
  }

  return {
    enabled: true,
    gasRadiusMeters: Number(gasRadiusMeters.toFixed(1)),
    gasOriginalTargetDps,
    gasNearbyTargetsHit,
    gasNearbyTotalDps,
    blastRadiusMeters,
    blastTriggerMode,
    blastOriginalTargetDps,
    blastNearbyTargetsHit,
    blastNearbyTotalDps,
    assumptionsNote:
      'Estimate assumes stationary enemies, ideal linear grouping, and continuous status application (not a spatial battlefield simulation). Primary and nearby targets are counted separately without double-counting.',
  };
}
