import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES_DATABASE, getEnemyById } from '../data/enemies';
import { getModById } from '../data/mods';
import { getWeaponById, WEAPONS_DATABASE } from '../data/weapons';
import {
  calculateWeaponDamage,
  computeArmorAfterStrips,
  getAverageHeatArmorStripPercent,
  getHeatArmorStripPercent,
} from './damageEngine';
import { optimizeBuilds } from './optimizer';
import type { Enemy, SimulationConfig, Weapon } from '../types/warframe';

const BASE_CLEAN_SIM: SimulationConfig = {
  enemyId: 'corrupted-heavy-gunner',
  enemyLevel: 100,
  steelPath: false,
  includeConditionals: false,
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

function makeSyntheticWeapon(overrides: Partial<Weapon> = {}): Weapon {
  const template = WEAPONS_DATABASE[0];
  return {
    ...template,
    id: 'synth-combat-test',
    name: 'Synthetic Test Rifle',
    category: 'Primary',
    modClass: 'Rifle',
    damage: { Impact: 100 },
    totalBaseDamage: 100,
    critChance: 0,
    critMultiplier: 2.0,
    statusChance: 0,
    multishot: 1.0,
    fireRate: 1.0,
    magazine: 1000,
    reload: 0,
    incarnonEvolutions: [],
    mechanics: [],
    ...overrides,
  };
}

function makeUnarmoredEnemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 'synth-target',
    name: 'Synthetic Target',
    faction: 'Grineer',
    baseLevel: 10,
    baseHealth: 10000,
    baseArmor: 0,
    baseShields: 0,
    resistances: {},
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'Clean test target',
    ...overrides,
  };
}

// ── 1. HIT LOCATION / HEADSHOT / WEAK-POINT TESTS ────────────────────────────

test('Body shot vs non-critical headshot (CC=0) does NOT apply 2x crit-headshot bonus', () => {
  const w = makeSyntheticWeapon({ critChance: 0, critMultiplier: 2.5 });
  const e = makeUnarmoredEnemy({ headshotMult: 3.0, weakpointMult: 3.0, weakpointType: 'head' });

  const body = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'body' });
  const head = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'headshot' });

  // Hand calc: Body = 100; Non-crit headshot = 100 * 3.0 = 300 (NOT 600!)
  assert.equal(body.effectiveDamagePerShot, 100);
  assert.equal(head.effectiveDamagePerShot, 300);
  assert.equal(head.critHeadshotBonusMult, 1.0);
});

test('Critical headshot applies intrinsic 2x bonus on top of crit and head multipliers', () => {
  const w = makeSyntheticWeapon({ critChance: 1.0, critMultiplier: 2.0 });
  const e = makeUnarmoredEnemy({ headshotMult: 3.0, weakpointMult: 3.0, weakpointType: 'head' });

  const critBody = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'body' });
  const critHead = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'critical_headshot' });

  // Hand calc: Crit body = 100 * 2.0 = 200; Crit headshot = 100 * 2.0 * 3.0 * 2.0 = 1200
  assert.equal(critBody.effectiveDamagePerShot, 200);
  assert.equal(critHead.effectiveDamagePerShot, 1200);
  assert.equal(critHead.critHeadshotBonusMult, 2.0);
});

test('Natural CC=50% headshot splits accurately between non-crit and crit-headshot hits', () => {
  const w = makeSyntheticWeapon({ critChance: 0.5, critMultiplier: 2.0 });
  const e = makeUnarmoredEnemy({ headshotMult: 3.0, weakpointMult: 3.0, weakpointType: 'head' });

  const head = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'headshot' });

  // Hand calc: 50% white headshot (100 * 3 = 300) + 50% crit headshot (100 * 2 * 3 * 2 = 1200)
  // Expected = 0.5 * 300 + 0.5 * 1200 = 150 + 600 = 750
  assert.ok(Math.abs(head.effectiveDamagePerShot - 750) < 0.01, `Expected 750, got ${head.effectiveDamagePerShot}`);
});

test('Super-crit (CC > 100%) combines exact expected crit tier with 2x crit-headshot bonus', () => {
  const w = makeSyntheticWeapon({ critChance: 2.5, critMultiplier: 3.0 });
  const e = makeUnarmoredEnemy({ headshotMult: 2.0, weakpointMult: 2.0, weakpointType: 'head' });

  const hs = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'headshot' });
  const critHs = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'critical_headshot' });

  // Hand calc:
  //   50% T2 Orange (1 + 2*(3-1) = 5.0x), 50% T3 Red (1 + 3*(3-1) = 7.0x) => avg crit = 6.0x
  //   Guaranteed crit => 100 * 6.0 * 2.0 (head) * 2.0 (crit-HS) = 2400
  assert.ok(Math.abs(hs.effectiveDamagePerShot - 2400) < 0.01);
  assert.ok(Math.abs(critHs.effectiveDamagePerShot - 2400) < 0.01);
  assert.equal(critHs.isForcedCritTier, false);
});

