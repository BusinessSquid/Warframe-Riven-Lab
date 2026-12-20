import type { RivenStatKey, Weapon } from '../types/warframe';
import { parseRivenOcrText } from './rivenOcrParser';

export interface OcrRegressionFixture {
  id: string;
  description: string;
  sourceType: 'synthetic-text' | 'real-screenshot-ocr';
  sourceNote: string;
  rawText: string;
  expected: {
    weaponName: string | null; // null = should NOT match a weapon
    rivenName?: string;
    rank: number | null;
    positives: Array<{ stat: RivenStatKey; value: number }>;
    negative: { stat: RivenStatKey; value: number } | null;
  };
}

export interface FieldAccuracySummary {
  totalFixtures: number;
  weaponMatched: number;
  rivenTitleMatched: number;
  rivenTitleTotal: number;
  statNamesCorrect: number;
  statValuesCorrect: number;
  signsCorrect: number;
  totalExpectedStats: number;
  rankCorrect: number;
  fixtureResults: Array<{
    id: string;
    weaponOk: boolean;
    titleOk: boolean;
    rankOk: boolean;
    statsOk: boolean;
    mismatches: string[];
  }>;
}

/**
 * Pure field-level OCR parser regression evaluator.
 * Measures accuracy separately across weapon identification, Riven title,
 * stat names, numeric values, signs, and rank without inflating results.
 */
export function evaluateOcrRegressionSuite(
  fixtures: OcrRegressionFixture[],
  weapons: Weapon[]
): FieldAccuracySummary {
  let weaponMatched = 0;
  let rivenTitleMatched = 0;
  let rivenTitleTotal = 0;
  let statNamesCorrect = 0;
  let statValuesCorrect = 0;
  let signsCorrect = 0;
  let totalExpectedStats = 0;
  let rankCorrect = 0;

  const fixtureResults: FieldAccuracySummary['fixtureResults'] = [];

  for (const fx of fixtures) {
    const parsed = parseRivenOcrText(fx.rawText, weapons, null, 0.8);
    const mismatches: string[] = [];

    const weaponOk =
      fx.expected.weaponName === null
        ? !parsed.weaponMatched
        : parsed.weaponMatched && parsed.weaponName.toLowerCase() === fx.expected.weaponName.toLowerCase();
    if (weaponOk) weaponMatched++;
    else mismatches.push(`weapon: expected "${fx.expected.weaponName}", got "${parsed.weaponName}"`);

    let titleOk = true;
    if (fx.expected.rivenName !== undefined) {
      rivenTitleTotal++;
      titleOk = parsed.rivenName.toLowerCase() === fx.expected.rivenName.toLowerCase();
      if (titleOk) rivenTitleMatched++;
      else mismatches.push(`rivenName: expected "${fx.expected.rivenName}", got "${parsed.rivenName}"`);
    }

    const rankOk =
      fx.expected.rank === null
        ? !parsed.rankDetected
        : parsed.rankDetected && parsed.rank === fx.expected.rank;
    if (rankOk) rankCorrect++;
    else mismatches.push(`rank: expected ${fx.expected.rank}, got ${parsed.rankDetected ? parsed.rank : 'none'}`);

    let statsOk = true;
    for (const expPos of fx.expected.positives) {
      totalExpectedStats++;
      const found = parsed.positives.find((p) => p.stat === expPos.stat);
      if (!found) {
        statsOk = false;
        mismatches.push(`missing positive: ${expPos.stat} ${expPos.value}`);
        continue;
      }
      statNamesCorrect++;
      if (Math.abs(Math.abs(found.value) - Math.abs(expPos.value)) <= 0.05) {
        statValuesCorrect++;
      } else {
        statsOk = false;
        mismatches.push(`positive value ${expPos.stat}: expected ${expPos.value}, got ${found.value}`);
      }
      if (Math.sign(found.value) === Math.sign(expPos.value)) {
        signsCorrect++;
      } else {
        statsOk = false;
        mismatches.push(`positive sign ${expPos.stat}: expected ${expPos.value}, got ${found.value}`);
      }
    }

    if (fx.expected.negative) {
      totalExpectedStats++;
      const foundNeg = parsed.negative;
      if (!foundNeg || foundNeg.stat !== fx.expected.negative.stat) {
        statsOk = false;
        mismatches.push(`negative: expected ${fx.expected.negative.stat} ${fx.expected.negative.value}, got ${foundNeg ? `${foundNeg.stat} ${foundNeg.value}` : 'none'}`);
      } else {
        statNamesCorrect++;
        if (Math.abs(Math.abs(foundNeg.value) - Math.abs(fx.expected.negative.value)) <= 0.05) {
          statValuesCorrect++;
        } else {
          statsOk = false;
          mismatches.push(`negative value ${foundNeg.stat}: expected ${fx.expected.negative.value}, got ${foundNeg.value}`);
        }
        if (Math.sign(foundNeg.value) === Math.sign(fx.expected.negative.value)) {
          signsCorrect++;
        } else {
          statsOk = false;
          mismatches.push(`negative sign ${foundNeg.stat}: expected ${fx.expected.negative.value}, got ${foundNeg.value}`);
        }
      }
    } else if (parsed.negative !== null) {
      statsOk = false;
      mismatches.push(`unexpected negative: ${parsed.negative.stat} ${parsed.negative.value}`);
    }

    fixtureResults.push({ id: fx.id, weaponOk, titleOk, rankOk, statsOk, mismatches });
  }

  return {
    totalFixtures: fixtures.length,
    weaponMatched,
    rivenTitleMatched,
    rivenTitleTotal,
    statNamesCorrect,
    statValuesCorrect,
    signsCorrect,
    totalExpectedStats,
    rankCorrect,
    fixtureResults,
  };
}
