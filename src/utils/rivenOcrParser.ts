import {
  getExpectedRivenRange,
  normalizeRivenStatName,
  RIVEN_STAT_META,
} from '../data/rivenPools';
import {
  rankWeaponCandidates,
  type RankedWeaponCandidate,
} from '../engine/comparisonEngine';
import type { Polarity, RivenStatEntry, RivenStatKey, Weapon } from '../types/warframe';

export interface ParsedRivenStatLine {
  stat: RivenStatKey;
  value: number;
  rawLine: string;
  uncertain?: boolean;
  warning?: string;
}

export interface RivenOcrFieldWarnings {
  weapon?: string;
  rivenName?: string;
  rank?: string;
  drain?: string;
  polarity?: string;
  positives?: string;
  negative?: string;
}

export interface ParsedRivenOcrResult {
  weaponName: string;
  weaponMatched: boolean;
  ambiguousWeapons: string[];
  weaponCandidates: RankedWeaponCandidate[];
  rivenName: string;
  rivenSuffix?: string;
  polarity: Polarity;
  polarityDetected: boolean;
  drain?: number;
  rank?: number;
  rankDetected: boolean;
  maxRank?: number;
  masteryRank?: number;
  rerolls?: number;
  positives: ParsedRivenStatLine[];
  negative: ParsedRivenStatLine | null;
  unrecognizedStatLines: string[];
  confidence: number;
  warnings: string[];
  fieldWarnings: RivenOcrFieldWarnings;
  winningVariant?: string;
  rawText: string;
}

const NOISE_WORDS = [
  'warframe',
  'riven',
  'mods',
  'fusion',
  'cycle',
  'reroll',
  'dissolve',
  'sell',
  'transmute',
  'upgrade',
  'owned',
  'equipped',
  'drain',
  'rank',
  'polarity',
  'compare',
  'veiled',
];

const RIVEN_PREFIX_RE =
  /\b(Crita|Visi|Sati|Acri|Tox|Ign|Cron|Deci|Geli|Hera|Igni|Insi|Leci|Locti|Magna|Manti|Pura|Sci|Tempi|Toxi|Vexi|Zeti|Arma|Argi|Conci|Feva|Hexa|Lexi|Placi|Vex)[a-z-]*\b/gi;

