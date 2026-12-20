import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES_DATABASE, scaleEnemyStats } from '../data/enemies';
import { getModById, getModDrainAtRank, getModStatScale, MODS_DATABASE } from '../data/mods';
import { PRESET_RIVENS } from '../data/presetRivens';
import { getWeaponById } from '../data/weapons';
import { calculateWeaponDamage, computeCritTiers, getViralMultiplier } from './damageEngine';
import { assignPolaritiesAndForma, optimizeBuilds } from './optimizer';
import { computeWeaponRivenProfile } from './recommendations';
import { analyzeRiven } from './rivenEngine';
import { runCalculationValidationSuite } from './validation';
import {
  computeModDiff,
  evaluateNegativeStatImpact,
  hasWeaponMismatch,
  matchWeaponByName,
  rankComparisonEntries,
} from './comparisonEngine';
import { createSyntheticRiven } from './rivenEngine';
import { WEAPONS_DATABASE } from '../data/weapons';
import type { ComparisonEntry, SimulationConfig } from '../types/warframe';

const sim: SimulationConfig = {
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

const enemy = ENEMIES_DATABASE.find((e) => e.id === 'corrupted-heavy-gunner')!;

test('Critical tier expectation matches Warframe formula', () => {
  const res = computeCritTiers(2.5, 4.0);
  assert.equal(Number(res.avgCritMult.toFixed(4)), 8.5);
  assert.equal(res.tiers.length, 2);
  assert.equal(res.tiers[0].tier, 2);
  assert.equal(res.tiers[1].tier, 3);
});

test('Enemy armor caps at 2700 (90% max DR) under Steel Path scaling', () => {
  const scaled = scaleEnemyStats(enemy, 500, true);
  assert.equal(scaled.armor, 2700);
  assert.equal(Number(scaled.armorDR.toFixed(4)), 0.9);
});

test('Viral multiplier matches 1 stack = 2.0x and 10 stacks = 4.25x', () => {
  assert.equal(getViralMultiplier(0), 1.0);
  assert.equal(getViralMultiplier(1), 2.0);
  assert.equal(getViralMultiplier(10), 4.25);
});

test('Optimizer ALWAYS includes the mandatory Riven in all top 5 builds', () => {
  const torid = getWeaponById('torid-incarnon')!;
  const riven = PRESET_RIVENS['torid-incarnon'];
  const builds = optimizeBuilds(torid, riven, enemy, sim, 'steel_path');
  assert.equal(builds.length, 5);
  for (const b of builds) {
    assert.ok(b.slots.some((s) => s.isRiven && s.riven?.id === riven.id));
    assert.ok(b.slots.length === 8);
    assert.ok(b.totalCapacityUsed <= b.capacityLimit);
  }
  assert.ok(builds[0].breakdown.objectiveScore >= builds[4].breakdown.objectiveScore);
});

test('Laetum Attrition rewards negative Critical Chance over positive CC', () => {
  const laetum = getWeaponById('laetum')!;
  const negCC = PRESET_RIVENS['laetum'];
  const posCC = {
    ...negCC,
    id: 'pos-cc-test',
    negative: null,
    positives: [
      { stat: 'multishot' as const, value: 69.2 },
      { stat: 'damage' as const, value: 124.8 },
      { stat: 'critChance' as const, value: 95.0 },
    ],
  };
  const dNeg = calculateWeaponDamage(laetum, [{ slotIndex: 0, isRiven: true, riven: negCC, effectiveDrain: 18 }], enemy, sim);
  const dPos = calculateWeaponDamage(laetum, [{ slotIndex: 0, isRiven: true, riven: posCC, effectiveDrain: 18 }], enemy, sim);
  assert.ok(dNeg.totalEffectiveDps > dPos.totalEffectiveDps);
});

test('Elemental combination creates Viral from Toxin + Cold', () => {
  const tiberon = getWeaponById('tiberon-prime')!;
  const mal = getModById('malignant-force')!;
  const rime = getModById('rime-rounds')!;
  const bd = calculateWeaponDamage(
    tiberon,
    [
      { slotIndex: 0, mod: mal, rank: mal.maxRank, effectiveDrain: 7 },
      { slotIndex: 1, mod: rime, rank: rime.maxRank, effectiveDrain: 7 },
    ],
    enemy,
    sim
  );
  assert.ok(bd.elementalDistribution.some((e) => e.element === 'Viral'));
});

test('Riven analyzer produces valid grade and warnings on mismatched weapon', () => {
  const toridRiven = PRESET_RIVENS['torid-incarnon'];
  const laetum = getWeaponById('laetum')!;
  const analysis = analyzeRiven(toridRiven, laetum);
  assert.ok(analysis.warnings.length > 0);
  assert.ok(['S+', 'S', 'A', 'B', 'C'].includes(analysis.overallGrade));
});

test('Weapon-specific Riven recommendations diverge for Laetum vs Torid', () => {
  const laetum = getWeaponById('laetum')!;
  const torid = getWeaponById('torid-incarnon')!;
  const lProf = computeWeaponRivenProfile(laetum, enemy, sim, 'steel_path');
  const tProf = computeWeaponRivenProfile(torid, enemy, sim, 'steel_path');
  assert.equal(lProf.rankedNegatives[0].stat, 'critChance');
  assert.notEqual(lProf.rankedNegatives[0].stat, tProf.rankedNegatives[0].stat);
});

test('Full validation suite passes all checks', () => {
  const results = runCalculationValidationSuite();
  assert.ok(results.length >= 9);
  const failed = results.filter((r) => !r.passed);
  assert.equal(failed.length, 0, `Failed checks: ${failed.map((f) => f.name).join(', ')}`);
});

test('Comparison engine ranks 4+ rolls simultaneously and locks each Riven into Slot 1', () => {
  const torid = getWeaponById('torid-incarnon')!;
  const entries: ComparisonEntry[] = [
    {
      id: 'e1',
      label: 'Original Roll',
      isOriginal: true,
      sourceType: 'preset',
      riven: PRESET_RIVENS['torid-incarnon'],
      ocrStatus: 'verified',
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'e2',
      label: 'Roll 2',
      sourceType: 'hypothetical',
      riven: createSyntheticRiven(torid, ['damage', 'multishot'], 'zoom', 'Roll 2'),
      ocrStatus: 'verified',
      createdAt: 2,
      updatedAt: 2,
    },
    {
      id: 'e3',
      label: 'Roll 3',
      sourceType: 'hypothetical',
      riven: createSyntheticRiven(torid, ['critDamage', 'elementalToxin'], 'recoil', 'Roll 3'),
      ocrStatus: 'verified',
      createdAt: 3,
      updatedAt: 3,
    },
    {
      id: 'e4',
      label: 'Roll 4',
      sourceType: 'hypothetical',
      riven: createSyntheticRiven(torid, ['fireRate', 'statusChance'], 'ammoMax', 'Roll 4'),
      ocrStatus: 'verified',
      createdAt: 4,
      updatedAt: 4,
    },
  ];
  const ranked = rankComparisonEntries(torid, entries, enemy, sim, 'steel_path');
  assert.equal(ranked.length, 4);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[3].rank, 4);
  assert.ok(ranked[0].build.breakdown.objectiveScore >= ranked[3].build.breakdown.objectiveScore);
  for (const row of ranked) {
    assert.ok(row.build.slots.some((s) => s.isRiven && s.riven?.id === row.entry.riven.id));
    assert.equal(row.build.slots.length, 8);
    assert.ok(row.dpsDeltaVsOriginalPct !== null);
  }
});

