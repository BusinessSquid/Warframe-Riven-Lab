import test from 'node:test';
import assert from 'node:assert/strict';
import { getEnemyById } from '../data/enemies';
import { getModById } from '../data/mods';
import { getWeaponById } from '../data/weapons';
import {
  DEFAULT_CUSTOM_ATTENUATION_PROFILE,
  getAttenuationProfileForEnemy,
} from '../data/attenuationProfiles';
import { resolveWeaponMechanicProfile } from '../data/weaponMechanicsRegistry';
import {
  computeDamageAttenuation,
  computeGasAndBlastCloudEstimates,
  computeGunCoMultipliers,
  computePunchThroughEstimate,
  computeRadialFalloffMultiplier,
} from './advancedMechanics';
import { calculateWeaponDamage } from './damageEngine';
import { optimizeBuilds } from './optimizer';
import type { EquippedSlot, Mod, Riven, SimulationConfig } from '../types/warframe';

const BASE_SIM: SimulationConfig = {
  enemyId: 'corrupted-heavy-gunner',
  enemyLevel: 100,
  steelPath: false,
  includeConditionals: true,
  arcaneMode: 'none',
  comboMultiplier: 1,
  viralStacks: 0,
  armorStripPercent: 0,
  headshotRate: 0,
  weakpointRate: 0,
  hitLocation: 'body',
  heatStripEnabled: false,
  heatStripMode: 'off',
  heatProcTimeSeconds: 0,
  combatDurationSeconds: 10,
  activeIncarnonEvolutions: {},
  heatStacks: 0,
};

function toSlots(mods: Mod[]): EquippedSlot[] {
  return mods.map((mod, idx) => ({
    slotIndex: idx,
    isRiven: false,
    mod,
    effectiveDrain: mod.baseDrain + mod.maxRank,
  }));
}

