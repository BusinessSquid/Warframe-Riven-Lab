import test from 'node:test';
import assert from 'node:assert/strict';
import { getEnemyById } from '../data/enemies';
import { getWeaponById, WEAPONS_DATABASE } from '../data/weapons';
import {
  deriveScenarioSimPatch,
  getDefaultObjectiveForWeapon,
  getSupportedBuildObjectives,
  resolveExtendedWeaponProfile,
} from '../data/weaponMechanicsRegistry';
import { analyzeConfirmedRivenImpact, evaluateScenarioMatrix } from './rivenBuildAdvisor';
import { clearOptimizerCache, optimizeBuilds } from './optimizer';
import type { Riven, SimulationConfig } from '../types/warframe';

const BASE_SIM: SimulationConfig = {
  enemyId: 'corrupted-heavy-gunner',
  enemyLevel: 120,
  steelPath: true,
  includeConditionals: true,
  arcaneMode: 'none',
  comboMultiplier: 1,
  viralStacks: 0,
  armorStripPercent: 0,
  headshotRate: 0.35,
  weakpointRate: 0.35,
  hitLocation: 'expected',
  heatStripEnabled: true,
  heatStripMode: 'timed',
  heatProcTimeSeconds: 2.0,
  combatDurationSeconds: 10,
  activeIncarnonEvolutions: {},
  heatStacks: 0,
};

function makeRiven(
  id: string,
  weaponId: string,
  weaponName: string,
  positives: Riven['positives'],
  negative: Riven['negative'] = null
): Riven {
  return {
    id,
    weaponId,
    weaponName,
    rivenName: `${weaponName} Test`,
    polarity: 'Madurai',
    rank: 8,
    maxRank: 8,
    drain: 18,
    masteryRank: 14,
    rerolls: 3,
    positives,
    negative,
    confirmed: true,
    source: 'manual',
  };
}

// 1. Different critical/status profiles receive different recommendations & default objectives
test('Weapon profiles differentiate crit, AoE, and attrition weapons with accurate applicability', () => {
  const gun = getEnemyById('corrupted-heavy-gunner')!;
  const noHead = getEnemyById('boss-eidolon-hydrolyst') ?? getEnemyById('infested-ancient')!;
  const bramma = getWeaponById('kuva-bramma')!;
  const laetum = getWeaponById('laetum')!;
  const tiberon = getWeaponById('tiberon-prime')!;

  const brProfile = resolveExtendedWeaponProfile(bramma);
  const laProfile = resolveExtendedWeaponProfile(laetum);
  const tbProfile = resolveExtendedWeaponProfile(tiberon);

  assert.equal(brProfile.profileClass, 'aoe');
  assert.equal(brProfile.headshotEligible, false);
  assert.equal(laProfile.profileClass, 'attrition');
  assert.equal(laProfile.headshotEligible, true);
  assert.equal(tbProfile.profileClass, 'hybrid');
  assert.equal(getDefaultObjectiveForWeapon(bramma), 'radial_multi_target');

  const brObjectives = getSupportedBuildObjectives(bramma, gun);
  assert.equal(brObjectives.find((o) => o.value === 'headshot_damage')?.applicable, false);
  assert.equal(brObjectives.find((o) => o.value === 'weakpoint_damage')?.applicable, false);

  const tbObjectives = getSupportedBuildObjectives(tiberon, gun);
  assert.equal(tbObjectives.find((o) => o.value === 'headshot_damage')?.applicable, true);

  // Enemy with 0 armor disables Heat armor-strip objective
  const unarmored = getEnemyById('corpus-tech')!;
  if (unarmored.baseArmor === 0) {
    assert.equal(
      getSupportedBuildObjectives(tiberon, unarmored).find((o) => o.value === 'heat_armor_strip')?.applicable,
      false
    );
  }
  assert.ok(noHead);
});

// 2. Different weapon variants retain distinct IDs, dispositions, and stats
test('Weapon variants remain distinct and propagate unique stats & dispositions', () => {
  const baseVariants = WEAPONS_DATABASE.filter((w) => w.name.toLowerCase().includes('latron'));
  assert.ok(baseVariants.length >= 2, 'Expected multiple Latron variants in bundled database');
  const ids = new Set(baseVariants.map((w) => w.id));
  assert.equal(ids.size, baseVariants.length, 'Variant IDs must remain strictly unique');
  const latronInc = getWeaponById('latron-prime-incarnon');
  if (latronInc) {
    assert.equal(resolveExtendedWeaponProfile(latronInc).hasIncarnon, true);
    assert.equal(resolveExtendedWeaponProfile(latronInc).gunCoMode, 'direct_only_multiplicative');
  }
});

