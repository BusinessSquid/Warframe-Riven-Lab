import assert from 'node:assert/strict';
import test from 'node:test';
import { getHashForRoute, getTopSection, isRivenLabRoute, parseRouteFromHash } from './routing';

test('parseRouteFromHash maps primary and Riven Lab sub-routes accurately', () => {
  assert.equal(parseRouteFromHash(''), 'optimizer');
  assert.equal(parseRouteFromHash('#riven-lab'), 'optimizer');
  assert.equal(parseRouteFromHash('#riven-lab/optimizer'), 'optimizer');
  assert.equal(parseRouteFromHash('#riven-lab/recommendations'), 'recommended-rivens');
  assert.equal(parseRouteFromHash('#riven-lab/scan'), 'riven-analyzer');
  assert.equal(parseRouteFromHash('#riven-lab/reroll'), 'reroll-assistant');
  assert.equal(parseRouteFromHash('#riven-lab/enemies'), 'enemy-simulator');
  assert.equal(parseRouteFromHash('#riven-lab/formulas'), 'damage-calculator');
  assert.equal(parseRouteFromHash('#compare'), 'riven-comparison');
  assert.equal(parseRouteFromHash('#database'), 'weapon-database');
  assert.equal(parseRouteFromHash('#saved'), 'build-database');
  assert.equal(parseRouteFromHash('#settings'), 'settings');
});

test('parseRouteFromHash supports legacy hashes, #build share URLs, and unknown hashes safely', () => {
  assert.equal(parseRouteFromHash('#recommendations'), 'recommended-rivens');
  assert.equal(parseRouteFromHash('#build-database'), 'build-database');
  assert.equal(parseRouteFromHash('#build=eyJ3IjoidG9yaWQtaW5jYXJub24ifQ=='), 'optimizer');
  assert.equal(parseRouteFromHash('#unknown-section'), 'optimizer');
});

test('top section grouping keeps Recommendations inside Riven Lab', () => {
  assert.equal(getTopSection('optimizer'), 'riven-lab');
  assert.equal(getTopSection('recommended-rivens'), 'riven-lab');
  assert.equal(getTopSection('riven-analyzer'), 'riven-lab');
  assert.equal(getTopSection('reroll-assistant'), 'riven-lab');
  assert.equal(isRivenLabRoute('recommended-rivens'), true);
  assert.equal(getTopSection('riven-comparison'), 'compare');
  assert.equal(getTopSection('weapon-database'), 'database');
  assert.equal(getTopSection('build-database'), 'saved');
  assert.equal(getTopSection('settings'), 'settings');
  assert.equal(getHashForRoute('recommended-rivens'), '#riven-lab/recommendations');
});