test('Weapon mismatch detection and fuzzy matching catch wrong-weapon Rivens', () => {
  const torid = getWeaponById('torid-incarnon')!;
  const laetum = getWeaponById('laetum')!;
  const matchedBase = matchWeaponByName('Torid', WEAPONS_DATABASE);
  assert.equal(matchedBase?.id, 'torid');
  const matchedIncarnon = matchWeaponByName('Torid (Incarnon)', WEAPONS_DATABASE);
  assert.equal(matchedIncarnon?.id, 'torid-incarnon');

  const entry: ComparisonEntry = {
    id: 'mismatch-1',
    label: 'Torid Riven on Laetum',
    sourceType: 'screenshot',
    riven: PRESET_RIVENS['torid-incarnon'],
    detectedWeaponName: 'Torid',
    ocrStatus: 'needs_review',
    createdAt: 1,
    updatedAt: 1,
  };
  assert.equal(hasWeaponMismatch(entry, torid), false);
  assert.equal(hasWeaponMismatch(entry, laetum), true);
});

test('Negative stat impact analysis highlights ideal −CC on Laetum and mod diffs compute cleanly', () => {
  const laetum = getWeaponById('laetum')!;
  const negEntry: ComparisonEntry = {
    id: 'laetum-neg',
    label: 'Attrition God Roll',
    sourceType: 'preset',
    riven: PRESET_RIVENS['laetum'],
    ocrStatus: 'verified',
    createdAt: 1,
    updatedAt: 1,
  };
  const note = evaluateNegativeStatImpact(negEntry, laetum);
  assert.ok(note.toLowerCase().includes('ideal'));

  const modA = getModById('vital-sense')!;
  const modB = getModById('hellfire')!;
  const modC = getModById('infected-clip')!;
  const diff = computeModDiff(
    [
      { slotIndex: 0, mod: modA, effectiveDrain: 9 },
      { slotIndex: 1, mod: modB, effectiveDrain: 9 },
    ],
    [
      { slotIndex: 0, mod: modA, effectiveDrain: 9 },
      { slotIndex: 1, mod: modC, effectiveDrain: 9 },
    ]
  );
  assert.equal(diff.sharedCount, 1);
  assert.deepEqual(diff.added, [modC.name]);
  assert.deepEqual(diff.removed, [modB.name]);
});