function cleanLine(raw: string): string {
  return raw
    .replace(/[|•·▪►▸◆◇]+/g, ' ')
    .replace(/[“”"'`~^_]/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/％/g, '%')
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();
}

function fixOcrNumber(str: string): string {
  return str
    .replace(/[Oo]/g, '0')
    .replace(/[lI|]/g, '1')
    .replace(/[Ss](?=\d|\.)/g, '5')
    .replace(/(?<=\d)[Ss]/g, '5')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
}

function detectPolarity(text: string): { polarity: Polarity; detected: boolean } {
  const lower = text.toLowerCase();
  if (lower.includes('madurai')) return { polarity: 'Madurai', detected: true };
  if (lower.includes('vazarin')) return { polarity: 'Vazarin', detected: true };
  if (lower.includes('naramon')) return { polarity: 'Naramon', detected: true };
  if (lower.includes('zenurik')) return { polarity: 'Zenurik', detected: true };
  if (lower.includes('unairu')) return { polarity: 'Unairu', detected: true };
  return { polarity: 'Madurai', detected: false };
}

function parseMetadata(lines: string[], fullText: string): {
  drain?: number;
  rank?: number;
  maxRank?: number;
  masteryRank?: number;
  rerolls?: number;
} {
  let drain: number | undefined;
  let rank: number | undefined;
  let maxRank: number | undefined;
  let masteryRank: number | undefined;
  let rerolls: number | undefined;

  const mrMatch = fullText.match(/\b(?:MR|MASTERY(?:\s+RANK)?)\s*[:.]?\s*([0-9OoIl]{1,2})\b/i);
  if (mrMatch) {
    const val = Number(fixOcrNumber(mrMatch[1]));
    if (Number.isInteger(val) && val >= 8 && val <= 16) masteryRank = val;
  }

  const rerollMatch = fullText.match(/(?:↻|@|RE-?ROLLS?|CYCLES?)\s*[:.]?\s*([0-9OoIl]{1,4})\b/i);
  if (rerollMatch) {
    const val = Number(fixOcrNumber(rerollMatch[1]));
    if (Number.isInteger(val) && val >= 0 && val <= 9999) rerolls = val;
  }

  const rankMatch = fullText.match(/\b(?:RANK|RNK|R)\s*[:.]?\s*([0-8OoIl])\s*(?:\/\s*(8))?\b/i);
  if (rankMatch) {
    const parsedRank = Number(fixOcrNumber(rankMatch[1]));
    if (Number.isInteger(parsedRank) && parsedRank >= 0 && parsedRank <= 8) {
      rank = parsedRank;
      maxRank = rankMatch[2] ? Number(rankMatch[2]) : 8;
    }
  }

  for (const line of lines) {
    const drainMatch = line.match(/\bDRAIN\s*[:.]?\s*([0-9OoIl]{1,2})\b/i);
    if (drainMatch) {
      const val = Number(fixOcrNumber(drainMatch[1]));
      if (Number.isInteger(val) && val >= 10 && val <= 18) drain = val;
      continue;
    }
    const bareDrain = line.match(/^(1[0-8])\s*[VYD=-]$/i);
    if (bareDrain && drain === undefined) {
      drain = Number(bareDrain[1]);
    }
  }

  return { drain, rank, maxRank, masteryRank, rerolls };
}

function parseStatLine(
  line: string
): {
  stat: RivenStatKey;
  value: number;
  isNegative: boolean;
  rawLine: string;
  uncertain?: boolean;
  warning?: string;
} | null {
  // Handle modern faction multiplier format: "x1.45 Damage to Grineer" or "x0.82 Damage to Corpus"
  const factionMultMatch = line.match(
    /[xX]\s*([0-9OoIl][.,][0-9OoIl]{1,3})\s*Damage\s+to\s+(Grineer|Corpus|Infested)/i
  );
  if (factionMultMatch) {
    const mult = Number(fixOcrNumber(factionMultMatch[1]));
    const factionKeyMap: Record<string, RivenStatKey> = {
      grineer: 'factionGrineer',
      corpus: 'factionCorpus',
      infested: 'factionInfested',
    };
    const stat = factionKeyMap[factionMultMatch[2].toLowerCase()];
    if (stat && Number.isFinite(mult) && mult > 0 && mult < 3) {
      const pct = Number(((mult - 1) * 100).toFixed(1));
      return {
        stat,
        value: pct,
        isNegative: pct < 0,
        rawLine: line,
      };
    }
  }

  // Handle standard signed or percentage stat lines, allowing minor spaces around sign or decimal
  // e.g. "+69.5% Reload Speed", "+ 128 . 6 % Critical Damage", "-58.2% Status Duration", "+3.1 Punch Through"
  const stdMatch = line.match(
    /^([+-])?\s*([0-9OoIlS]+(?:\s*[.,]\s*[0-9OoIlS]+)?)\s*(%|m|s|sec)?\s+([A-Za-z][A-Za-z\s'/-]{2,42})$/
  );
  if (!stdMatch) return null;

  const explicitSign = stdMatch[1];
  const rawNum = fixOcrNumber(stdMatch[2]);
  const unit = (stdMatch[3] || '').toLowerCase();
  const labelRaw = stdMatch[4].trim();

  // Skip metadata lines like "MR 12" or "Rank 8"
  if (/^(?:mr|rank|drain|cycles?|rerolls?|capacity|mastery|polarity)/i.test(labelRaw)) return null;

  const num = Number(rawNum);
  if (!Number.isFinite(num) || num <= 0 || num > 650) return null;

  const stat = normalizeRivenStatName(labelRaw);
  if (!stat) return null;

  const meta = RIVEN_STAT_META[stat];
  let uncertain = false;
  let warning: string | undefined;

  if (meta.unit === '%' && unit !== '%') {
    if (!explicitSign) return null;
    uncertain = true;
    warning = `Missing "%" symbol on "${line}" — verify numeric value.`;
  }

  if (!explicitSign && !unit && !['punchThrough', 'comboDuration', 'range', 'initialCombo'].includes(stat)) {
    return null;
  }

  if (!explicitSign) {
    uncertain = true;
    warning = warning ?? `Plus/minus sign was unclear on "${line}" — verify sign.`;
  }

  // Warframe displays "-90% Weapon Recoil" as a *positive* bonus (less recoil).
  let isNegative = explicitSign === '-';
  if (stat === 'recoil' && explicitSign === '-') {
    isNegative = false;
  }

  const value = explicitSign === '-' ? -Math.abs(num) : Math.abs(num);

  return {
    stat,
    value: Number(value.toFixed(1)),
    isNegative,
    rawLine: line,
    uncertain: uncertain || undefined,
    warning,
  };
}

function looksLikeStatLine(line: string): boolean {
  if (/^[+-]\s*[0-9OoIl]/.test(line)) return true;
  if (/[0-9OoIl](?:[.,][0-9OoIl]+)?\s*%/.test(line)) return true;
  return false;
}

function findWeaponAndRivenName(
  lines: string[],
  weapons: Weapon[],
  statLines: Set<string>,
  _fallbackWeapon: Weapon | null
): {
  weaponName: string;
  rivenName: string;
  rivenSuffix?: string;
  matchedWeapon: Weapon | null;
  ambiguousWeapons: string[];
  weaponCandidates: RankedWeaponCandidate[];
} {
  const nonStatLines = lines.filter(
    (l) => !statLines.has(l) && l.length >= 3 && !/^(?:mr|rank|drain|cycles?|rerolls?)\b/i.test(l)
  );

  let matchedWeapon: Weapon | null = null;
  let ambiguousWeapons: string[] = [];
  let weaponCandidates: RankedWeaponCandidate[] = [];
  let weaponLineIdx = -1;
  let bestWeaponLine = '';
  let bestRankScore = -1;

  // 1. Score individual non-stat lines using the general ranked weapon matcher
  for (let i = 0; i < nonStatLines.length; i++) {
    const line = nonStatLines[i];
    const lineNoMeta = line.replace(/\b(MR|RANK|DRAIN|CYCLE|REROLL)\b.*$/i, '').trim();
    const rankedFull = rankWeaponCandidates(lineNoMeta, weapons);
    const stripped = lineNoMeta.replace(RIVEN_PREFIX_RE, '').trim();
    const rankedStripped =
      stripped.length >= 3 && stripped !== lineNoMeta
        ? rankWeaponCandidates(stripped, weapons)
        : [];

    const bestLineRanked =
      rankedFull.length > 0 && (!rankedStripped.length || rankedFull[0].score >= rankedStripped[0].score)
        ? rankedFull
        : rankedStripped;

    if (bestLineRanked.length > 0 && bestLineRanked[0].score > bestRankScore) {
      bestRankScore = bestLineRanked[0].score;
      const top = bestLineRanked[0];
      // Require strong confidence (exact/base/contained/fuzzy_title >= 560)
      if (top.score >= 560) {
        weaponCandidates = bestLineRanked
          .filter((r) => r.score >= top.score - 35)
          .slice(0, 5);
        matchedWeapon = top.weapon;
        weaponLineIdx = i;
        bestWeaponLine = lineNoMeta;
        if (weaponCandidates.length > 1) {
          ambiguousWeapons = weaponCandidates.map((c) => c.weapon.name);
        } else {
          ambiguousWeapons = [];
        }
      }
    }
  }

  // 2. Fallback: join adjacent top lines (handles wrapped titles like "Dual Coda" / "Torxica Acritak")
  if (!matchedWeapon && nonStatLines.length >= 2) {
    const joined = nonStatLines.slice(0, 5).join(' ');
    const joinedRanked = rankWeaponCandidates(joined, weapons).filter((r) => r.score >= 700);
    if (joinedRanked.length > 0) {
      const top = joinedRanked[0];
      matchedWeapon = top.weapon;
      weaponCandidates = joinedRanked.filter((r) => r.score >= top.score - 35).slice(0, 5);
      ambiguousWeapons = weaponCandidates.length > 1 ? weaponCandidates.map((c) => c.weapon.name) : [];
      bestWeaponLine = nonStatLines.slice(0, 2).join(' ');
    }
  }

  // 3. Extract Riven full name and suffix (e.g. "Dual Coda Torxica Acritak" -> suffix "Acritak")
  let rivenName = '';
  const suffixLine = nonStatLines.find(
    (l) =>
      /[A-Za-z]{3,}-[A-Za-z]{3,}/.test(l) &&
      !NOISE_WORDS.some((nw) => l.toLowerCase() === nw)
  );

  if (suffixLine) {
    rivenName = suffixLine.trim();
  } else if (
    matchedWeapon &&
    bestWeaponLine.toLowerCase().includes(matchedWeapon.name.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim()) &&
    bestWeaponLine.trim().length > matchedWeapon.name.replace(/\s*\([^)]*\)/g, '').trim().length + 2
  ) {
    rivenName = bestWeaponLine.trim();
  } else if (weaponLineIdx >= 0 && nonStatLines[weaponLineIdx + 1]) {
    const next = nonStatLines[weaponLineIdx + 1];
    if (!/\d{2,}/.test(next) && !NOISE_WORDS.some((nw) => next.toLowerCase().includes(nw))) {
      rivenName =
        matchedWeapon && next.toLowerCase().includes(matchedWeapon.name.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim())
          ? next.trim()
          : `${matchedWeapon ? matchedWeapon.name.replace(/\s*\([^)]*\)/g, '').trim() : bestWeaponLine} ${next}`.trim();
    }
  }

  const weaponName = matchedWeapon?.name ?? '';
  let rivenSuffix: string | undefined;
  if (matchedWeapon && rivenName) {
    const baseLower = matchedWeapon.name.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
    const rnLower = rivenName.toLowerCase();
    const idx = rnLower.indexOf(baseLower);
    if (idx !== -1) {
      const tail = rivenName.slice(idx + baseLower.length).trim();
      if (tail.length >= 3) rivenSuffix = tail;
    }
  }

  if (!rivenName && matchedWeapon) {
    rivenName = matchedWeapon.name;
  } else if (!rivenName && nonStatLines.length > 0 && nonStatLines[0].length <= 48) {
    rivenName = nonStatLines[0];
  }

  return { weaponName, rivenName, rivenSuffix, matchedWeapon, ambiguousWeapons, weaponCandidates };
}

function checkSuspiciousValue(
  entry: ParsedRivenStatLine,
  weapon: Weapon | null,
  numPositives: number,
  hasNegative: boolean,
  isNegative: boolean,
  rank?: number
): string | undefined {
  if (!weapon) return undefined;
  const meta = RIVEN_STAT_META[entry.stat];
  if (!meta) return undefined;
  const baseVal =
    weapon.modClass === 'Shotgun'
      ? meta.baseShotgun
      : weapon.modClass === 'Pistol'
      ? meta.basePistol
      : weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee'
      ? meta.baseMelee
      : weapon.modClass === 'Archgun'
      ? meta.baseArchgun
      : meta.baseRifle;
  if (baseVal <= 0) {
    return `${meta.label} is not normally rollable on ${weapon.modClass} Rivens — check stat type.`;
  }

  const expectedRank = rank ?? 8;
  const range = getExpectedRivenRange(
    entry.stat,
    weapon.modClass,
    weapon.disposition,
    Math.max(2, numPositives),
    hasNegative,
    isNegative,
    expectedRank,
    8
  );
  const absVal = Math.abs(entry.value);
  const absMin = Math.min(Math.abs(range.min), Math.abs(range.max)) * 0.65;
  const absMax = Math.max(Math.abs(range.min), Math.abs(range.max)) * 1.45;
  if (absVal < absMin || absVal > absMax) {
    const label = isNegative ? 'negative' : 'positive';
    return `Value ${entry.value} for ${label} ${meta.label} looks unusual for ${weapon.name} (disposition ${weapon.disposition.toFixed(2)}, typical ~${Math.min(range.min, range.max)} to ${Math.max(range.min, range.max)}). Verify decimals and sign.`;
  }
  return undefined;
}

/**
 * Pure, deterministic parser for raw Tesseract.js OCR output of a Warframe Riven card.
 * Never fabricates missing stats — emits explicit field-level warnings for ambiguous or incomplete reads.
 */
export function parseRivenOcrText(
  rawText: string,
  weapons: Weapon[],
  fallbackWeapon: Weapon | null = null,
  engineConfidence = 0.65
): ParsedRivenOcrResult {
  const cleanedLines = rawText
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((l) => l.length >= 2);

  const statLinesSet = new Set<string>();
  const unrecognizedStatLines: string[] = [];
  const parsedStats: Array<{
    stat: RivenStatKey;
    value: number;
    isNegative: boolean;
    rawLine: string;
    uncertain?: boolean;
    warning?: string;
  }> = [];
  const seenStats = new Set<RivenStatKey>();

  for (const line of cleanedLines) {
    const parsed = parseStatLine(line);
    if (parsed) {
      if (seenStats.has(parsed.stat)) continue;
      seenStats.add(parsed.stat);
      statLinesSet.add(line);
      parsedStats.push(parsed);
      continue;
    }
    if (looksLikeStatLine(line) && !/^(?:mr|rank|drain|cycles?|rerolls?)\b/i.test(line)) {
      unrecognizedStatLines.push(line);
    }
  }

  // Separate positives and negative (max 3 positives, max 1 negative in Warframe)
  const negatives = parsedStats.filter((s) => s.isNegative);
  const positivesRaw = parsedStats.filter((s) => !s.isNegative);

  const positives: ParsedRivenStatLine[] = positivesRaw.slice(0, 3).map((s) => ({
    stat: s.stat,
    value: s.stat === 'recoil' ? s.value : Math.abs(s.value),
    rawLine: s.rawLine,
    uncertain: s.uncertain,
    warning: s.warning,
  }));

  let negative: ParsedRivenStatLine | null = null;
  let inferredFourthAsNeg = false;
  if (negatives.length > 0) {
    const neg = negatives[0];
    negative = {
      stat: neg.stat,
      value: -Math.abs(neg.value),
      rawLine: neg.rawLine,
      uncertain: neg.uncertain,
      warning: neg.warning,
    };
  } else if (positivesRaw.length === 4) {
    // Warframe Rivens never have 4 positives — flag clearly for user confirmation
    const last = positivesRaw[3];
    inferredFourthAsNeg = true;
    negative = {
      stat: last.stat,
      value: -Math.abs(last.value),
      rawLine: last.rawLine,
      uncertain: true,
      warning: 'Missing minus sign on 4th stat line — please confirm if this is negative.',
    };
  }

  const meta = parseMetadata(cleanedLines, cleanedLines.join(' '));
  const { weaponName, rivenName, rivenSuffix, matchedWeapon, ambiguousWeapons, weaponCandidates } =
    findWeaponAndRivenName(cleanedLines, weapons, statLinesSet, fallbackWeapon);
  const { polarity, detected: polarityDetected } = detectPolarity(rawText);

  const evalWeapon = matchedWeapon ?? fallbackWeapon;
  // Check plausibility warnings on each stat without modifying extracted numbers
  for (const p of positives) {
    const suspicious = checkSuspiciousValue(p, evalWeapon, positives.length, Boolean(negative), false, meta.rank);
    if (suspicious) {
      p.uncertain = true;
      p.warning = p.warning ? `${p.warning} ${suspicious}` : suspicious;
    }
  }
  if (negative) {
    const suspicious = checkSuspiciousValue(negative, evalWeapon, positives.length, true, true, meta.rank);
    if (suspicious) {
      negative.uncertain = true;
      negative.warning = negative.warning ? `${negative.warning} ${suspicious}` : suspicious;
    }
  }

  const warnings: string[] = [];
  const fieldWarnings: RivenOcrFieldWarnings = {};

  if (positives.length === 0) {
    const msg = 'No positive Riven stats were recognized clearly. Try cropping tighter around the card or enter stats manually.';
    warnings.push(msg);
    fieldWarnings.positives = msg;
  } else if (positives.length === 1) {
    const msg = 'Only 1 positive stat was recognized. Warframe Rivens normally have 2–3 positive stats — add missing lines manually.';
    warnings.push(msg);
    fieldWarnings.positives = msg;
  }

  if (positives.some((p) => p.uncertain)) {
    const msg = 'One or more positive values look uncertain or unusual — verify digits and decimal points.';
    warnings.push(msg);
    fieldWarnings.positives = fieldWarnings.positives ? `${fieldWarnings.positives} ${msg}` : msg;
  }

  if (unrecognizedStatLines.length > 0) {
    const msg = `Could not match ${unrecognizedStatLines.length} stat-like line(s): ${unrecognizedStatLines.slice(0, 2).join(' | ')}`;
    warnings.push(msg);
    fieldWarnings.positives = fieldWarnings.positives ? `${fieldWarnings.positives} ${msg}` : msg;
  }

  if (inferredFourthAsNeg) {
    const msg = '4 stat lines detected without a minus sign; treated the last stat as negative. Please verify its sign.';
    warnings.push(msg);
    fieldWarnings.negative = msg;
  } else if (negatives.length > 1) {
    const msg = 'Multiple negative lines detected; kept the first negative. Verify signs manually.';
    warnings.push(msg);
    fieldWarnings.negative = msg;
  } else if (negative?.uncertain && negative.warning) {
    warnings.push(negative.warning);
    fieldWarnings.negative = negative.warning;
  }

  if (!matchedWeapon) {
    const msg = 'Weapon name could not be matched confidently from the screenshot — select the correct weapon manually.';
    warnings.push(msg);
    fieldWarnings.weapon = msg;
  } else if (ambiguousWeapons.length > 1) {
    const msg = `Multiple close weapon matches found (${ambiguousWeapons.join(', ')}). Confirm the exact variant below.`;
    warnings.push(msg);
    fieldWarnings.weapon = msg;
  }

  if (!rivenName) {
    fieldWarnings.rivenName = 'Riven name was not detected clearly — optional, type it in if you want.';
  }

  if (meta.rank === undefined) {
    const msg = 'Rank could not be read reliably from the image. Confirm the card rank (0–8) below.';
    warnings.push(msg);
    fieldWarnings.rank = msg;
  }

  if (meta.drain === undefined) {
    fieldWarnings.drain = 'Drain could not be read reliably; verify before saving Forma plans.';
  }
  if (!polarityDetected) {
    fieldWarnings.polarity = 'Polarity icon cannot be read from text OCR — select the card polarity manually.';
  }

  // Calibrate confidence based on both Tesseract score and structural completeness
  const structuralScore =
    (positives.length >= 2 ? 0.5 : positives.length === 1 ? 0.25 : 0.04) +
    (matchedWeapon ? 0.24 : 0) +
    (negative ? 0.1 : 0.04) +
    (meta.rank !== undefined ? 0.08 : 0) +
    (meta.masteryRank !== undefined ? 0.08 : 0) -
    (unrecognizedStatLines.length > 0 ? 0.1 : 0);

  const clampedStruct = Math.max(0.02, Math.min(1, structuralScore));
  const blended = Math.max(0.05, Math.min(0.95, engineConfidence * 0.4 + clampedStruct * 0.6));

  return {
    weaponName: weaponName || '',
    weaponMatched: Boolean(matchedWeapon),
    ambiguousWeapons,
    weaponCandidates,
    rivenName,
    rivenSuffix,
    polarity,
    polarityDetected,
    drain: meta.drain,
    rank: meta.rank,
    rankDetected: meta.rank !== undefined,
    maxRank: meta.maxRank,
    masteryRank: meta.masteryRank,
    rerolls: meta.rerolls,
    positives,
    negative,
    unrecognizedStatLines,
    confidence: Number(blended.toFixed(2)),
    warnings,
    fieldWarnings,
    rawText,
  };
}

/**
 * Pure quality scorer used to pick the strongest OCR pass among preprocessed variants.
 * Favors valid recognized stats, explicit signs, matched weapon, and low unrecognized noise.
 */
export function scoreParsedRivenResult(res: ParsedRivenOcrResult): number {
  let score = 0;
  score += res.positives.length * 32;
  if (res.positives.length >= 2 && res.positives.length <= 3) score += 20;
  if (res.negative) score += 24;
  if (res.weaponMatched) score += 28;
  if (res.ambiguousWeapons.length > 1) score -= 6;
  if (res.rivenName && res.rivenName.length >= 6) score += 8;
  if (res.rankDetected) score += 10;
  if (res.drain !== undefined) score += 4;
  if (res.masteryRank !== undefined) score += 5;
  if (res.rerolls !== undefined) score += 4;
  score += res.confidence * 25;
  score -= res.unrecognizedStatLines.length * 10;
  score -= res.positives.filter((p) => p.uncertain).length * 8;
  if (res.negative?.uncertain) score -= 6;
  return Number(score.toFixed(2));
}

/**
 * Merges stronger metadata from optional region-specific OCR passes (header/body/footer)
 * into the winning full-card parse without inventing values.
 */
export function mergeParsedRegionResults(
  primary: ParsedRivenOcrResult,
  regions: {
    header?: ParsedRivenOcrResult | null;
    body?: ParsedRivenOcrResult | null;
    footer?: ParsedRivenOcrResult | null;
  }
): ParsedRivenOcrResult {
  const next: ParsedRivenOcrResult = {
    ...primary,
    fieldWarnings: { ...primary.fieldWarnings },
    warnings: [...primary.warnings],
  };

  if (regions.header) {
    if (!next.weaponMatched && regions.header.weaponMatched) {
      next.weaponName = regions.header.weaponName;
      next.weaponMatched = true;
      next.ambiguousWeapons = regions.header.ambiguousWeapons;
      next.weaponCandidates = regions.header.weaponCandidates;
      if (regions.header.rivenSuffix) {
        next.rivenSuffix = regions.header.rivenSuffix;
      }
      delete next.fieldWarnings.weapon;
    } else if (next.weaponCandidates.length === 0 && regions.header.weaponCandidates.length > 0) {
      next.weaponCandidates = regions.header.weaponCandidates;
    }
    if (!next.rivenName && regions.header.rivenName) {
      next.rivenName = regions.header.rivenName;
      if (regions.header.rivenSuffix) next.rivenSuffix = regions.header.rivenSuffix;
      delete next.fieldWarnings.rivenName;
    } else if (
      next.weaponMatched &&
      regions.header.rivenName.toLowerCase().includes(next.weaponName.toLowerCase()) &&
      regions.header.rivenName.length > next.rivenName.length
    ) {
      next.rivenName = regions.header.rivenName;
      if (regions.header.rivenSuffix) next.rivenSuffix = regions.header.rivenSuffix;
    }
  }

  if (regions.body) {
    const primaryStatScore =
      next.positives.length * 10 + (next.negative ? 8 : 0) - next.positives.filter((p) => p.uncertain).length * 3;
    const bodyStatScore =
      regions.body.positives.length * 10 +
      (regions.body.negative ? 8 : 0) -
      regions.body.positives.filter((p) => p.uncertain).length * 3;
    if (bodyStatScore > primaryStatScore) {
      next.positives = regions.body.positives;
      next.negative = regions.body.negative;
      next.unrecognizedStatLines = regions.body.unrecognizedStatLines;
      if (regions.body.positives.length >= 2) delete next.fieldWarnings.positives;
      if (regions.body.negative && !regions.body.negative.uncertain) delete next.fieldWarnings.negative;
    }
  }

  if (regions.footer) {
    if (!next.rankDetected && regions.footer.rankDetected) {
      next.rank = regions.footer.rank;
      next.maxRank = regions.footer.maxRank;
      next.rankDetected = true;
      delete next.fieldWarnings.rank;
    }
    if (next.drain === undefined && regions.footer.drain !== undefined) {
      next.drain = regions.footer.drain;
      delete next.fieldWarnings.drain;
    }
    if (next.masteryRank === undefined && regions.footer.masteryRank !== undefined) {
      next.masteryRank = regions.footer.masteryRank;
    }
    if (next.rerolls === undefined && regions.footer.rerolls !== undefined) {
      next.rerolls = regions.footer.rerolls;
    }
  }

  // Deduplicate warnings
  next.warnings = Array.from(new Set(next.warnings));
  return next;
}

export function toRivenStatEntries(items: Array<{ stat: RivenStatKey; value: number }>): RivenStatEntry[] {
  return items.map((i) => ({ stat: i.stat, value: i.value }));
}
