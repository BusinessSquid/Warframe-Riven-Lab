import { ENEMIES_DATABASE, scaleEnemyStats } from '../data/enemies';
import { getModById } from '../data/mods';
import { PRESET_RIVENS } from '../data/presetRivens';
import { getWeaponById } from '../data/weapons';
import {
  calculateWeaponDamage,
  computeArmorAfterStrips,
  computeCritTiers,
  getHeatArmorStripPercent,
  getViralMultiplier,
} from './damageEngine';
import { optimizeBuilds } from './optimizer';
import { computeWeaponRivenProfile } from './recommendations';
import { evaluateRivenStatRoll } from './rivenEngine';
import type { SimulationConfig, ValidationTestResult } from '../types/warframe';

const DEFAULT_SIM: SimulationConfig = {
  enemyId: 'corrupted-heavy-gunner',
  enemyLevel: 165,
  steelPath: true,
  includeConditionals: true,
  arcaneMode: 'merciless',
  comboMultiplier: 12,
  viralStacks: 10,
  armorStripPercent: 0,
  headshotRate: 0.35,
  activeIncarnonEvolutions: {},
  heatStacks: 0,
};

export function runCalculationValidationSuite(): ValidationTestResult[] {
  const results: ValidationTestResult[] = [];
  const chg = ENEMIES_DATABASE.find((e) => e.id === 'corrupted-heavy-gunner')!;

  // 1. Critical tier expectation math
  const critTest = computeCritTiers(2.5, 4.0);
  const expectedCrit = 1 + 2.5 * (4.0 - 1); // 8.5x
  results.push({
    id: 'crit-tier-math',
    name: 'Critical Tier Expectation Formula',
    category: 'Crit Math',
    expected: '8.50× (50% Orange / 50% Red)',
    actual: `${critTest.avgCritMult.toFixed(2)}× (${critTest.tiers.map((t) => `${Math.round(t.probability * 100)}% T${t.tier}`).join(' / ')})`,
    passed: Math.abs(critTest.avgCritMult - expectedCrit) < 0.001,
    status: 'Validated',
    detail: 'Verifies exact Warframe crit tier expectation: 1 + CC × (CD − 1).',
  });

  // 2. Modernized Armor DR Cap (2,700 armor = 90% DR)
  const spEnemy = scaleEnemyStats(chg, 300, true);
  results.push({
    id: 'armor-cap',
    name: 'Enemy Armor Cap (Jade Shadows)',
    category: 'Enemy Mitigation',
    expected: '2,700 armor (90.0% DR)',
    actual: `${spEnemy.armor.toLocaleString()} armor (${(spEnemy.armorDR * 100).toFixed(1)}% DR)`,
    passed: spEnemy.armor === 2700 && Math.abs(spEnemy.armorDR - 0.9) < 0.001,
    status: 'Validated',
    detail: 'Enemy armor caps at 2,700 so unstripped DR never exceeds 90%.',
  });

  // 3. Viral stack scaling
  const v1 = getViralMultiplier(1);
  const v10 = getViralMultiplier(10);
  results.push({
    id: 'viral-scaling',
    name: 'Viral Status Health Amplification',
    category: 'Status Effects',
    expected: '1 stack: 2.00× | 10 stacks: 4.25×',
    actual: `1 stack: ${v1.toFixed(2)}× | 10 stacks: ${v10.toFixed(2)}×`,
    passed: v1 === 2.0 && v10 === 4.25,
    status: 'Validated',
    detail: 'Exact Warframe Viral curve: +100% on stack 1, +25% per additional stack up to +325%.',
  });

  // 4. Mandatory Riven Inclusion in Optimizer
  const torid = getWeaponById('torid-incarnon')!;
  const toridRiven = PRESET_RIVENS['torid-incarnon'];
  const optTorid = optimizeBuilds(torid, toridRiven, chg, DEFAULT_SIM, 'steel_path');
  const allContainRiven = optTorid.length > 0 && optTorid.every((b) => b.slots.some((s) => s.isRiven && s.riven?.id === toridRiven.id));
  results.push({
    id: 'mandatory-riven',
    name: 'Mandatory Riven Slot Lock',
    category: 'Build Optimizer',
    expected: 'Riven present in 5/5 optimized builds',
    actual: `${optTorid.filter((b) => b.slots.some((s) => s.isRiven)).length}/${optTorid.length} builds include Riven`,
    passed: allContainRiven,
    status: 'Validated',
    detail: 'Optimizer always reserves 1 of the 8 slots for the user’s confirmed Riven.',
  });

  // 5. Laetum Negative Crit Chance Attrition Synergy
  const laetum = getWeaponById('laetum')!;
  const laetumNegCC = PRESET_RIVENS['laetum'];
  const laetumPosCC = {
    ...laetumNegCC,
    id: 'test-pos-cc',
    negative: null,
    positives: [
      { stat: 'multishot' as const, value: 69.2 },
      { stat: 'damage' as const, value: 124.8 },
      { stat: 'critChance' as const, value: 95.0 },
    ],
  };
  const dNeg = calculateWeaponDamage(laetum, [{ slotIndex: 0, isRiven: true, riven: laetumNegCC, effectiveDrain: 18 }], chg, DEFAULT_SIM);
  const dPos = calculateWeaponDamage(laetum, [{ slotIndex: 0, isRiven: true, riven: laetumPosCC, effectiveDrain: 18 }], chg, DEFAULT_SIM);
  results.push({
    id: 'attrition-neg-cc',
    name: 'Laetum Negative CC Attrition Boost',
    category: 'Weapon Mechanics',
    expected: '−CC Riven outperforms +CC Riven',
    actual: `−CC: ${Math.round(dNeg.totalEffectiveDps).toLocaleString()} vs +CC: ${Math.round(dPos.totalEffectiveDps).toLocaleString()} DPS`,
    passed: dNeg.totalEffectiveDps > dPos.totalEffectiveDps,
    status: 'Validated',
    detail: 'Devouring Attrition triggers 21× damage on 50% of non-critical hits.',
  });

  // 6. Elemental Combination Order (Toxin + Cold = Viral)
  const mal = getModById('malignant-force')!;
  const rime = getModById('rime-rounds')!;
  const elTest = calculateWeaponDamage(
    getWeaponById('tiberon-prime')!,
    [
      { slotIndex: 0, mod: mal, rank: mal.maxRank, effectiveDrain: 7 },
      { slotIndex: 1, mod: rime, rank: rime.maxRank, effectiveDrain: 7 },
    ],
    chg,
    DEFAULT_SIM
  );
  const hasViral = elTest.elementalDistribution.some((e) => e.element === 'Viral');
  results.push({
    id: 'elemental-combo',
    name: 'Elemental Combination (Toxin + Cold → Viral)',
    category: 'Elementals',
    expected: 'Viral present in damage distribution',
    actual: elTest.elementalDistribution.map((e) => e.element).join(', '),
    passed: hasViral,
    status: 'Validated',
    detail: 'Combines primary elementals in slot order before appending innate weapon elements.',
  });

  // 7. GunCO Multiplicative vs Additive Check
  const latron = getWeaponById('latron-prime-incarnon')!;
  const galvApt = getModById('galvanized-aptitude')!;
  const gTest = calculateWeaponDamage(
    latron,
    [{ slotIndex: 0, mod: galvApt, rank: galvApt.maxRank, effectiveDrain: 12 }],
    chg,
    DEFAULT_SIM
  );
  results.push({
    id: 'gunco-mult',
    name: 'Multiplicative GunCO (Galvanized Aptitude)',
    category: 'Mod Stacking',
    expected: 'GunCO multiplier > 1.0× on projectile weapon',
    actual: `${gTest.gunCOMultiplier.toFixed(2)}× multiplicative`,
    passed: gTest.gunCOMultiplier > 1.0,
    status: 'Validated',
    detail: 'Latron Prime Incarnon receives multiplicative direct damage from Galvanized Aptitude.',
  });

  // 8. Riven Disposition Roll Range Scaling (formula invariance across dispositions)
  const highDispWeapon = { ...torid, disposition: 1.3 };
  const lowDispWeapon = { ...getWeaponById('kuva-bramma')!, disposition: 0.65 };
  const highDispRoll = evaluateRivenStatRoll({ stat: 'critDamage', value: 150 }, highDispWeapon, 3, true, false, 8, 8);
  const lowDispRoll = evaluateRivenStatRoll({ stat: 'critDamage', value: 70 }, lowDispWeapon, 3, true, false, 8, 8);
  results.push({
    id: 'riven-disp-scaling',
    name: 'Riven Disposition Range Scaling',
    category: 'Riven Engine',
    expected: '1.30 disp avg = 2× 0.65 disp avg',
    actual: `1.30 avg ${highDispRoll.avg}% vs 0.65 avg ${lowDispRoll.avg}%`,
    passed: Math.abs(highDispRoll.avg / lowDispRoll.avg - 2.0) < 0.05,
    status: 'Validated',
    detail: 'Linearly scales base stat by disposition and 3-pos/1-neg scalar (0.9375×). Live catalog uses Oct 2026 standardized 1.20 baseline.',
  });

  // 9. Weapon-Specific Recommendation Divergence
  const laetumProfile = computeWeaponRivenProfile(laetum, chg, DEFAULT_SIM, 'steel_path');
  const toridProfile = computeWeaponRivenProfile(torid, chg, DEFAULT_SIM, 'steel_path');
  const laetumBestNeg = laetumProfile.rankedNegatives[0]?.stat;
  const toridBestNeg = toridProfile.rankedNegatives[0]?.stat;
  results.push({
    id: 'rec-divergence',
    name: 'Weapon-Specific Recommendation Divergence',
    category: 'Recommendations',
    expected: 'Distinct profiles for Laetum vs Torid',
    actual: `Laetum best neg: ${laetumBestNeg} | Torid best neg: ${toridBestNeg}`,
    passed: laetumBestNeg !== toridBestNeg,
    status: 'Validated',
    detail: 'Confirms recommendation engine computes per-weapon math rather than generic templates.',
  });

  // 10. Slash Bleed per-pellet tick (independent hand-calculated check, no multishot double-count)
  const slashRifle = {
    ...torid,
    id: 'audit-slash-rifle',
    name: 'Audit Slash Rifle',
    damage: { Slash: 100 },
    totalBaseDamage: 100,
    critChance: 0,
    critMultiplier: 2.0,
    statusChance: 1.0,
    multishot: 2.0,
    fireRate: 1.0,
    magazine: 1000,
    reload: 0,
    incarnonEvolutions: [],
    mechanics: [],
  };
  const auditSim: SimulationConfig = {
    ...DEFAULT_SIM,
    viralStacks: 0,
    armorStripPercent: 0,
    headshotRate: 0,
    includeConditionals: false,
    arcaneMode: 'none',
    heatStacks: 0,
  };
  const slashRes = calculateWeaponDamage(slashRifle, [], chg, auditSim);
  const slashEntry = slashRes.elementalDistribution.find((e) => e.element === 'Slash');
  const expectedBleedTick = 35; // 0.35 * 100 base * 1^2 faction * 1 crit * 1 viral * 1 elementalist
  const expectedBleedSteadyDps = 2.0 * 1.0 * 35 * 6; // 2 procs/sec * 35/tick * 6 ticks = 420
  results.push({
    id: 'slash-bleed-exact',
    name: 'Slash Bleed Tick & Multishot Parity',
    category: 'Status DoT',
    expected: `Tick ${expectedBleedTick} | Steady DPS ${expectedBleedSteadyDps}`,
    actual: `Tick ${slashEntry?.dotDamagePerTick.toFixed(1) ?? '0'} | DPS ${slashRes.statusDotDpsEffective.toFixed(1)}`,
    passed:
      Boolean(slashEntry) &&
      Math.abs((slashEntry?.dotDamagePerTick ?? 0) - expectedBleedTick) < 0.01 &&
      Math.abs(slashRes.statusDotDpsEffective - expectedBleedSteadyDps) < 0.01,
    status: 'Validated',
    detail: 'Verifies Bleed uses per-pellet base damage (0.35×) and 6 ticks over 6s with no multishot double-counting.',
  });

  // 11. Electricity instant tick + 6 periodic ticks = 7 ticks total at SD=1.0
  const elecRifle = {
    ...slashRifle,
    id: 'audit-elec-rifle',
    damage: { Electricity: 100 },
    multishot: 1.0,
    statusChance: 1.0,
  };
  const noResistEnemy = { ...chg, resistances: {}, baseArmor: 0, baseShields: 0 };
  const elecRes = calculateWeaponDamage(elecRifle, [], noResistEnemy, auditSim);
  const expectedElecDps = 1.0 * 1.0 * 50 * 7; // 0.5 * 100 * 7 ticks = 350
  results.push({
    id: 'electric-dot-ticks',
    name: 'Electricity Status Tick Count (1 + 6)',
    category: 'Status DoT',
    expected: `Steady DPS ${expectedElecDps}`,
    actual: `DPS ${elecRes.statusDotDpsEffective.toFixed(1)}`,
    passed: Math.abs(elecRes.statusDotDpsEffective - expectedElecDps) < 0.01,
    status: 'Validated',
    detail: 'Verifies Electricity procs trigger 1 immediate tick plus 6 ticks over 6s (7 ticks total at base Status Duration).',
  });

  // 12. Toxin direct hit has no invented 1.25x bonus against shielded targets
  const toxRifle = { ...slashRifle, id: 'audit-tox-rifle', damage: { Toxin: 100 }, multishot: 1.0, statusChance: 0 };
  const shieldedNoArmor = { ...chg, resistances: {}, baseArmor: 0, baseShields: 500 };
  const toxRes = calculateWeaponDamage(toxRifle, [], shieldedNoArmor, auditSim);
  results.push({
    id: 'toxin-no-fake-bonus',
    name: 'Toxin Shield Bypass (No Fake 1.25× Bonus)',
    category: 'Elementals',
    expected: 'Direct hit 100.0 (unmitigated, no bonus)',
    actual: `Direct hit ${toxRes.effectiveDamagePerShot.toFixed(1)}`,
    passed: Math.abs(toxRes.effectiveDamagePerShot - 100) < 0.01,
    status: 'Validated',
    detail: 'Confirms Toxin bypasses shields without adding an unverified 1.25× direct damage bonus.',
  });

  // 13. Timed Heat armor strip ramp & multiplicative external strip stacking
  const h0 = getHeatArmorStripPercent(0);
  const h05 = getHeatArmorStripPercent(0.5);
  const h1 = getHeatArmorStripPercent(1.0);
  const h15 = getHeatArmorStripPercent(1.5);
  const h2 = getHeatArmorStripPercent(2.0);
  const multArmor = computeArmorAfterStrips(2000, 50, h2); // 2000 * 0.5 * 0.5 = 500
  results.push({
    id: 'heat-strip-ramp',
    name: 'Heat Armor-Strip Ramp & Multiplicative Stacking',
    category: 'Enemy Mitigation',
    expected: '0/15/30/40/50% ramp | 2000 × 0.5 × 0.5 = 500',
    actual: `${h0 * 100}/${h05 * 100}/${h1 * 100}/${h15 * 100}/${h2 * 100}% | ${multArmor.effectiveArmor} armor`,
    passed:
      h0 === 0 &&
      h05 === 0.15 &&
      h1 === 0.3 &&
      h15 === 0.4 &&
      h2 === 0.5 &&
      multArmor.effectiveArmor === 500,
    status: 'Validated',
    detail: 'Verifies Heat 0.5s–2.0s ramp milestones and multiplicative stacking with non-ability armor strip.',
  });

  // 14. Critical Headshot 2x bonus vs non-head weak point separation
  const critRifle = {
    ...slashRifle,
    id: 'audit-crit-hs',
    damage: { Puncture: 100 },
    critChance: 1.0,
    critMultiplier: 2.0,
    statusChance: 0,
    multishot: 1.0,
  };
  const bodyHit = calculateWeaponDamage(critRifle, [], noResistEnemy, { ...auditSim, hitLocation: 'body' });
  const critHs = calculateWeaponDamage(critRifle, [], noResistEnemy, { ...auditSim, hitLocation: 'critical_headshot' });
  const bursa = ENEMIES_DATABASE.find((e) => e.id === 'corpus-bursa')!;
  const bursaNoArmor = { ...bursa, baseArmor: 0, baseShields: 0, resistances: {} };
  const bursaWp = calculateWeaponDamage(critRifle, [], bursaNoArmor, { ...auditSim, hitLocation: 'critical_weakpoint' });
  // Body: 100 * 2.0 = 200. Head (3x) crit headshot: 100 * 2.0 * 3.0 * 2.0 = 1200. Bursa non-head WP (2x): 100 * 2.0 * 2.0 = 400 (no 2x!)
  results.push({
    id: 'crit-headshot-separation',
    name: 'Critical Headshot (2×) vs Non-Head Weak Point',
    category: 'Hit Location',
    expected: 'Body 200 | Crit HS 1,200 | Bursa Non-Head WP 400',
    actual: `Body ${bodyHit.effectiveDamagePerShot.toFixed(0)} | Crit HS ${critHs.effectiveDamagePerShot.toFixed(0)} | Bursa WP ${bursaWp.effectiveDamagePerShot.toFixed(0)}`,
    passed:
      Math.abs(bodyHit.effectiveDamagePerShot - 200) < 0.1 &&
      Math.abs(critHs.effectiveDamagePerShot - 1200) < 0.1 &&
      Math.abs(bursaWp.effectiveDamagePerShot - 400) < 0.1,
    status: 'Validated',
    detail: 'Confirms intrinsic 2× critical-headshot multiplier applies strictly to crits on heads, never non-head weak points.',
  });

  return results;
}