test('All legacy mods retain verified artwork and all Update 45 mods have clean non-duplicate schemas', () => {
  assert.ok(MODS_DATABASE.length >= 125, `Expected >= 125 audited mods, got ${MODS_DATABASE.length}`);

  const ids = new Set<string>();
  const names = new Set<string>();
  let verifiedLegacyCount = 0;

  for (const mod of MODS_DATABASE) {
    assert.ok(!ids.has(mod.id), `Duplicate mod id: ${mod.id}`);
    ids.add(mod.id);
    const normName = mod.name.trim().toLowerCase();
    assert.ok(!names.has(normName), `Duplicate mod name: ${mod.name}`);
    names.add(normName);

    if (mod.imageVerified) {
      verifiedLegacyCount++;
      assert.ok(mod.uniqueName?.startsWith('/Lotus/'), `Mod ${mod.id} missing Lotus uniqueName`);
      assert.ok(mod.imageUrl?.startsWith('https://cdn.warframestat.us/img/'), `Mod ${mod.id} bad imageUrl`);
      assert.ok(mod.wikiCardUrl?.startsWith('https://wiki.warframe.com/images/'), `Mod ${mod.id} bad wikiCardUrl`);
      assert.ok(mod.wikiUrl?.startsWith('https://wiki.warframe.com/w/'), `Mod ${mod.id} bad wikiUrl`);
    }

    if (Array.isArray(mod.levelStats)) {
      assert.equal(
        mod.levelStats.length,
        mod.maxRank + 1,
        `Mod ${mod.id} levelStats length ${mod.levelStats.length} !== maxRank+1 (${mod.maxRank + 1})`
      );
      for (const rankLines of mod.levelStats) {
        for (const line of rankLines) {
          assert.ok(!line.includes('\\n'), `Mod ${mod.id} levelStats contains literal \\n: ${line}`);
          assert.ok(!line.includes('%%'), `Mod ${mod.id} levelStats contains double %%: ${line}`);
        }
      }
    }
  }
  assert.equal(verifiedLegacyCount, 95, 'All 95 pre-Tau mods must remain imageVerified');
});

