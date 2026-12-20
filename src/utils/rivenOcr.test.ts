import assert from 'node:assert/strict';
import test from 'node:test';
import { WEAPONS_DATABASE } from '../data/weapons';
import { parseRivenOcrText } from './rivenOcrParser';
import { parseAndValidateLibraryBackup } from './storage';

const torid = WEAPONS_DATABASE.find((w) => w.id === 'torid-incarnon') ?? WEAPONS_DATABASE[0];
const laetum = WEAPONS_DATABASE.find((w) => w.id === 'laetum') ?? WEAPONS_DATABASE[0];

test('parseRivenOcrText parses standard Torid Riven stats and negative', () => {
  const sample = `
    Torid Crita-visitis
    +165.4% Critical Chance
    +132.8% Critical Damage
    +98.2% Multishot
    -42.6% Zoom
    MR 14  Rank 8/8  Drain 18
    @ 27
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, torid, 0.88);
  assert.equal(res.weaponName.toLowerCase().includes('torid'), true);
  assert.equal(res.positives.length, 3);
  assert.equal(res.positives[0].stat, 'critChance');
  assert.equal(res.positives[0].value, 165.4);
  assert.equal(res.positives[1].stat, 'critDamage');
  assert.equal(res.positives[2].stat, 'multishot');
  assert.equal(res.negative?.stat, 'zoom');
  assert.equal(res.negative?.value, -42.6);
  assert.equal(res.masteryRank, 14);
  assert.equal(res.drain, 18);
  assert.equal(res.rerolls, 27);
  assert.equal(res.confidence > 0.7, true);
});

test('parseRivenOcrText converts faction multipliers to signed percentages', () => {
  const sample = `
    Laetum Sati-acriton
    +122.0% Multishot
    +94.5% Critical Damage
    x1.45 Damage to Grineer
    x0.82 Damage to Corpus
    MR 12
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, laetum, 0.82);
  assert.equal(res.positives.some((p) => p.stat === 'factionGrineer' && p.value === 45), true);
  assert.equal(res.negative?.stat, 'factionCorpus');
  assert.equal(res.negative?.value, -18);
});

test('parseRivenOcrText preserves negative recoil as positive stat bonus', () => {
  const sample = `
    Torid Vexi-armacan
    +88.1% Electricity
    +84.3% Magazine Capacity
    -79.5% Weapon Recoil
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, torid, 0.75);
  const recoil = res.positives.find((p) => p.stat === 'recoil');
  assert.ok(recoil, 'Negative weapon recoil should be grouped as a beneficial positive line');
  assert.equal(recoil.value, -79.5);
  assert.equal(res.negative, null);
});

test('parseRivenOcrText emits clear warnings on noisy/empty OCR text', () => {
  const res = parseRivenOcrText('blurred illegible card text 123', WEAPONS_DATABASE, torid, 0.15);
  assert.equal(res.positives.length, 0);
  assert.equal(res.negative, null);
  assert.equal(res.warnings.length > 0, true);
  assert.equal(res.confidence < 0.5, true);
});

test('parseRivenOcrText handles OCR digit confusion like O->0 and l->1', () => {
  const sample = `
    Torid Crita-satis
    +l6O.5% Critical Chance
    +9O.2% Multishot
    -3l.4% Ammo Maximum
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, torid, 0.7);
  assert.equal(res.positives.length, 2);
  assert.equal(res.positives[0].value, 160.5);
  assert.equal(res.positives[1].value, 90.2);
  assert.equal(res.negative?.value, -31.4);
});

test('parseAndValidateLibraryBackup accepts valid backup JSON and rejects invalid files', () => {
  const validJson = JSON.stringify({
    app: 'Warframe Riven Lab',
    schemaVersion: 1,
    savedBuilds: [
      { id: 'b1', weaponId: 'torid-incarnon', modIds: ['caustic-scope'], title: 'Test Build' },
    ],
    favoriteWeapons: ['torid-incarnon', 123],
    favoriteRivens: [],
    comparisonEntries: [],
  });
  const okRes = parseAndValidateLibraryBackup(validJson);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.savedBuilds?.length, 1);
  // Hotfix 45.0.2 alias migration applies automatically on import
  assert.equal(okRes.savedBuilds?.[0].modIds[0], 'caustic-fortuity');
  assert.deepEqual(okRes.favoriteWeapons, ['torid-incarnon']);

  const badJson = parseAndValidateLibraryBackup('{not json');
  assert.equal(badJson.ok, false);

  const wrongShape = parseAndValidateLibraryBackup('{"hello":"world"}');
  assert.equal(wrongShape.ok, false);
});