test('Critical headshot with CC < 100% forces Tier 1 yellow crit and flags it transparently', () => {
  const w = makeSyntheticWeapon({ critChance: 0.25, critMultiplier: 2.5 });
  const e = makeUnarmoredEnemy({ headshotMult: 3.0, weakpointMult: 3.0, weakpointType: 'head' });

  const critHs = calculateWeaponDamage(w, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'critical_headshot' });

  // Hand calc: Forced T1 crit (2.5x) * head (3.0x) * crit-HS (2.0x) * 100 = 1500
  assert.ok(Math.abs(critHs.effectiveDamagePerShot - 1500) < 0.01);
  assert.equal(critHs.isForcedCritTier, true);
});

test('Non-head weak points (Isolator Bursa & Eidolon Synovia) exclude 2x crit-headshot & Deadhead bonuses', () => {
  const w = makeSyntheticWeapon({ critChance: 1.0, critMultiplier: 2.0 });
  const bursa = { ...getEnemyById('corpus-bursa')!, baseArmor: 0, baseShields: 0, resistances: {} };
  const eidolon = { ...getEnemyById('boss-eidolon-hydrolyst')!, baseArmor: 0, baseShields: 0, resistances: {} };

  const simDeadhead: SimulationConfig = { ...BASE_CLEAN_SIM, includeConditionals: true, arcaneMode: 'deadhead' };

  // Bursa rear panel = 2.0x non-head weak point, NO 2x crit-HS, NO +30% Deadhead HS bonus!
  // Base with Deadhead +360% dmg = 100 * 4.6 = 460
  const bursaBody = calculateWeaponDamage(w, [], bursa, { ...simDeadhead, hitLocation: 'body' });
  const bursaHs = calculateWeaponDamage(w, [], bursa, { ...simDeadhead, hitLocation: 'headshot' });
  const bursaWp = calculateWeaponDamage(w, [], bursa, { ...simDeadhead, hitLocation: 'critical_weakpoint' });

  assert.ok(Math.abs(bursaBody.effectiveDamagePerShot - 920) < 0.01); // 460 * 2.0 crit
  assert.ok(Math.abs(bursaHs.effectiveDamagePerShot - 920) < 0.01); // no head on Bursa
  assert.ok(Math.abs(bursaWp.effectiveDamagePerShot - 1840) < 0.01); // 460 * 2.0 crit * 2.0 non-head WP (no 2x, no Deadhead!)

  // Eidolon Synovia = 1.0x documented non-head weak point
  const eidolonWp = calculateWeaponDamage(w, [], eidolon, { ...BASE_CLEAN_SIM, hitLocation: 'critical_weakpoint' });
  assert.ok(Math.abs(eidolonWp.effectiveDamagePerShot - 200) < 0.01); // 100 * 2.0 * 1.0
  assert.equal(eidolonWp.critHeadshotBonusMult, 1.0);
});

test('Weak-point damage mod (Crack Shot) applies to non-head weak points without double-dipping', () => {
  const crackShot = getModById('crack-shot')!; // +180% weakpointDamage, +60% Cold
  const pistol = makeSyntheticWeapon({
    modClass: 'Pistol',
    category: 'Secondary',
    damage: { Impact: 100 },
    critChance: 1.0,
    critMultiplier: 2.0,
  });
  const bursa = { ...getEnemyById('corpus-bursa')!, baseArmor: 0, baseShields: 0, resistances: {} };

  const body = calculateWeaponDamage(
    pistol,
    [{ slotIndex: 0, mod: crackShot, rank: crackShot.maxRank, effectiveDrain: 11 }],
    bursa,
    { ...BASE_CLEAN_SIM, hitLocation: 'body' }
  );
  const wp = calculateWeaponDamage(
    pistol,
    [{ slotIndex: 0, mod: crackShot, rank: crackShot.maxRank, effectiveDrain: 11 }],
    bursa,
    { ...BASE_CLEAN_SIM, hitLocation: 'critical_weakpoint' }
  );

  // Body dmg = (100 + 60 Cold) * 2.0 crit = 320
  // Non-head WP = 320 * 2.0 (Bursa WP) * (1 + 1.80 Crack Shot) = 320 * 5.6 = 1792
  assert.ok(Math.abs(body.effectiveDamagePerShot - 320) < 0.01);
  assert.ok(Math.abs(wp.effectiveDamagePerShot - 1792) < 0.01);
  assert.equal(wp.modWeakpointBonus, 1.8);
  assert.equal(wp.modHeadshotBonus, 0);
});