test('Verified Warframe mod polarity and baseDrain corrections match canonical records', () => {
  assert.equal(getModById('critical-delay')?.polarity, 'Naramon');
  assert.equal(getModById('rime-rounds')?.polarity, 'Madurai');
  assert.equal(getModById('creeping-bullseye')?.polarity, 'Naramon');
  assert.equal(getModById('galvanized-steel')?.baseDrain, 2);
  assert.equal(getModById('volatile-quick-return')?.baseDrain, 2);
  assert.equal(getModById('parallax-scope')?.polarity, 'Naramon');
  assert.equal(getModById('primed-bane-corrupted')?.canonicalName, 'Primed Bane Of Orokin');
  assert.equal(getModById('rifle-elementalist')?.stats.statusDamage, 0.9);
});

test('Update 45 required pistol mods and Hotfix 45.0.2 Caustic aliases resolve without duplicates', async () => {
  const { resolveModAlias, matchesModQuery, migrateSavedBuildMods } = await import('../data/modAliases');

  const requiredPistol = [
    ['kinbound-hornet-strike', 'Kinbound Hornet Strike', 'Umbra', 16],
    ['kinbound-gunslinger', 'Kinbound Gunslinger', 'Umbra', 16],
    ['sensate-shot', 'Sensate Shot', 'Naramon', 11],
    ['crack-shot', 'Crack Shot', 'Naramon', 11],
    ['final-mercy', 'Final Mercy', 'Madurai', 11],
    ['caustic-fortuity', 'Caustic Fortuity', 'Madurai', 7],
  ] as const;

  for (const [id, name, polarity, maxDrain] of requiredPistol) {
    const mod = getModById(id);
    assert.ok(mod, `Missing Update 45 pistol mod: ${id}`);
    assert.equal(mod.name, name);
    assert.equal(mod.polarity, polarity);
    assert.equal(getModDrainAtRank(mod, mod.maxRank), maxDrain);
    assert.ok(mod.compatibility.includes('Pistol'));
  }

  const causticRenames: Array<[string, string]> = [
    ['Caustic Trigger', 'caustic-induction'],
    ['Caustic Ravage', 'caustic-ruinate'],
    ['Caustic Scope', 'caustic-fortuity'],
    ['Caustic Reach', 'caustic-span'],
    ['Caustic Furor', 'caustic-bloodlust'],
    ['Caustic Edge', 'caustic-severity'],
    ['Caustic Ammo Chain', 'caustic-barillet'],
  ];

  for (const [oldName, canonicalId] of causticRenames) {
    assert.equal(resolveModAlias(oldName, MODS_DATABASE), canonicalId, `Alias failed: ${oldName}`);
    const canonical = getModById(canonicalId)!;
    assert.ok(matchesModQuery(canonical, oldName), `Search failed for legacy name ${oldName}`);
    assert.equal(getModById(oldName)?.id, canonicalId);
  }

  const migrated = migrateSavedBuildMods(
    {
      id: 'b-test',
      title: 'Legacy',
      isUserCreated: true,
      weaponId: 'laetum',
      weaponName: 'Laetum',
      objective: 'steel_path',
      enemyId: enemy.id,
      enemyLevel: 150,
      steelPath: true,
      modIds: ['Caustic Scope', 'caustic-fortuity'],
      modRanks: { 'Caustic Scope': 3 },
      riven: null,
      totalDps: 0,
      burstDps: 0,
      singleShot: 0,
      critChance: 0,
      critMultiplier: 0,
      statusChance: 0,
      formaRequired: 0,
      createdAt: 0,
      updatedAt: 0,
    },
    MODS_DATABASE
  );
  assert.deepEqual(migrated.modIds, ['caustic-fortuity']);
  assert.equal(migrated.modRanks?.['caustic-fortuity'], 3);
});