test('parseRivenOcrText parses Dual Coda Torxica Acritak accurately', () => {
  const dualTorxica = WEAPONS_DATABASE.find((w) => w.id === 'dual-coda-torxica')!;
  assert.ok(dualTorxica, 'Dual Coda Torxica must exist in WEAPONS_DATABASE');
  const sample = `
    Dual Coda Torxica Acritak
    +69.5% Reload Speed
    +128.6% Critical Damage
    -58.2% Status Duration
    Rank 8
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, torid, 0.9);
  assert.equal(res.weaponMatched, true);
  assert.equal(res.weaponName, 'Dual Coda Torxica');
  assert.equal(res.rivenName, 'Dual Coda Torxica Acritak');
  assert.equal(res.positives.length, 2);
  assert.equal(res.positives[0].stat, 'reloadSpeed');
  assert.equal(res.positives[0].value, 69.5);
  assert.equal(res.positives[1].stat, 'critDamage');
  assert.equal(res.positives[1].value, 128.6);
  assert.equal(res.negative?.stat, 'statusDuration');
  assert.equal(res.negative?.value, -58.2);
  assert.equal(res.rank, 8);
  assert.equal(res.rankDetected, true);
});

test('parseRivenOcrText distinguishes Slash from Attack Speed and faction damage from base Damage', () => {
  const sample = `
    Torid Crita-satis
    +112.4% Slash
    +42.0% Damage to Grineer
    +88.5% Critical Chance
    -35.0% Zoom
    Rank 8
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, torid, 0.85);
  assert.equal(res.positives.length, 3);
  assert.ok(res.positives.some((p) => p.stat === 'slash' && p.value === 112.4));
  assert.ok(res.positives.some((p) => p.stat === 'factionGrineer' && p.value === 42.0));
  assert.ok(res.positives.some((p) => p.stat === 'critChance' && p.value === 88.5));
  assert.equal(res.positives.some((p) => p.stat === 'attackSpeed'), false);
  assert.equal(res.positives.some((p) => p.stat === 'damage'), false);
});

test('parseRivenOcrText flags unreadable rank, unmatched weapon, and suspicious values without inventing stats', () => {
  const sample = `
    Unknown Blorb XYZ
    +410.5% Multishot
    +12.2% Reload Speed
  `;
  const res = parseRivenOcrText(sample, WEAPONS_DATABASE, torid, 0.6);
  assert.equal(res.weaponMatched, false);
  assert.equal(res.weaponName, '');
  assert.ok(res.fieldWarnings.weapon, 'Unmatched weapon must produce a field warning');
  assert.equal(res.rankDetected, false);
  assert.ok(res.fieldWarnings.rank, 'Missing rank must produce a field warning');
  assert.equal(res.positives.length, 2);
  // Preserves exact parsed numeric values while marking suspicious ones uncertain
  assert.equal(res.positives[0].value, 410.5);
  assert.equal(res.positives[0].uncertain, true);
  assert.equal(res.negative, null);
});

test('scoreParsedRivenResult and mergeParsedRegionResults prefer cleaner multi-pass reads', async () => {
  const { scoreParsedRivenResult, mergeParsedRegionResults } = await import('./rivenOcrParser');
  const clean = parseRivenOcrText(
    'Dual Coda Torxica Acritak\n+69.5% Reload Speed\n+128.6% Critical Damage\n-58.2% Status Duration\nRank 8',
    WEAPONS_DATABASE,
    torid,
    0.85
  );
  const partialBody = parseRivenOcrText(
    '+69.5% Reload Speed\n+128.6% Critical Damage\n-58.2% Status Duration',
    WEAPONS_DATABASE,
    torid,
    0.72
  );
  const headerOnly = parseRivenOcrText('Dual Coda Torxica Acritak', WEAPONS_DATABASE, torid, 0.8);
  const footerOnly = parseRivenOcrText('Rank 8 Drain 18 MR 14', WEAPONS_DATABASE, torid, 0.8);

  assert.ok(scoreParsedRivenResult(clean) > scoreParsedRivenResult(partialBody));
  const merged = mergeParsedRegionResults(partialBody, { header: headerOnly, footer: footerOnly });
  assert.equal(merged.weaponMatched, true);
  assert.equal(merged.weaponName, 'Dual Coda Torxica');
  assert.equal(merged.rankDetected, true);
  assert.equal(merged.rank, 8);
  assert.equal(merged.drain, 18);
  assert.equal(merged.masteryRank, 14);
});