test('Radial / explosive weapon (Kuva Bramma) excludes headshot, weak-point, and 2x crit-headshot bonuses', () => {
  const bramma = getWeaponById('kuva-bramma')!;
  const e = makeUnarmoredEnemy({ headshotMult: 3.0, weakpointMult: 3.0, weakpointType: 'head' });

  const body = calculateWeaponDamage(bramma, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'body' });
  const hs = calculateWeaponDamage(bramma, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'headshot' });
  const critHs = calculateWeaponDamage(bramma, [], e, { ...BASE_CLEAN_SIM, hitLocation: 'critical_headshot' });

  assert.equal(hs.isRadialExcluded, true);
  assert.equal(hs.appliedLocationalMult, 1.0);
  assert.equal(hs.effectiveDamagePerShot, body.effectiveDamagePerShot);
  assert.equal(critHs.critHeadshotBonusMult, 1.0);
  assert.equal(critHs.appliedLocationalMult, 1.0);
});

test('Expected mix weights body vs head accurately based on headshotRate', () => {
  const w = makeSyntheticWeapon({ critChance: 1.0, critMultiplier: 2.0 });
  const e = makeUnarmoredEnemy({ headshotMult: 3.0, weakpointMult: 3.0, weakpointType: 'head' });

  const mix50 = calculateWeaponDamage(w, [], e, {
    ...BASE_CLEAN_SIM,
    hitLocation: 'expected',
    headshotRate: 0.5,
  });

  // Hand calc: 50% body (200) + 50% crit headshot (1200) = 700
  assert.ok(Math.abs(mix50.effectiveDamagePerShot - 700) < 0.01);
});

// ── 2. HEAT ARMOR-STRIP & MULTIPLICATIVE STACKING TESTS ──────────────────────

test('Heat armor-strip ramp matches verified Warframe milestones (0s/0.5s/1.0s/1.5s/2.0s+)', () => {
  assert.equal(getHeatArmorStripPercent(0), 0.0);
  assert.equal(getHeatArmorStripPercent(0.49), 0.0);
  assert.equal(getHeatArmorStripPercent(0.5), 0.15);
  assert.equal(getHeatArmorStripPercent(0.99), 0.15);
  assert.equal(getHeatArmorStripPercent(1.0), 0.3);
  assert.equal(getHeatArmorStripPercent(1.49), 0.3);
  assert.equal(getHeatArmorStripPercent(1.5), 0.4);
  assert.equal(getHeatArmorStripPercent(1.99), 0.4);
  assert.equal(getHeatArmorStripPercent(2.0), 0.5);
  assert.equal(getHeatArmorStripPercent(5.0), 0.5); // capped at 50% max
});

test('Heat average strip over 4.0s matches exact piecewise integral (35.625%)', () => {
  // Hand calc: (0.5*0 + 0.5*0.15 + 0.5*0.30 + 0.5*0.40 + 2.0*0.50) / 4.0 = 1.425 / 4.0 = 0.35625
  const avg4 = getAverageHeatArmorStripPercent(4.0);
  assert.ok(Math.abs(avg4 - 0.35625) < 0.0001, `Expected 0.35625, got ${avg4}`);
});

test('Armor strip stacks multiplicatively (NOT additively) and respects 2,700 cap & zero-armor enemies', () => {
  // 2000 armor + 50% other + 50% Heat = 2000 * 0.5 * 0.5 = 500 (NOT 0!)
  const mult50 = computeArmorAfterStrips(2000, 50, 0.5);
  assert.equal(mult50.armorBeforeStrip, 2000);
  assert.equal(mult50.armorAfterOtherStrip, 1000);
  assert.equal(mult50.effectiveArmor, 500);
  assert.ok(Math.abs(mult50.effectiveArmorDR - 500 / 800) < 0.0001);

  // 1000 armor + 80% other + 50% Heat = 1000 * 0.2 * 0.5 = 100 (DR = 100/400 = 25%)
  const mult80 = computeArmorAfterStrips(1000, 80, 0.5);
  assert.equal(mult80.effectiveArmor, 100);
  assert.ok(Math.abs(mult80.effectiveArmorDR - 0.25) < 0.0001);

  // Armor cap 2,700 enforced BEFORE strip: 5000 -> cap 2700 -> 50% Heat = 1350
  const capped = computeArmorAfterStrips(5000, 0, 0.5);
  assert.equal(capped.armorBeforeStrip, 2700);
  assert.equal(capped.effectiveArmor, 1350);

  // Zero-armor enemy unaffected
  const zero = computeArmorAfterStrips(0, 50, 0.5);
  assert.equal(zero.effectiveArmor, 0);
  assert.equal(zero.effectiveArmorDR, 0);
});