test('Damage engine handles standalone Corrosive, Tau, Weakpoint, Sentient multiplier, and Secondary Umbra Forma', async () => {
  const { getCompatibleMods } = await import('../data/mods');
  const { ENEMIES_DATABASE } = await import('../data/enemies');
  const laetum = getWeaponById('laetum')!;
  const sentient = ENEMIES_DATABASE.find((e) => e.faction === 'Sentient') ?? enemy;
  const caustic = getModById('caustic-fortuity')!;
  const sensate = getModById('sensate-shot')!;
  const crackShot = getModById('crack-shot')!;
  const kinHS = getModById('kinbound-hornet-strike')!;
  const kinGS = getModById('kinbound-gunslinger')!;
  const hornet = getModById('hornet-strike')!;

  const noCondSim = { ...sim, includeConditionals: false, arcaneMode: 'none' as const, headshotRate: 1.0 };

  // Caustic Corrosive must remain Corrosive even when paired with Cold from Crack Shot
  const combo = calculateWeaponDamage(
    laetum,
    [
      { slotIndex: 0, mod: caustic, rank: caustic.maxRank, effectiveDrain: 7 },
      { slotIndex: 1, mod: sensate, rank: sensate.maxRank, effectiveDrain: 11 },
      { slotIndex: 2, mod: crackShot, rank: crackShot.maxRank, effectiveDrain: 11 },
    ],
    sentient,
    noCondSim
  );
  const elements = new Set(combo.elementalDistribution.map((e) => e.element));
  assert.ok(elements.has('Corrosive'), 'Expected standalone Corrosive element');
  assert.ok(elements.has('Tau'), 'Expected Tau element');
  assert.ok(elements.has('Cold'), 'Expected Cold element without combining into Caustic Corrosive');

  // Kinbound Hornet Strike should outperform Hornet Strike vs Sentient (x1.33 multiplier)
  const hsRes = calculateWeaponDamage(laetum, [{ slotIndex: 0, mod: hornet, rank: 10, effectiveDrain: 14 }], sentient, noCondSim);
  const kinRes = calculateWeaponDamage(laetum, [{ slotIndex: 0, mod: kinHS, rank: 10, effectiveDrain: 16 }], sentient, noCondSim);
  assert.ok(kinRes.factionMultiplier > 1.32 && kinRes.factionMultiplier < 1.34);
  assert.ok(kinRes.totalEffectiveDps > hsRes.totalEffectiveDps * 1.3);

  // Secondary Umbra Forma tracking when high-drain Umbral mods exceed 60 capacity
  const highDrainSlots = [
    { slotIndex: 0, mod: kinHS, rank: 10, effectiveDrain: 16 },
    { slotIndex: 1, mod: kinGS, rank: 10, effectiveDrain: 16 },
    { slotIndex: 2, mod: getModById('galvanized-diffusion')!, rank: 10, effectiveDrain: 14 },
    { slotIndex: 3, mod: getModById('primed-target-cracker')!, rank: 10, effectiveDrain: 14 },
    { slotIndex: 4, mod: getModById('primed-heated-charge')!, rank: 10, effectiveDrain: 16 },
  ];
  const formaRes = assignPolaritiesAndForma(highDrainSlots, []);
  assert.ok(formaRes.umbraFormaRequired >= 1, `Expected Umbra Forma >= 1, got ${formaRes.umbraFormaRequired}`);

  // Non-weapon Update 45 mods must never leak into weapon optimizers
  for (const weaponClass of ['Pistol', 'Rifle', 'Shotgun', 'Melee', 'Archgun'] as const) {
    const compat = getCompatibleMods(weaponClass, true);
    for (const m of compat) {
      assert.ok(
        !['Warframe', 'Aura', 'Parazon', 'Archmelee', 'Companion'].includes(m.category),
        `Non-weapon mod ${m.name} (${m.category}) leaked into ${weaponClass}`
      );
    }
  }
});

test('Mod rank changes accurately update drain, stat scale, and weapon DPS', () => {
  const serration = getModById('serration')!;
  assert.equal(getModDrainAtRank(serration, 0), 4);
  assert.equal(getModDrainAtRank(serration, 5), 9);
  assert.equal(getModDrainAtRank(serration, 10), 14);
  assert.equal(Number(getModStatScale(serration, 0).toFixed(4)), Number((1 / 11).toFixed(4)));
  assert.equal(Number(getModStatScale(serration, 5).toFixed(4)), Number((6 / 11).toFixed(4)));
  assert.equal(getModStatScale(serration, 10), 1);

  const braton = getWeaponById('tiberon-prime')!;
  const noArcaneSim = { ...sim, arcaneMode: 'none' as const, includeConditionals: false };
  const r0 = calculateWeaponDamage(braton, [{ slotIndex: 0, mod: serration, rank: 0, effectiveDrain: 4 }], enemy, noArcaneSim);
  const r5 = calculateWeaponDamage(braton, [{ slotIndex: 0, mod: serration, rank: 5, effectiveDrain: 9 }], enemy, noArcaneSim);
  const r10 = calculateWeaponDamage(braton, [{ slotIndex: 0, mod: serration, rank: 10, effectiveDrain: 14 }], enemy, noArcaneSim);
  assert.ok(r0.totalEffectiveDps < r5.totalEffectiveDps);
  assert.ok(r5.totalEffectiveDps < r10.totalEffectiveDps);
});

