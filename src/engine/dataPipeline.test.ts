import test from 'node:test';
import assert from 'node:assert/strict';
import { getEnemyById } from '../data/enemies';
import { getModById, MODS_DATABASE } from '../data/mods';
import { FULL_MODS_CATALOG, DATA_MANIFEST } from '../data/modsCatalog';
import { getWeaponById } from '../data/weapons';
import { calculateWeaponDamage } from './damageEngine';
import type { EquippedSlot, Mod, SimulationConfig } from '../types/warframe';

const BASE_SIM: SimulationConfig = {
  enemyId: 'corrupted-heavy-gunner',
  enemyLevel: 120,
  steelPath: false,
  includeConditionals: true,
  arcaneMode: 'none',
  comboMultiplier: 1,
  viralStacks: 4,
  armorStripPercent: 0,
  headshotRate: 0,
  weakpointRate: 0,
  hitLocation: 'body',
  heatStripEnabled: true,
  heatStripMode: 'timed',
  heatProcTimeSeconds: 2.0,
  combatDurationSeconds: 10,
  activeIncarnonEvolutions: {},
  heatStacks: 3,
};

function makeSlot(mod: Mod, slotIndex: number, rank = mod.maxRank): EquippedSlot {
  return {
    slotIndex,
    mod,
    rank,
    effectiveDrain: Math.max(0, mod.baseDrain + rank),
  };
}

test('catalog-only mods never alter curated optimizer MODS_DATABASE or manifest invariants', () => {
  const curatedNames = new Set(MODS_DATABASE.map((m) => m.name.toLowerCase().trim()));
  const catalogOnlyEntries = FULL_MODS_CATALOG.filter((m) => !m.isCuratedOptimizerMod);

  assert.ok(catalogOnlyEntries.length > 1000, 'Expected searchable catalog-only entries alongside curated mods');
  for (const entry of catalogOnlyEntries) {
    assert.equal(curatedNames.has(entry.name.toLowerCase().trim()), false);
    assert.equal(entry.curatedMod, undefined);
  }
  assert.ok(DATA_MANIFEST.contentHash && DATA_MANIFEST.contentHash.length === 64, 'Manifest must carry a 64-char SHA-256 hash');
});

test('fixed damage calculation fixtures remain deterministic and finite across mechanics', () => {
  const weapon = getWeaponById('tiberon-prime')!;
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  assert.ok(weapon && enemy);

  const slots: EquippedSlot[] = [
    makeSlot(getModById('serration')!, 0),
    makeSlot(getModById('split-chamber')!, 1),
    makeSlot(getModById('point-strike')!, 2),
    makeSlot(getModById('vital-sense')!, 3),
    makeSlot(getModById('hellfire')!, 4),
    makeSlot(getModById('galvanized-aptitude')!, 5),
  ];

  const body = calculateWeaponDamage(weapon, slots, enemy, BASE_SIM, 'balanced_dps');
  const headshot = calculateWeaponDamage(
    weapon,
    slots,
    enemy,
    { ...BASE_SIM, hitLocation: 'headshot', headshotRate: 1 },
    'headshot_damage'
  );
  const noHeatStrip = calculateWeaponDamage(
    weapon,
    slots,
    enemy,
    { ...BASE_SIM, heatStripEnabled: false, heatStripMode: 'off' },
    'balanced_dps'
  );

  assert.ok(Number.isFinite(body.sustainedDpsEffective) && body.sustainedDpsEffective > 0);
  assert.ok(Number.isFinite(body.statusDotDpsEffective) && body.statusDotDpsEffective >= 0);
  assert.ok(headshot.sustainedDpsEffective > body.sustainedDpsEffective, 'Headshot scenario should out-scale body shots');
  assert.ok(body.sustainedDpsEffective > noHeatStrip.sustainedDpsEffective, 'Timed Heat armor strip should raise effective DPS against armored Heavy Gunner');
  assert.ok(body.armorBeforeStrip > 0 && body.heatStripPercent > 0 && body.totalStripPercent > 0);

  // Exact repeatability guard (no randomness or catalog side effects)
  const repeat = calculateWeaponDamage(weapon, slots, enemy, BASE_SIM, 'balanced_dps');
  assert.equal(repeat.sustainedDpsEffective, body.sustainedDpsEffective);
  assert.equal(repeat.statusDotDpsEffective, body.statusDotDpsEffective);
  assert.equal(repeat.totalStripPercent, body.totalStripPercent);
});

test('adding a Riven strictly changes calculation inputs while keeping outputs finite', () => {
  const weapon = getWeaponById('tiberon-prime')!;
  const enemy = getEnemyById('corrupted-heavy-gunner')!;
  const baseSlots: EquippedSlot[] = [
    makeSlot(getModById('serration')!, 0),
    makeSlot(getModById('point-strike')!, 1),
    makeSlot(getModById('vital-sense')!, 2),
  ];

  const noRiven = calculateWeaponDamage(weapon, baseSlots, enemy, BASE_SIM, 'balanced_dps');
  const rivenMod: Mod = {
    id: 'riven-regression-fixture',
    name: 'Tiberon Crita-sata',
    category: 'Standard',
    compatibility: ['Rifle'],
    polarity: 'Madurai',
    baseDrain: 10,
    maxRank: 8,
    rarity: 'Riven',
    stats: {
      critChance: 1.8,
      multishot: 1.1,
    },
    description: 'Regression fixture Riven',
    stackingNote: 'Regression fixture Riven',
    dataSource: 'Curated Baseline',
  };
  const withRiven = calculateWeaponDamage(weapon, [...baseSlots, makeSlot(rivenMod, 3)], enemy, BASE_SIM, 'balanced_dps');

  assert.ok(Number.isFinite(withRiven.sustainedDpsEffective));
  assert.ok(withRiven.sustainedDpsEffective > noRiven.sustainedDpsEffective * 2);
});
