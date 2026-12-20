import { getExpectedRivenRange, RIVEN_STAT_META } from '../data/rivenPools';
import type { Riven, RivenStatEntry, RivenStatKey, Weapon } from '../types/warframe';

export interface StatRollEvaluation {
  entry: RivenStatEntry;
  isNegative: boolean;
  min: number;
  avg: number;
  max: number;
  rollPercentile: number; // 0..100 within range
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
}

export interface RivenAnalysisSummary {
  riven: Riven;
  disposition: number;
  overallGrade: 'S+' | 'S' | 'A' | 'B' | 'C';
  avgRollPercent: number;
  statEvaluations: StatRollEvaluation[];
  isValidRollStructure: boolean;
  warnings: string[];
}

export function evaluateRivenStatRoll(
  entry: RivenStatEntry,
  weapon: Weapon,
  numPositives: number,
  hasNegative: boolean,
  isNegative: boolean,
  rank = 8,
  maxRank = 8
): StatRollEvaluation {
  const range = getExpectedRivenRange(
    entry.stat,
    weapon.modClass,
    weapon.disposition,
    numPositives,
    hasNegative,
    isNegative,
    rank,
    maxRank
  );

  const absVal = Math.abs(entry.value);
  const absLow = Math.min(Math.abs(range.min), Math.abs(range.max));
  const absHigh = Math.max(Math.abs(range.min), Math.abs(range.max));
  const span = Math.max(0.01, absHigh - absLow);
  const pct = Math.max(0, Math.min(100, ((absVal - absLow) / span) * 100));

  const grade: StatRollEvaluation['grade'] =
    pct >= 90 ? 'S+' : pct >= 70 ? 'S' : pct >= 45 ? 'A' : pct >= 20 ? 'B' : 'C';

  return {
    entry,
    isNegative,
    min: range.min,
    avg: range.avg,
    max: range.max,
    rollPercentile: Math.round(pct),
    grade,
  };
}

export function analyzeRiven(riven: Riven, weapon: Weapon): RivenAnalysisSummary {
  const numPos = riven.positives.length;
  const hasNeg = Boolean(riven.negative);
  const warnings: string[] = [];

  if (numPos < 2 || numPos > 3) {
    warnings.push(`Typical Warframe Rivens contain 2 or 3 positive stats (currently ${numPos}).`);
  }
  if (riven.weaponId !== weapon.id) {
    warnings.push(`This Riven was labeled for "${riven.weaponName}" and is being evaluated on "${weapon.name}".`);
  }
  if (weapon.category === 'Exalted') {
    warnings.push('Exalted weapons cannot equip Rivens in live Warframe.');
  }

  const statEvaluations: StatRollEvaluation[] = [
    ...riven.positives.map((p) =>
      evaluateRivenStatRoll(p, weapon, numPos, hasNeg, false, riven.rank, riven.maxRank)
    ),
  ];

  if (riven.negative) {
    statEvaluations.push(
      evaluateRivenStatRoll(riven.negative, weapon, numPos, hasNeg, true, riven.rank, riven.maxRank)
    );
  }

  const avgPct =
    statEvaluations.length > 0
      ? Math.round(
          statEvaluations
            .filter((e) => !e.isNegative)
            .reduce((acc, e) => acc + e.rollPercentile, 0) /
            Math.max(1, riven.positives.length)
        )
      : 50;

  const overallGrade: RivenAnalysisSummary['overallGrade'] =
    avgPct >= 90 ? 'S+' : avgPct >= 70 ? 'S' : avgPct >= 45 ? 'A' : avgPct >= 20 ? 'B' : 'C';

  return {
    riven,
    disposition: weapon.disposition,
    overallGrade,
    avgRollPercent: avgPct,
    statEvaluations,
    isValidRollStructure: numPos >= 2 && numPos <= 3,
    warnings,
  };
}

export function createSyntheticRiven(
  weapon: Weapon,
  positives: RivenStatKey[],
  negative: RivenStatKey | null,
  label = 'Synthetic Roll'
): Riven {
  const numPos = positives.length;
  const hasNeg = Boolean(negative);
  return {
    id: `syn-${weapon.id}-${positives.join('-')}-${negative ?? 'none'}`,
    label,
    weaponId: weapon.id,
    weaponName: weapon.name,
    rivenName: `${weapon.name.split(' ')[0]} ${positives.map((p) => RIVEN_STAT_META[p].shortLabel).join('-')}`,
    polarity: 'Madurai',
    rank: 8,
    maxRank: 8,
    drain: 18,
    masteryRank: 16,
    rerolls: 0,
    positives: positives.map((stat) => {
      const range = getExpectedRivenRange(stat, weapon.modClass, weapon.disposition, numPos, hasNeg, false, 8, 8);
      return { stat, value: range.avg };
    }),
    negative: negative
      ? {
          stat: negative,
          value: getExpectedRivenRange(negative, weapon.modClass, weapon.disposition, numPos, hasNeg, true, 8, 8).avg,
        }
      : null,
    confirmed: true,
    source: 'hypothetical',
  };
}