// 3. Two different Rivens on the same weapon yield different recommendations and replacement slots
test('Two Rivens with different stats produce distinct impact analyses and build recommendations', () => {
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const tiberon = getWeaponById('tiberon-prime')!;

  const critMsRiven = makeRiven('riv-crit-ms', tiberon.id, tiberon.name, [
    { stat: 'critDamage', value: 140 },
    { stat: 'multishot', value: 110 },
  ]);
  const elemFrRiven = makeRiven('riv-tox-fr', tiberon.id, tiberon.name, [
    { stat: 'elementalToxin', value: 130 },
    { stat: 'fireRate', value: 85 },
  ]);

  const impactA = analyzeConfirmedRivenImpact(tiberon, critMsRiven, enemy, BASE_SIM, 'balanced_dps');
  const impactB = analyzeConfirmedRivenImpact(tiberon, elemFrRiven, enemy, BASE_SIM, 'balanced_dps');

  assert.ok(impactA.bestReplacedModName, 'Expected a computed replacement mod for Crit+MS Riven');
  assert.ok(impactB.bestReplacedModName, 'Expected a computed replacement mod for Toxin+FR Riven');
  assert.notEqual(
    impactA.withRivenBuild.breakdown.objectiveScore,
    impactB.withRivenBuild.breakdown.objectiveScore,
    'Different Riven stats must produce distinct calculated scores'
  );
  // Confirmed Riven stays locked in slot 0
  assert.equal(impactA.withRivenBuild.slots[0].isRiven, true);
  assert.equal(impactA.withRivenBuild.slots[0].riven?.id, critMsRiven.id);
  // Same-settings baseline comparison
  assert.equal(impactA.noRivenBuild.slots.every((s) => !s.isRiven), true);
  assert.equal(impactA.noRivenBuild.breakdown.armorBeforeStrip, impactA.withRivenBuild.breakdown.armorBeforeStrip);
});

// 4. Negative Riven stat materially affects the appropriate objective (Laetum -CC helps Attrition!)
test('Negative Critical Chance helps Laetum Attrition and hurts a standard crit rifle', () => {
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const laetum = getWeaponById('laetum')!;
  const tiberon = getWeaponById('tiberon-prime')!;

  const laetumNegCC = makeRiven(
    'laetum-neg-cc',
    laetum.id,
    laetum.name,
    [
      { stat: 'multishot', value: 90 },
      { stat: 'elementalHeat', value: 95 },
    ],
    { stat: 'critChance', value: -55 }
  );
  const tibNegCC = makeRiven(
    'tib-neg-cc',
    tiberon.id,
    tiberon.name,
    [
      { stat: 'multishot', value: 90 },
      { stat: 'elementalHeat', value: 95 },
    ],
    { stat: 'critChance', value: -55 }
  );

  // Pure body-shot Attrition test (avoids 2x crit-headshot bonus competing with Attrition non-crits)
  const laImpact = analyzeConfirmedRivenImpact(
    laetum,
    laetumNegCC,
    enemy,
    { ...BASE_SIM, hitLocation: 'body' },
    'sustained_dps'
  );
  const tbImpact = analyzeConfirmedRivenImpact(tiberon, tibNegCC, enemy, BASE_SIM, 'max_crit');

  assert.ok(
    (laImpact.negativeImpactPercent ?? 0) > 5,
    `Expected −CC to strongly help Laetum body-shot Attrition, got ${laImpact.negativeImpactPercent}%`
  );
  assert.ok(
    (tbImpact.negativeImpactPercent ?? 0) < 0,
    `Expected −CC to hurt Tiberon crit objective, got ${tbImpact.negativeImpactPercent}%`
  );
});

// 5. Objectives produce different rankings (max_crit vs status_output, headshot vs body, Heat strip timing)
test('Crit, status, headshot, and Heat armor-strip objectives respond to their own assumptions', () => {
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const tiberon = getWeaponById('tiberon-prime')!;

  const critTop = optimizeBuilds(tiberon, null, enemy, BASE_SIM, 'max_crit', false)[0];
  const statusTop = optimizeBuilds(tiberon, null, enemy, BASE_SIM, 'status_output', false)[0];
  assert.notEqual(
    critTop.breakdown.objectiveScore,
    statusTop.breakdown.objectiveScore,
    'max_crit and status_output must use distinct scoring paths'
  );

  const hsSim = { ...BASE_SIM, ...deriveScenarioSimPatch('headshot_damage', tiberon, enemy, BASE_SIM) };
  assert.equal(hsSim.hitLocation, 'headshot');
  const hsTop = optimizeBuilds(tiberon, null, enemy, hsSim, 'headshot_damage', false)[0];
  assert.equal(hsTop.breakdown.hitLocationMode, 'headshot');

  // Heat strip at 0.5s vs 2.0s changes enemy armor & DPS
  const heat05 = optimizeBuilds(
    tiberon,
    null,
    enemy,
    { ...BASE_SIM, heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 0.5 },
    'heat_armor_strip',
    false
  )[0];
  const heat20 = optimizeBuilds(
    tiberon,
    null,
    enemy,
    { ...BASE_SIM, heatStripEnabled: true, heatStripMode: 'timed', heatProcTimeSeconds: 2.0 },
    'heat_armor_strip',
    false
  )[0];
  assert.ok(heat20.breakdown.heatStripPercent > heat05.breakdown.heatStripPercent);
  assert.ok(heat20.breakdown.objectiveScore > heat05.breakdown.objectiveScore);
});