function approx(actual: number, expected: number, eps = 1e-6, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label ? `${label}: ` : ''}expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`
  );
}

// ── Priority 1: GunCO / Galvanized Aptitude ──────────────────────────────────

test('computeGunCoMultipliers handles additive, multiplicative, direct-only, and none modes accurately', () => {
  // Base damage +165% (Serration), GunCO +80% * 3 statuses = +240%
  const additive = computeGunCoMultipliers({
    baseDamageBonus: 1.65,
    condDmgPerStatus: 0.8,
    expectedActiveStatuses: 3,
    gunCoMode: 'additive',
    directDamageShare: 1.0,
  });
  approx(additive.gunCoBonusRaw, 2.4, 1e-6, 'additive gunCoBonusRaw');
  approx(additive.directAdditiveBaseMult, 5.05, 1e-6, 'additive directAdditiveBaseMult');
  approx(additive.directGunCoMult, 1.0, 1e-6, 'additive directGunCoMult');
  approx(additive.effectiveCombinedBaseMult, 5.05, 1e-6, 'additive combined');

  const mult = computeGunCoMultipliers({
    baseDamageBonus: 1.65,
    condDmgPerStatus: 0.8,
    expectedActiveStatuses: 3,
    gunCoMode: 'multiplicative',
    directDamageShare: 1.0,
  });
  approx(mult.directAdditiveBaseMult, 2.65, 1e-6, 'mult base');
  approx(mult.directGunCoMult, 3.4, 1e-6, 'mult gunCo');
  approx(mult.effectiveCombinedBaseMult, 9.01, 1e-6, 'mult combined');

  // Kuva Bramma profile: 10% direct / 90% radial -> radial gets ZERO GunCO
  const directAdd = computeGunCoMultipliers({
    baseDamageBonus: 1.65,
    condDmgPerStatus: 0.8,
    expectedActiveStatuses: 3,
    gunCoMode: 'direct_only_additive',
    directDamageShare: 0.1,
  });
  approx(directAdd.directAdditiveBaseMult, 5.05, 1e-6, 'direct_only_add direct');
  approx(directAdd.radialAdditiveBaseMult, 2.65, 1e-6, 'direct_only_add radial');
  approx(directAdd.effectiveCombinedBaseMult, 0.1 * 5.05 + 0.9 * 2.65, 1e-6, 'direct_only_add combined');

  // Latron Prime Incarnon profile: 45% direct / 55% radial -> radial gets ZERO GunCO
  const directMult = computeGunCoMultipliers({
    baseDamageBonus: 1.65,
    condDmgPerStatus: 0.8,
    expectedActiveStatuses: 3,
    gunCoMode: 'direct_only_multiplicative',
    directDamageShare: 0.45,
  });
  approx(directMult.directAdditiveBaseMult, 2.65, 1e-6, 'direct_only_mult direct base');
  approx(directMult.directGunCoMult, 3.4, 1e-6, 'direct_only_mult direct gunCo');
  approx(directMult.radialGunCoMult, 1.0, 1e-6, 'direct_only_mult radial gunCo');
  approx(directMult.effectiveCombinedBaseMult, 0.45 * 9.01 + 0.55 * 2.65, 1e-6, 'direct_only_mult combined');

  // Disabled / zero statuses
  const noneMode = computeGunCoMultipliers({
    baseDamageBonus: 1.65,
    condDmgPerStatus: 0.8,
    expectedActiveStatuses: 4,
    gunCoMode: 'none',
    directDamageShare: 1.0,
  });
  approx(noneMode.gunCoBonusRaw, 0, 1e-6, 'none mode raw');
  approx(noneMode.effectiveCombinedBaseMult, 2.65, 1e-6, 'none mode combined');

  const zeroStatuses = computeGunCoMultipliers({
    baseDamageBonus: 1.65,
    condDmgPerStatus: 0.8,
    expectedActiveStatuses: 0,
    gunCoMode: 'multiplicative',
    directDamageShare: 1.0,
  });
  approx(zeroStatuses.gunCoBonusRaw, 0, 1e-6, 'zero statuses raw');
  approx(zeroStatuses.effectiveCombinedBaseMult, 2.65, 1e-6, 'zero statuses combined');
});

test('GunCO integration differentiates ordinary, multiplicative, and mixed direct+radial weapons', () => {
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const serration = getModById('serration')!;
  const galvApt = getModById('galvanized-aptitude')!;
  const slots = toSlots([serration, galvApt]);

  const tiberon = getWeaponById('tiberon-prime')!;
  const phenmor = getWeaponById('phenmor')!;
  const latron = getWeaponById('latron-prime-incarnon')!;
  const bramma = getWeaponById('kuva-bramma')!;

  const sim0: SimulationConfig = { ...BASE_SIM, expectedActiveStatuses: 0 };
  const sim4: SimulationConfig = { ...BASE_SIM, expectedActiveStatuses: 4 };

  const tib0 = calculateWeaponDamage(tiberon, slots, enemy, sim0);
  const tib4 = calculateWeaponDamage(tiberon, slots, enemy, sim4);
  assert.equal(tib4.gunCoMode, 'additive');
  assert.equal(tib4.directDamageShare, 1.0);
  // Ratio of direct dmg with 4 statuses vs 0 statuses on additive: (1 + 1.65 + 3.2) / (1 + 1.65) = 5.85 / 2.65
  approx(
    tib4.directComponentDamage / tib0.directComponentDamage,
    (1 + 1.65 + 0.8 * 4) / (1 + 1.65),
    1e-3,
    'Tiberon additive GunCO ratio'
  );

  const ph0 = calculateWeaponDamage(phenmor, slots, enemy, sim0);
  const ph4 = calculateWeaponDamage(phenmor, slots, enemy, sim4);
  assert.equal(ph4.gunCoMode, 'multiplicative');
  // Ratio on multiplicative: (1 + 3.2) = 4.2x
  approx(ph4.directComponentDamage / ph0.directComponentDamage, 1 + 0.8 * 4, 1e-3, 'Phenmor mult GunCO ratio');

  const lat0 = calculateWeaponDamage(latron, slots, enemy, sim0);
  const lat4 = calculateWeaponDamage(latron, slots, enemy, sim4);
  assert.equal(lat4.gunCoMode, 'direct_only_multiplicative');
  approx(lat4.directDamageShare, 0.45, 1e-6);
  // Radial explosion share must NOT gain GunCO
  approx(lat4.radialComponentDamage, lat0.radialComponentDamage, 1e-3, 'Latron radial unaffected by GunCO');
  assert.ok(lat4.directComponentDamage > lat0.directComponentDamage * 3.5, 'Latron direct share gains multi-CO');

  const br0 = calculateWeaponDamage(bramma, slots, enemy, sim0);
  const br4 = calculateWeaponDamage(bramma, slots, enemy, sim4);
  assert.equal(br4.gunCoMode, 'direct_only_additive');
  approx(br4.directDamageShare, 0.1, 1e-6);
  // Bramma 90% radial share must be unchanged by GunCO
  approx(br4.radialComponentDamage, br0.radialComponentDamage, 1e-3, 'Bramma radial unaffected by GunCO');
  approx(
    br4.directComponentDamage / br0.directComponentDamage,
    (1 + 1.65 + 0.8 * 4) / (1 + 1.65),
    1e-3,
    'Bramma 10% direct gains additive GunCO'
  );
  // Total shot gain on Bramma is much smaller than on Tiberon because 90% is radial
  assert.ok(
    br4.effectiveDamagePerShot / br0.effectiveDamagePerShot <
      tib4.effectiveDamagePerShot / tib0.effectiveDamagePerShot,
    'Bramma total GunCO gain must be strictly lower than pure direct weapon'
  );
});

test('resolveWeaponMechanicProfile handles registered and fallback weapons without scattered IDs', () => {
  const bramma = getWeaponById('kuva-bramma')!;
  const profile = resolveWeaponMechanicProfile(bramma);
  assert.equal(profile.verified, true);
  assert.equal(profile.gunCoMode, 'direct_only_additive');
  assert.equal(profile.radialProfile?.radiusMeters, 8.3);
  assert.equal(profile.radialProfile?.falloffPct, 0.9);
  assert.equal(profile.radialProfile?.verified, true);
});

// ── Priority 2: Lightweight Boss Damage Attenuation ──────────────────────────

test('computeDamageAttenuation is disabled by default and enforces MDPI/MDPS caps when enabled', () => {
  const profile = getAttenuationProfileForEnemy('boss-archon-boreal')!;
  assert.ok(profile.usesAttenuation);

  // Off by default: never alters damage
  const off = computeDamageAttenuation({
    enabled: false,
    scaledMaxHealth: 1_000_000,
    unattenuatedSingleShot: 500_000,
    unattenuatedTotalDps: 2_000_000,
    profile,
  });
  assert.equal(off.applied, false);
  assert.equal(off.attenuatedSingleShot, 500_000);
  assert.equal(off.attenuatedTotalDps, 2_000_000);
  assert.equal(off.reductionPct, 0);

  // Enabled: 1,000,000 HP * 0.04 = 40,000 MDPI; * 0.09 = 90,000 MDPS
  const on = computeDamageAttenuation({
    enabled: true,
    scaledMaxHealth: 1_000_000,
    unattenuatedSingleShot: 500_000,
    unattenuatedTotalDps: 2_000_000,
    profile,
  });
  assert.equal(on.applied, true);
  assert.equal(on.maxDamagePerInstance, 40_000);
  assert.equal(on.maxDamagePerSecond, 90_000);
  assert.equal(on.attenuatedSingleShot, 40_000);
  assert.equal(on.attenuatedTotalDps, 90_000);
  assert.equal(on.dpiCapped, true);
  assert.equal(on.dpsCapped, true);
  approx(on.reductionPct, 1 - 90_000 / 2_000_000, 1e-6);

  // User overrides take precedence over profile fractions
  const overridden = computeDamageAttenuation({
    enabled: true,
    scaledMaxHealth: 1_000_000,
    unattenuatedSingleShot: 50_000,
    unattenuatedTotalDps: 150_000,
    profile: DEFAULT_CUSTOM_ATTENUATION_PROFILE,
    customMaxDpiOverride: 25_000,
    customMaxDpsOverride: 60_000,
  });
  assert.equal(overridden.maxDamagePerInstance, 25_000);
  assert.equal(overridden.maxDamagePerSecond, 60_000);
  assert.equal(overridden.attenuatedSingleShot, 25_000);
  // postDpiDps = 150_000 * (25_000/50_000) = 75_000 > 60_000 -> capped at 60_000
  assert.equal(overridden.attenuatedTotalDps, 60_000);
});

test('Damage attenuation reports unattenuated vs attenuated separately and optimizer keeps baseline parity', () => {
  const archon = getEnemyById('boss-archon-boreal')!;
  const tiberon = getWeaponById('tiberon-prime')!;
  const simOff: SimulationConfig = {
    ...BASE_SIM,
    enemyId: archon.id,
    enemyLevel: 150,
    attenuationEnabled: false,
  };
  const simOn: SimulationConfig = {
    ...BASE_SIM,
    enemyId: archon.id,
    enemyLevel: 150,
    attenuationEnabled: true,
    attenuationMaxDpiOverride: 1500,
    attenuationMaxDpsOverride: 8000,
  };

  const sampleRiven: Riven = {
    id: 'test-riven-atten',
    weaponId: tiberon.id,
    weaponName: tiberon.name,
    rivenName: 'Tiberon Crita-sata',
    polarity: 'Madurai',
    rank: 8,
    maxRank: 8,
    drain: 18,
    masteryRank: 12,
    rerolls: 5,
    positives: [
      { stat: 'critChance', value: 150 },
      { stat: 'multishot', value: 90 },
    ],
    negative: null,
    confirmed: true,
    source: 'manual',
  };

  const optOff = optimizeBuilds(tiberon, sampleRiven, archon, simOff, 'sustained_dps', true);
  const optOn = optimizeBuilds(tiberon, sampleRiven, archon, simOn, 'sustained_dps', true);
  const baselineOn = optimizeBuilds(tiberon, null, archon, simOn, 'sustained_dps', true);

  const bestOff = optOff[0].breakdown;
  const bestOn = optOn[0].breakdown;
  const baseOn = baselineOn[0].breakdown;

  assert.equal(bestOff.attenuationApplied, false);
  assert.equal(bestOn.attenuationApplied, true);
  assert.equal(bestOn.attenuationMaxDpi, 1500);
  assert.equal(bestOn.attenuationMaxDps, 8000);
  assert.ok(bestOn.unattenuatedTotalDps > bestOn.totalEffectiveDps, 'Unattenuated must exceed attenuated DPS');
  assert.ok(bestOn.totalEffectiveDps <= 8000 + 1e-3, 'Attenuated total DPS must respect MDPS cap');
  // No-Riven baseline and Riven build share identical attenuation caps
  assert.equal(baseOn.attenuationMaxDpi, bestOn.attenuationMaxDpi);
  assert.equal(baseOn.attenuationMaxDps, bestOn.attenuationMaxDps);
  assert.equal(baseOn.attenuationEnabled, true);
});

// ── Priority 3: Radial Falloff & Punch-Through ───────────────────────────────

test('computeRadialFalloffMultiplier matches verified wiki linear falloff curves', () => {
  const brammaProfile = resolveWeaponMechanicProfile(getWeaponById('kuva-bramma')!).radialProfile!;
  const tonkorProfile = resolveWeaponMechanicProfile(getWeaponById('kuva-tonkor')!).radialProfile!;

  // Disabled -> always 1.0
  assert.equal(computeRadialFalloffMultiplier(5.0, brammaProfile, false), 1.0);
  // Single-target weapon (no profile) -> always 1.0
  assert.equal(computeRadialFalloffMultiplier(5.0, undefined, true), 1.0);

  // Kuva Bramma: 8.3m, 90% linear falloff
  approx(computeRadialFalloffMultiplier(0, brammaProfile, true), 1.0, 1e-6, 'bramma 0m');
  approx(computeRadialFalloffMultiplier(4.15, brammaProfile, true), 0.55, 1e-6, 'bramma mid');
  approx(computeRadialFalloffMultiplier(8.3, brammaProfile, true), 0.10, 1e-6, 'bramma edge');
  approx(computeRadialFalloffMultiplier(9.0, brammaProfile, true), 0.0, 1e-6, 'bramma outside');

  // Kuva Tonkor: 7.0m, 70% linear falloff
  approx(computeRadialFalloffMultiplier(0, tonkorProfile, true), 1.0, 1e-6, 'tonkor 0m');
  approx(computeRadialFalloffMultiplier(3.5, tonkorProfile, true), 0.65, 1e-6, 'tonkor mid');
  approx(computeRadialFalloffMultiplier(7.0, tonkorProfile, true), 0.30, 1e-6, 'tonkor edge');
  approx(computeRadialFalloffMultiplier(7.5, tonkorProfile, true), 0.0, 1e-6, 'tonkor outside');
});

test('Radial falloff only reduces radial share in damageEngine, keeping direct impact intact', () => {
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const bramma = getWeaponById('kuva-bramma')!;
  const serration = getModById('serration')!;
  const slots = toSlots([serration]);

  const atCenter = calculateWeaponDamage(bramma, slots, enemy, {
    ...BASE_SIM,
    radialFalloffEnabled: true,
    radialDistanceMeters: 0,
  });
  const atEdge = calculateWeaponDamage(bramma, slots, enemy, {
    ...BASE_SIM,
    radialFalloffEnabled: true,
    radialDistanceMeters: 8.3,
  });

  approx(atCenter.radialFalloffMultiplier, 1.0, 1e-6);
  approx(atEdge.radialFalloffMultiplier, 0.1, 1e-6);
  approx(atEdge.directComponentDamage, atCenter.directComponentDamage, 1e-3, 'Direct hit unaffected by radial falloff');
  approx(atEdge.radialComponentDamage, atCenter.radialComponentDamage * 0.1, 1e-3, 'Radial share drops to 10% at 8.3m');
});

test('computePunchThroughEstimate caps penetrated targets deterministically', () => {
  const off = computePunchThroughEstimate({
    enabled: false,
    directHitDamage: 1000,
    weaponPunchThroughMeters: 2.0,
    requestedTargets: 4,
  });
  assert.equal(off.active, false);
  assert.equal(off.targetsHitTotal, 1);
  assert.equal(off.subsequentTargetsHit, 0);

  const noPt = computePunchThroughEstimate({
    enabled: true,
    directHitDamage: 1000,
    weaponPunchThroughMeters: 0,
    requestedTargets: 4,
  });
  assert.equal(noPt.active, false);
  assert.equal(noPt.targetsHitTotal, 1);
  assert.equal(noPt.totalPenetratedLineDamage, 1000);

  const withPt = computePunchThroughEstimate({
    enabled: true,
    directHitDamage: 1000,
    weaponPunchThroughMeters: 2.0, // 1 + floor(2.0 / 0.6) = 4
    requestedTargets: 6,
  });
  assert.equal(withPt.active, true);
  assert.equal(withPt.targetsHitTotal, 4);
  assert.equal(withPt.subsequentTargetsHit, 3);
  assert.equal(withPt.interveningTargetDamage, 1000);
  assert.equal(withPt.totalPenetratedLineDamage, 4000);
});

// ── Priority 4: Simplified Gas & Blast Status-Cloud Estimates ────────────────

test('computeGasAndBlastCloudEstimates follows wiki Gas radius and Blast Update 36 rules without double-counting', () => {
  // Disabled returns zeros
  const off = computeGasAndBlastCloudEstimates({
    enabled: false,
    moddedBasePerPellet: 100,
    factionMult: 1,
    critAndAttritionMult: 1,
    viralMult: 1,
    elementalistMult: 1,
    armorDR: 0,
    statusDuration: 1,
    uptimeFactor: 1,
    fireRate: 1,
    gasProcsPerShot: 1,
    blastProcsPerShot: 1,
    gasStacks: 10,
    blastStacks: 10,
    totalTargetsInCluster: 5,
    targetSpacingMeters: 2,
  });
  assert.equal(off.enabled, false);
  assert.equal(off.gasOriginalTargetDps, 0);
  assert.equal(off.blastNearbyTotalDps, 0);

  // Gas 1 stack -> 3.3m (3.0m base + 0.3m/stack); with 2.0m spacing -> floor(3.3/2.0) = 1 nearby target
  const gas1 = computeGasAndBlastCloudEstimates({
    enabled: true,
    moddedBasePerPellet: 100,
    factionMult: 1,
    critAndAttritionMult: 1,
    viralMult: 1,
    elementalistMult: 1,
    armorDR: 0,
    statusDuration: 1,
    uptimeFactor: 1,
    fireRate: 1,
    gasProcsPerShot: 1,
    blastProcsPerShot: 0,
    gasStacks: 1,
    blastStacks: 1,
    totalTargetsInCluster: 5,
    targetSpacingMeters: 2.0,
  });
  assert.equal(gas1.gasRadiusMeters, 3.3);
  assert.equal(gas1.gasNearbyTargetsHit, 1);
  // 0.5 * 100 * (6 * 1) = 300 DPS per target
  approx(gas1.gasOriginalTargetDps, 300, 1e-6, 'Gas 1-stack original DPS');
  approx(gas1.gasNearbyTotalDps, 300, 1e-6, 'Gas 1-stack nearby total DPS');

  // Gas 10 stacks -> 6.0m; with 2.0m spacing -> floor(6.0/2.0) = 3 nearby targets
  const gas10 = computeGasAndBlastCloudEstimates({
    enabled: true,
    moddedBasePerPellet: 100,
    factionMult: 1,
    critAndAttritionMult: 1,
    viralMult: 1,
    elementalistMult: 1,
    armorDR: 0,
    statusDuration: 1,
    uptimeFactor: 1,
    fireRate: 1,
    gasProcsPerShot: 1,
    blastProcsPerShot: 0,
    gasStacks: 10,
    blastStacks: 1,
    totalTargetsInCluster: 5,
    targetSpacingMeters: 2.0,
  });
  assert.equal(gas10.gasRadiusMeters, 6.0);
  assert.equal(gas10.gasNearbyTargetsHit, 3);
  approx(gas10.gasOriginalTargetDps, 300, 1e-6, 'Gas 10-stack original stays 1x');
  approx(gas10.gasNearbyTotalDps, 900, 1e-6, 'Gas 10-stack nearby 3x without double count');

  // Blast at 5 stacks -> 1.5s fuse deals 0.3x to primary, 0 nearby AoE
  const blast5 = computeGasAndBlastCloudEstimates({
    enabled: true,
    moddedBasePerPellet: 100,
    factionMult: 1,
    critAndAttritionMult: 1,
    viralMult: 1,
    elementalistMult: 1,
    armorDR: 0,
    statusDuration: 1,
    uptimeFactor: 1,
    fireRate: 1,
    gasProcsPerShot: 0,
    blastProcsPerShot: 1,
    gasStacks: 1,
    blastStacks: 5,
    totalTargetsInCluster: 5,
    targetSpacingMeters: 2.0,
  });
  assert.equal(blast5.blastTriggerMode, 'fuse_1_5s');
  approx(blast5.blastOriginalTargetDps, 30, 1e-6, 'Blast 5-stack primary 0.3x');
  assert.equal(blast5.blastNearbyTargetsHit, 0);
  assert.equal(blast5.blastNearbyTotalDps, 0);

  // Blast at 10 stacks -> early 5.0m AoE deals 3.0x to nearby ONLY (primary NOT double-counted)
  const blast10 = computeGasAndBlastCloudEstimates({
    enabled: true,
    moddedBasePerPellet: 100,
    factionMult: 1,
    critAndAttritionMult: 1,
    viralMult: 1,
    elementalistMult: 1,
    armorDR: 0,
    statusDuration: 1,
    uptimeFactor: 1,
    fireRate: 1,
    gasProcsPerShot: 0,
    blastProcsPerShot: 1,
    gasStacks: 1,
    blastStacks: 10,
    totalTargetsInCluster: 5,
    targetSpacingMeters: 2.0,
  });
  assert.equal(blast10.blastTriggerMode, 'early_10_stack_aoe');
  assert.equal(blast10.blastRadiusMeters, 5.0);
  assert.equal(blast10.blastNearbyTargetsHit, 2); // floor(5.0 / 2.0) = 2
  approx(blast10.blastOriginalTargetDps, 30, 1e-6, 'Blast 10-stack primary NOT double-counted with 3.0x AoE');
  approx(blast10.blastNearbyTotalDps, 600, 1e-6, 'Blast 10-stack nearby 2 * 300 = 600');
});