test('assignPolaritiesAndForma clears stale assignedPolarity when a slot loses its polarity match', () => {
  const serration = getModById('serration')!;
  const split = getModById('split-chamber')!;
  const result = assignPolaritiesAndForma(
    [
      { slotIndex: 0, mod: serration, rank: 0, assignedPolarity: 'Madurai', effectiveDrain: 2 },
      { slotIndex: 1, mod: split, rank: 5, effectiveDrain: 15 },
    ],
    ['Madurai']
  );
  // Split Chamber (drain 15) takes the single Madurai polarity; Serration (drain 4) must clear stale assignedPolarity
  assert.equal(result.updatedSlots[1].assignedPolarity, 'Madurai');
  assert.equal(result.updatedSlots[1].effectiveDrain, 8);
  assert.equal(result.updatedSlots[0].assignedPolarity, undefined);
  assert.equal(result.updatedSlots[0].effectiveDrain, 4);
});

test('Complete weapon database covers all Riven-compatible categories and excludes Exalted/Arch-Melee', () => {
  assert.ok(WEAPONS_DATABASE.length >= 580, `Expected >= 580 weapons, got ${WEAPONS_DATABASE.length}`);
  const categories = new Set(WEAPONS_DATABASE.map((w) => w.category));
  assert.ok(categories.has('Primary'));
  assert.ok(categories.has('Secondary'));
  assert.ok(categories.has('Melee'));
  assert.ok(categories.has('Archgun'));
  assert.equal(categories.has('Exalted'), false);

  const forbidden = new Set(['Veritux', 'Centaur', 'Knux', 'Kaszas', 'Rathbone', 'Exalted Blade', 'Peacemaker', 'Regulators']);
  for (const w of WEAPONS_DATABASE) {
    assert.ok(!forbidden.has(w.name), `Non-Riven weapon leaked into database: ${w.name}`);
    assert.ok(w.imageUrl?.startsWith('https://cdn.warframestat.us/img/'), `Weapon ${w.name} missing verified imageUrl`);
    assert.ok(w.disposition >= 0.5 && w.disposition <= 1.55, `Weapon ${w.name} invalid disposition ${w.disposition}`);
  }

  const toridInc = getWeaponById('torid-incarnon');
  assert.ok(toridInc?.incarnonEvolutions && toridInc.incarnonEvolutions.length >= 3);
  assert.ok(toridInc.imageUrl?.startsWith('https://cdn.warframestat.us/img/'));
});

test('Repeated optimizer runs with identical inputs produce deterministic identical results', () => {
  const torid = getWeaponById('torid-incarnon')!;
  const run1 = optimizeBuilds(torid, null, enemy, sim, 'steel_path', false);
  const run2 = optimizeBuilds(torid, null, enemy, sim, 'steel_path', false);
  assert.equal(run1.length, run2.length);
  assert.equal(run1[0].breakdown.totalEffectiveDps, run2[0].breakdown.totalEffectiveDps);
  assert.deepEqual(
    run1[0].slots.map((s) => s.mod?.id ?? null),
    run2[0].slots.map((s) => s.mod?.id ?? null)
  );
});