// 6. Gas, Blast, radial, attenuation, and GunCO matrix paths run honestly and respect constraints
test('Scenario comparison matrix returns valid non-duplicate builds and respects compatibility & capacity', () => {
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const bramma = getWeaponById('kuva-bramma')!;
  const archon = getEnemyById('boss-archon-boreal')!;

  const brammaRiven = makeRiven('br-riv', bramma.id, bramma.name, [
    { stat: 'critDamage', value: 135 },
    { stat: 'fireRate', value: 75 },
  ]);

  const rows = evaluateScenarioMatrix(bramma, brammaRiven, null, enemy, BASE_SIM);
  assert.ok(rows.length >= 6, 'Expected multiple applicable scenarios for Kuva Bramma');
  // Headshot & weak-point must be excluded for radial-only Kuva Bramma
  assert.equal(rows.some((r) => r.objective === 'headshot_damage'), false);
  assert.equal(rows.some((r) => r.objective === 'weakpoint_damage'), false);
  // Gas and Blast area rows must be present and clearly marked partial (estimates)
  const gasRow = rows.find((r) => r.objective === 'gas_area');
  const blastRow = rows.find((r) => r.objective === 'blast_area');
  assert.equal(gasRow?.supportLevel, 'partial');
  assert.equal(blastRow?.supportLevel, 'partial');

  // Verify every recommended build obeys no-duplicate mod, exclusiveGroup, slot count, and capacity rules
  for (const row of rows) {
    const b = row.recommendedBuild;
    assert.ok(b.slots.length <= 8, 'Build must not exceed 8 slots');
    assert.ok(b.totalCapacityUsed <= b.capacityLimit, `Capacity exceeded on ${row.objective}: ${b.totalCapacityUsed}/${b.capacityLimit}`);
    const modIds = b.slots.filter((s) => s.mod).map((s) => s.mod!.id);
    assert.equal(new Set(modIds).size, modIds.length, `Duplicate mod detected on ${row.objective}`);
    const groups = b.slots.filter((s) => s.mod?.exclusiveGroup).map((s) => s.mod!.exclusiveGroup!);
    assert.equal(new Set(groups).size, groups.length, `Exclusive group conflict on ${row.objective}`);
    // Confirmed Riven stays locked and is never replaced automatically
    assert.equal(b.slots[0].isRiven, true);
    assert.equal(b.slots[0].riven?.id, brammaRiven.id);
  }

  // Boss attenuation row appears automatically for Archon Boreal
  const bossRows = evaluateScenarioMatrix(bramma, brammaRiven, null, archon, BASE_SIM, ['boss_attenuation']);
  assert.equal(bossRows.length, 1);
  assert.equal(bossRows[0].recommendedBuild.breakdown.attenuationEnabled, true);
  assert.equal(bossRows[0].supportLevel, 'partial');
});

// 7. No stale cached results when weapon, Riven, objective, enemy, or scenario changes
test('Optimizer cache invalidates accurately whenever Riven, enemy, or simulation inputs change', () => {
  clearOptimizerCache();
  const gunner = getEnemyById('corrupted-heavy-gunner')!;
  const tech = getEnemyById('corpus-tech')!;
  const tiberon = getWeaponById('tiberon-prime')!;

  const r1 = makeRiven('cache-r1', tiberon.id, tiberon.name, [
    { stat: 'critDamage', value: 120 },
    { stat: 'multishot', value: 80 },
  ]);
  const r2 = makeRiven('cache-r1', tiberon.id, tiberon.name, [
    { stat: 'critDamage', value: 200 }, // Same ID, changed stat value!
    { stat: 'multishot', value: 80 },
  ]);

  const b1 = optimizeBuilds(tiberon, r1, gunner, BASE_SIM, 'balanced_dps', true)[0];
  const b2 = optimizeBuilds(tiberon, r2, gunner, BASE_SIM, 'balanced_dps', true)[0];
  const b3 = optimizeBuilds(tiberon, r1, tech, { ...BASE_SIM, enemyId: tech.id }, 'balanced_dps', true)[0];

  assert.ok(b2.breakdown.objectiveScore > b1.breakdown.objectiveScore, 'Cache must not return stale score after Riven stat edit');
  assert.notEqual(b3.breakdown.enemyArmorFinal, b1.breakdown.enemyArmorFinal, 'Cache must not return stale enemy defenses');
});