test('Heat strip increases BOTH direct hit damage and Heat DoT ticks, while Slash Bleed ignores armor', () => {
  const chg = getEnemyById('corrupted-heavy-gunner')!;
  const heatWeapon = makeSyntheticWeapon({ damage: { Heat: 100 }, statusChance: 1.0, multishot: 1.0 });
  const slashWeapon = makeSyntheticWeapon({ damage: { Slash: 100 }, statusChance: 1.0, multishot: 1.0 });

  const noHeatSim: SimulationConfig = { ...BASE_CLEAN_SIM, heatStripEnabled: false, heatStripMode: 'off', heatProcTimeSeconds: 0 };
  const t1Sim: SimulationConfig = { ...BASE_CLEAN_SIM, heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 1.0 };
  const t2Sim: SimulationConfig = { ...BASE_CLEAN_SIM, heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 2.0 };

  const hNo = calculateWeaponDamage(heatWeapon, [], chg, noHeatSim);
  const h1 = calculateWeaponDamage(heatWeapon, [], chg, t1Sim);
  const h2 = calculateWeaponDamage(heatWeapon, [], chg, t2Sim);

  assert.ok(hNo.enemyArmorFinal > h1.enemyArmorFinal);
  assert.ok(h1.enemyArmorFinal > h2.enemyArmorFinal);
  assert.ok(hNo.singleShotEffective < h1.singleShotEffective);
  assert.ok(h1.singleShotEffective < h2.singleShotEffective);
  assert.ok(hNo.statusDotDpsEffective < h2.statusDotDpsEffective);
  // Sustained ramp-averaged direct DPS over 4s sits strictly between 0% strip and 50% max strip
  const hRamp = calculateWeaponDamage(heatWeapon, [], chg, { ...t2Sim, combatDurationSeconds: 4 });
  assert.ok(hRamp.sustainedRampDpsEffective > hNo.sustainedDpsEffective);
  assert.ok(hRamp.sustainedRampDpsEffective < h2.sustainedDpsEffective);

  // Slash Bleed ignores armor completely so DoT DPS is identical with or without Heat strip
  const sNo = calculateWeaponDamage(slashWeapon, [], chg, noHeatSim);
  const s2 = calculateWeaponDamage(slashWeapon, [], chg, t2Sim);
  assert.equal(sNo.statusDotDpsEffective, s2.statusDotDpsEffective);
});

// ── 3. OPTIMIZER & BASELINE INTEGRATION TESTS ────────────────────────────────

test('Optimizer scores change meaningfully with Hit Location and Heat Strip time, and baseline uses identical settings', () => {
  const laetum = getWeaponById('laetum')!;
  const chg = ENEMIES_DATABASE.find((e) => e.id === 'corrupted-heavy-gunner')!;

  const bodySim: SimulationConfig = { ...BASE_CLEAN_SIM, includeConditionals: true, arcaneMode: 'merciless', hitLocation: 'body', heatStripEnabled: false, heatStripMode: 'off' };
  const critHsSim: SimulationConfig = { ...bodySim, hitLocation: 'critical_headshot', heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 2.0 };

  const bodyTop = optimizeBuilds(laetum, null, chg, bodySim, 'steel_path', false)[0];
  const critHsTop = optimizeBuilds(laetum, null, chg, critHsSim, 'steel_path', false)[0];

  assert.ok(critHsTop.breakdown.totalEffectiveDps > bodyTop.breakdown.totalEffectiveDps * 3);
  assert.equal(critHsTop.breakdown.heatStripPercent, 0.5);
  assert.equal(bodyTop.breakdown.heatStripPercent, 0);
  assert.equal(critHsTop.breakdown.hitLocationMode, 'critical_headshot');
  assert.equal(bodyTop.breakdown.hitLocationMode, 'body');

  // Switching enemy changes mitigation & effective DPS immediately
  const unarmored = ENEMIES_DATABASE.find((e) => e.id === 'infested-ancient')!;
  const vsUnarmored = optimizeBuilds(laetum, null, unarmored, bodySim, 'steel_path', false)[0];
  assert.equal(vsUnarmored.breakdown.enemyArmorFinal, 0);
  assert.notEqual(vsUnarmored.breakdown.totalEffectiveDps, bodyTop.breakdown.totalEffectiveDps);
});