test('Optimization objectives meaningfully change build evaluation between max_crit and status_output', () => {
  const torid = getWeaponById('torid-incarnon')!;
  const critBuilds = optimizeBuilds(torid, null, enemy, sim, 'max_crit', false);
  const statusBuilds = optimizeBuilds(torid, null, enemy, sim, 'status_output', false);
  assert.ok(critBuilds.length > 0 && statusBuilds.length > 0);
  // Max crit top build should have crit chance >= status build or higher crit multiplier
  assert.ok(
    critBuilds[0].breakdown.critChance >= statusBuilds[0].breakdown.critChance ||
      critBuilds[0].breakdown.critMultiplier >= statusBuilds[0].breakdown.critMultiplier
  );
});

test('calculateWeaponDamage remains finite and stable with empty slots and extreme simulation settings', () => {
  const torid = getWeaponById('torid-incarnon')!;
  const extremeSim = {
    ...sim,
    enemyLevel: 9999,
    viralStacks: 0,
    armorStripPercent: 100,
    headshotRate: 0,
    includeConditionals: false,
    arcaneMode: 'none' as const,
  };
  const emptyRes = calculateWeaponDamage(torid, [], enemy, extremeSim);
  assert.ok(Number.isFinite(emptyRes.totalEffectiveDps) && emptyRes.totalEffectiveDps > 0);
  assert.ok(Number.isFinite(emptyRes.enemyArmorDR) && emptyRes.enemyArmorDR === 0);
  assert.ok(Number.isFinite(emptyRes.estimatedTtkSeconds) && emptyRes.estimatedTtkSeconds > 0);
});

test('Manual/OCR as-displayed Riven stats are not double-scaled when rank < 8', () => {
  const dualTorxica = getWeaponById('dual-coda-torxica')!;
  const noCondSim = { ...sim, includeConditionals: false, arcaneMode: 'none' as const };
  const rank4 = {
    id: 'dt-r4',
    weaponId: dualTorxica.id,
    weaponName: dualTorxica.name,
    rivenName: 'Dual Coda Torxica Acritak',
    polarity: 'Madurai' as const,
    rank: 4,
    maxRank: 8,
    drain: 14,
    masteryRank: 14,
    rerolls: 0,
    positives: [
      { stat: 'reloadSpeed' as const, value: 69.5 },
      { stat: 'critDamage' as const, value: 128.6 },
    ],
    negative: { stat: 'statusDuration' as const, value: -58.2 },
    confirmed: true,
    source: 'manual' as const,
    statsAreBaseRank: false,
  };
  const rank8SameStats = { ...rank4, id: 'dt-r8', rank: 8, drain: 18 };
  const d4 = calculateWeaponDamage(dualTorxica, [{ slotIndex: 0, isRiven: true, riven: rank4, effectiveDrain: 14 }], enemy, noCondSim);
  const d8 = calculateWeaponDamage(dualTorxica, [{ slotIndex: 0, isRiven: true, riven: rank8SameStats, effectiveDrain: 18 }], enemy, noCondSim);
  assert.equal(d4.critMultiplier, d8.critMultiplier);
  assert.equal(d4.reload, d8.reload);
  assert.equal(d4.statusDuration, d8.statusDuration);
  assert.ok(d4.statusDuration < 1, 'Negative status duration must actually reduce final statusDuration');
});

test('Dual Coda Torxica Acritak locks into Slot 1 and recalculates when a stat changes', () => {
  const dualTorxica = getWeaponById('dual-coda-torxica')!;
  const baseRiven = {
    id: 'dt-acritak',
    weaponId: dualTorxica.id,
    weaponName: dualTorxica.name,
    rivenName: 'Dual Coda Torxica Acritak',
    polarity: 'Madurai' as const,
    rank: 8,
    maxRank: 8,
    drain: 18,
    masteryRank: 14,
    rerolls: 5,
    positives: [
      { stat: 'reloadSpeed' as const, value: 69.5 },
      { stat: 'critDamage' as const, value: 128.6 },
    ],
    negative: { stat: 'statusDuration' as const, value: -58.2 },
    confirmed: true,
    source: 'ocr' as const,
    statsAreBaseRank: false,
  };
  const strongerRiven = {
    ...baseRiven,
    positives: [
      { stat: 'reloadSpeed' as const, value: 69.5 },
      { stat: 'critDamage' as const, value: 185.0 },
    ],
  };

  const withBase = optimizeBuilds(dualTorxica, baseRiven, enemy, sim, 'steel_path', false)[0];
  const withStronger = optimizeBuilds(dualTorxica, strongerRiven, enemy, sim, 'steel_path', false)[0];
  const withoutRiven = optimizeBuilds(dualTorxica, null, enemy, sim, 'steel_path', false)[0];

  assert.equal(withBase.slots[0].isRiven, true);
  assert.equal(withBase.slots[0].riven?.id, 'dt-acritak');
  assert.equal(withBase.slots[0].riven?.positives[1].value, 128.6);
  assert.ok(withStronger.breakdown.critMultiplier > withBase.breakdown.critMultiplier);
  assert.ok(withStronger.breakdown.totalEffectiveDps > withBase.breakdown.totalEffectiveDps);
  assert.equal(withoutRiven.slots.some((s) => s.isRiven), false);
});

