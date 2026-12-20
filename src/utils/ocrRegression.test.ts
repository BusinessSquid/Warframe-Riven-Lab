import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPONS_DATABASE } from '../data/weapons';
import { evaluateOcrRegressionSuite, type OcrRegressionFixture } from './ocrRegression';

/**
 * NOTE: All fixtures in this suite are SYNTHETIC text inputs designed to regression-test
 * the parser against diverse weapon titles, OCR confusions, stat formats, and edge cases.
 * Real in-game Warframe PNG screenshots were not available in this workspace; synthetic
 * results measure parser accuracy only and do NOT prove real-screenshot OCR accuracy.
 */
const SYNTHETIC_FIXTURES: OcrRegressionFixture[] = [
  {
    id: 'syn-dual-coda-torxica',
    description: 'Multiword Coda weapon with 2 positives, negative, and Rank 8',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic fixture modeled after reported Dual Coda Torxica Acritak',
    rawText: `
      Dual Coda Torxica Acritak
      +69.5% Reload Speed
      +128.6% Critical Damage
      -58.2% Status Duration
      Rank 8
    `,
    expected: {
      weaponName: 'Dual Coda Torxica',
      rivenName: 'Dual Coda Torxica Acritak',
      rank: 8,
      positives: [
        { stat: 'reloadSpeed', value: 69.5 },
        { stat: 'critDamage', value: 128.6 },
      ],
      negative: { stat: 'statusDuration', value: -58.2 },
    },
  },
  {
    id: 'syn-torid-base',
    description: 'Base weapon title with 3 positives + negative',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic text fixture',
    rawText: `
      Torid Crita-visitis
      +165.4% Critical Chance
      +132.8% Critical Damage
      +98.2% Multishot
      -42.6% Zoom
      MR 14  Rank 8/8  Drain 18
    `,
    expected: {
      weaponName: 'Torid',
      rivenName: 'Torid Crita-visitis',
      rank: 8,
      positives: [
        { stat: 'critChance', value: 165.4 },
        { stat: 'critDamage', value: 132.8 },
        { stat: 'multishot', value: 98.2 },
      ],
      negative: { stat: 'zoom', value: -42.6 },
    },
  },
  {
    id: 'syn-ocr-confusions',
    description: 'OCR digit/letter confusions (l->1, O->0) in stats and title',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic OCR noise fixture',
    rawText: `
      Dua1 C0da T0rxica Acritak
      +69.5% Reload Speed
      +l2O.4% Critical Damage
      -5l.2% Status Duration
      Rank 8
    `,
    expected: {
      weaponName: 'Dual Coda Torxica',
      rank: 8,
      positives: [
        { stat: 'reloadSpeed', value: 69.5 },
        { stat: 'critDamage', value: 120.4 },
      ],
      negative: { stat: 'statusDuration', value: -51.2 },
    },
  },
  {
    id: 'syn-faction-mult',
    description: 'Faction multipliers (x1.45 positive, x0.82 negative)',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic faction multiplier fixture',
    rawText: `
      Laetum Sati-acriton
      +122.0% Multishot
      +94.5% Critical Damage
      x1.45 Damage to Grineer
      x0.82 Damage to Corpus
      Rank 8
    `,
    expected: {
      weaponName: 'Laetum',
      rivenName: 'Laetum Sati-acriton',
      rank: 8,
      positives: [
        { stat: 'multishot', value: 122.0 },
        { stat: 'critDamage', value: 94.5 },
        { stat: 'factionGrineer', value: 45.0 },
      ],
      negative: { stat: 'factionCorpus', value: -18.0 },
    },
  },
  {
    id: 'syn-negative-recoil',
    description: 'Beneficial negative weapon recoil grouped as positive stat',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic recoil fixture',
    rawText: `
      Burston Vexi-armacan
      +88.1% Electricity
      +84.3% Magazine Capacity
      -79.5% Weapon Recoil
      Rank 5
    `,
    expected: {
      weaponName: 'Burston',
      rank: 5,
      positives: [
        { stat: 'elementalElectricity', value: 88.1 },
        { stat: 'magazineCapacity', value: 84.3 },
        { stat: 'recoil', value: -79.5 },
      ],
      negative: null,
    },
  },
  {
    id: 'syn-missing-rank-unmatched',
    description: 'Unmatched weapon and missing rank must not silently default',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic negative/unmatched fixture',
    rawText: `
      Unknown Blorb XYZ
      +140.5% Multishot
      +88.2% Critical Damage
    `,
    expected: {
      weaponName: null,
      rank: null,
      positives: [
        { stat: 'multishot', value: 140.5 },
        { stat: 'critDamage', value: 88.2 },
      ],
      negative: null,
    },
  },
  {
    id: 'syn-noisy-unreadable',
    description: 'Illegible OCR output extracts zero fabricated stats and no weapon',
    sourceType: 'synthetic-text',
    sourceNote: 'Synthetic unreadable fixture',
    rawText: 'blurred illegible card text ### 123',
    expected: {
      weaponName: null,
      rank: null,
      positives: [],
      negative: null,
    },
  },
];

test('Synthetic OCR regression suite reports exact per-field accuracy without silent defaults', () => {
  const summary = evaluateOcrRegressionSuite(SYNTHETIC_FIXTURES, WEAPONS_DATABASE);
  console.log(
    `[OCR Regression — synthetic text only] ` +
      `weapon=${summary.weaponMatched}/${summary.totalFixtures} ` +
      `title=${summary.rivenTitleMatched}/${summary.rivenTitleTotal} ` +
      `statNames=${summary.statNamesCorrect}/${summary.totalExpectedStats} ` +
      `statValues=${summary.statValuesCorrect}/${summary.totalExpectedStats} ` +
      `signs=${summary.signsCorrect}/${summary.totalExpectedStats} ` +
      `rank=${summary.rankCorrect}/${summary.totalFixtures}`
  );
  for (const r of summary.fixtureResults) {
    assert.deepEqual(r.mismatches, [], `Fixture ${r.id} mismatches: ${r.mismatches.join('; ')}`);
  }
  assert.equal(summary.weaponMatched, summary.totalFixtures);
  assert.equal(summary.statNamesCorrect, summary.totalExpectedStats);
  assert.equal(summary.statValuesCorrect, summary.totalExpectedStats);
  assert.equal(summary.signsCorrect, summary.totalExpectedStats);
  assert.equal(summary.rankCorrect, summary.totalFixtures);
});