test('rankWeaponCandidates distinguishes variants, handles OCR confusions, and rejects garbage', async () => {
  const { rankWeaponCandidates } = await import('./comparisonEngine');
  const exactDual = rankWeaponCandidates('Dual Coda Torxica Acritak', WEAPONS_DATABASE);
  assert.ok(exactDual.length > 0);
  assert.equal(exactDual[0].weapon.id, 'dual-coda-torxica');

  const noisyDual = rankWeaponCandidates('Dua1 C0da T0rxica Acritak', WEAPONS_DATABASE);
  assert.ok(noisyDual.length > 0);
  assert.equal(noisyDual[0].weapon.id, 'dual-coda-torxica');

  const toridBase = rankWeaponCandidates('Torid Crita-visitis', WEAPONS_DATABASE);
  assert.ok(toridBase.length > 0);
  assert.equal(toridBase[0].weapon.id, 'torid');

  const toridInc = rankWeaponCandidates('Torid (Incarnon)', WEAPONS_DATABASE);
  assert.ok(toridInc.length > 0);
  assert.equal(toridInc[0].weapon.id, 'torid-incarnon');

  const garbage = rankWeaponCandidates('Unknown Blorb XYZ', WEAPONS_DATABASE);
  assert.equal(garbage.length, 0);
});

test('Independent hand-calculated DoT equilibrium & Toxin shield-bypass formulas match Warframe mechanics', () => {
  const validation = runCalculationValidationSuite();
  assert.equal(validation.length, 14, 'Expected 14 built-in validation checks');
  for (const check of validation) {
    assert.equal(check.passed, true, `Validation check failed: ${check.name} (expected ${check.expected}, got ${check.actual})`);
  }

  // Hand check: base=100 Slash, multishot=2.0, SC=1.0, FR=1.0, SD=1.0
  // Per-pellet bleed tick = 0.35 * 100 = 35; procs/shot = 2.0; equilibrium = 6 ticks => 2.0 * 35 * 6 = 420 DPS
  const synthSlashWeapon = {
    ...WEAPONS_DATABASE[0],
    id: 'test-slash',
    name: 'Test Slash',
    damage: { Slash: 100 },
    totalBaseDamage: 100,
    multishot: 2.0,
    critChance: 0,
    critMultiplier: 2.0,
    statusChance: 1.0,
    fireRate: 1.0,
    magazine: 100,
    reload: 0,
    incarnonEvolutions: [],
    mechanics: [],
  };
  const unarmoredTarget = {
    ...enemy,
    baseArmor: 0,
    baseShields: 0,
    resistances: {},
  };
  const cleanSim: SimulationConfig = {
    ...sim,
    steelPath: false,
    includeConditionals: false,
    arcaneMode: 'none',
    viralStacks: 0,
    armorStripPercent: 0,
    headshotRate: 0,
    heatStacks: 0,
  };
  const res = calculateWeaponDamage(synthSlashWeapon, [], unarmoredTarget, cleanSim);
  assert.ok(Math.abs(res.statusDotDpsEffective - 420) < 0.01, `Expected 420 Slash DoT DPS, got ${res.statusDotDpsEffective}`);
});




