import { RIVEN_STAT_META } from '../data/rivenPools';
import { optimizeBuilds } from './optimizer';
import type {
  ComparisonEntry,
  Enemy,
  EquippedSlot,
  OptimizationObjective,
  OptimizedBuild,
  SimulationConfig,
  Weapon,
} from '../types/warframe';

export interface ModDiffResult {
  added: string[];
  removed: string[];
  sharedCount: number;
}

export interface RankedComparisonRow {
  entry: ComparisonEntry;
  rank: number;
  build: OptimizedBuild;
  scoreDeltaVsWinnerPct: number;
  dpsDeltaVsWinnerPct: number;
  dpsDeltaVsOriginalPct: number | null;
  modDiffVsWinner: ModDiffResult;
  explanation: string;
  negativeImpactNote: string;
  weaponMismatch: boolean;
}

const ATTRITION_WEAPONS = new Set(['laetum', 'phenmor', 'felarx']);

export interface RankedWeaponCandidate {
  weapon: Weapon;
  score: number;
  matchType: 'exact' | 'exact_base' | 'contained' | 'fuzzy_title' | 'token';
}

function normalizeWeaponText(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[-_–—]+/g, ' ')
    .replace(/[^a-z0-9()\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeOcrConfusions(raw: string): string {
  return normalizeWeaponText(raw)
    .replace(/\brn/g, 'm')
    .replace(/\bvv/g, 'w')
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/[|]/g, 'l');
}

function stripParens(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').trim();
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) ?? 0) + 1);
  }
  let hits = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigrams.get(bg) ?? 0;
    if (count > 0) {
      hits++;
      bigrams.set(bg, count - 1);
    }
  }
  return (2 * hits) / (a.length - 1 + b.length - 1);
}

function matchesWholePhrase(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`).test(haystack);
}

/**
 * General, data-driven weapon identification pipeline.
 * Matches a Riven title or weapon string against the full bundled weapon database,
 * keeping variants (Prime/Kuva/Tenet/Coda/Incarnon) as distinct candidates and
 * ranking longest plausible word-boundary matches first without hardcoding weapon names.
 */
export function rankWeaponCandidates(rawInput: string, weapons: Weapon[]): RankedWeaponCandidate[] {
  const clean = normalizeWeaponText(rawInput);
  if (!clean || clean.length < 2) return [];
  const cleanBase = normalizeWeaponText(stripParens(rawInput));
  const cleanOcr = normalizeOcrConfusions(rawInput);
  const inputTokens = clean.split(' ').filter((t) => t.length >= 2);
  if (inputTokens.length === 0) return [];

  const ranked: RankedWeaponCandidate[] = [];

  for (const w of weapons) {
    const wn = normalizeWeaponText(w.name);
    const wBase = normalizeWeaponText(stripParens(w.name));
    const wOcrBase = normalizeOcrConfusions(stripParens(w.name));
    const isVariant = w.variant && w.variant !== 'Base' && w.variant !== 'Incarnon';
    const isIncarnon = w.variant === 'Incarnon' || /\(incarnon\)/i.test(w.name);

    // 1. Exact full name match (e.g. "Torid (Incarnon)" or "Dual Coda Torxica")
    if (wn === clean) {
      ranked.push({ weapon: w, score: 1000 + wn.length, matchType: 'exact' });
      continue;
    }

    // 2. Exact base name match (e.g. "Torid" -> prefer Base "Torid" slightly above "Torid (Incarnon)")
    if (wBase === cleanBase && wBase.length >= 3) {
      const score = 900 + wBase.length + (isIncarnon ? -12 : 0) + (isVariant ? -2 : 0);
      ranked.push({ weapon: w, score, matchType: 'exact_base' });
      continue;
    }

    // 3. Longest whole-phrase containment inside a Riven title (e.g. "Dual Coda Torxica Acritak" -> "Dual Coda Torxica")
    if (wn.length >= 4 && matchesWholePhrase(clean, wn)) {
      ranked.push({ weapon: w, score: 820 + wn.length * 4, matchType: 'contained' });
      continue;
    }
    if (wBase.length >= 4 && matchesWholePhrase(clean, wBase)) {
      const score = 790 + wBase.length * 4 + (isIncarnon ? -12 : 0);
      ranked.push({ weapon: w, score, matchType: 'contained' });
      continue;
    }

    // 4. OCR-confusion-normalized whole-phrase match (e.g. "Dua1 C0da T0rxica Acritak" -> "Dual Coda Torxica")
    if (wOcrBase.length >= 5 && matchesWholePhrase(cleanOcr, wOcrBase)) {
      const score = 730 + wOcrBase.length * 3 + (isIncarnon ? -12 : 0);
      ranked.push({ weapon: w, score, matchType: 'fuzzy_title' });
      continue;
    }

    // 5. Partial prefix/sub-phrase match when user enters a short weapon name (e.g. "Dual Coda" or "Bramma")
    if (clean.length >= 4 && matchesWholePhrase(wBase, clean)) {
      ranked.push({ weapon: w, score: 560 + clean.length * 2 - Math.abs(wBase.length - clean.length), matchType: 'token' });
      continue;
    }

    // 6. Fuzzy n-gram comparison against leading word windows of the title (handles 1–2 char OCR typos)
    const wWords = wBase.split(' ').filter(Boolean);
    if (wWords.length >= 1 && inputTokens.length >= wWords.length && wBase.length >= 5) {
      const prefixWindow = inputTokens.slice(0, wWords.length).join(' ');
      const sim = diceSimilarity(normalizeOcrConfusions(prefixWindow), wOcrBase);
      if (sim >= 0.80) {
        const score = 500 + Math.round(sim * 180) + wWords.length * 8 + (isIncarnon ? -12 : 0);
        ranked.push({ weapon: w, score, matchType: 'fuzzy_title' });
        continue;
      }
    }

    // 7. First distinctive token fallback (only for longer tokens >= 5 chars)
    if (inputTokens[0].length >= 5 && wWords[0] && wWords[0] === inputTokens[0]) {
      ranked.push({ weapon: w, score: 320 + inputTokens[0].length + (isIncarnon ? -10 : 0), matchType: 'token' });
    }
  }

  ranked.sort((a, b) => b.score - a.score || b.weapon.name.length - a.weapon.name.length);

  // Deduplicate by weapon id
  const seen = new Set<string>();
  return ranked.filter((item) => {
    if (seen.has(item.weapon.id)) return false;
    seen.add(item.weapon.id);
    return true;
  });
}

/**
 * Returns ranked weapon name matches for an OCR-extracted weapon/title string.
 * Longest exact/substring matches rank ahead of fuzzy and partial token matches.
 */
export function findWeaponCandidates(rawName: string, weapons: Weapon[]): Weapon[] {
  const ranked = rankWeaponCandidates(rawName, weapons);
  if (ranked.length === 0) return [];
  const top = ranked[0];
  if (top.matchType === 'exact') {
    return ranked.filter((r) => r.matchType === 'exact').map((r) => r.weapon);
  }
  const topBaseLen = stripParens(top.weapon.name).length;
  // Keep close candidates tied to the top match tier/base length (e.g. "Torid" + "Torid (Incarnon)")
  return ranked
    .filter((r) => {
      if (r.score >= top.score - 25) return true;
      const rBase = normalizeWeaponText(stripParens(r.weapon.name));
      const topBase = normalizeWeaponText(stripParens(top.weapon.name));
      return rBase === topBase && r.score >= top.score - 40;
    })
    .filter((r) => stripParens(r.weapon.name).length >= Math.min(topBaseLen, 4))
    .slice(0, 6)
    .map((r) => r.weapon);
}

/**
 * Matches an OCR-extracted weapon string against the curated weapon database.
 * Returns the top matched weapon if confident, or null if unmatched.
 */
export function matchWeaponByName(rawName: string, weapons: Weapon[]): Weapon | null {
  const ranked = rankWeaponCandidates(rawName, weapons);
  if (ranked.length === 0) return null;
  return ranked[0].weapon;
}

/**
 * Computes weapon mismatch between a Riven's recorded weapon name/ID and the target weapon being compared.
 */
export function hasWeaponMismatch(entry: ComparisonEntry, targetWeapon: Weapon): boolean {
  if (entry.riven.weaponId && entry.riven.weaponId === targetWeapon.id) return false;
  const rivenName = (entry.detectedWeaponName || entry.riven.weaponName || '').trim().toLowerCase();
  if (!rivenName) return false;
  const targetBase = targetWeapon.name.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
  const rivenBase = rivenName.replace(/\s*\([^)]*\)/g, '').trim();
  return !targetBase.includes(rivenBase) && !rivenBase.includes(targetBase);
}

/**
 * Computes exact mod differences between a reference build (e.g. Winner #1) and another build.
 */
export function computeModDiff(referenceSlots: EquippedSlot[], targetSlots: EquippedSlot[]): ModDiffResult {
  const refMods = new Set(referenceSlots.filter((s) => !s.isRiven && s.mod).map((s) => s.mod!.name));
  const tgtMods = new Set(targetSlots.filter((s) => !s.isRiven && s.mod).map((s) => s.mod!.name));

  const added: string[] = [];
  const removed: string[] = [];
  let sharedCount = 0;

  for (const name of tgtMods) {
    if (refMods.has(name)) sharedCount++;
    else added.push(name);
  }
  for (const name of refMods) {
    if (!tgtMods.has(name)) removed.push(name);
  }

  return { added, removed, sharedCount };
}

/**
 * Explains how a Riven's negative stat impacts the selected weapon.
 */
export function evaluateNegativeStatImpact(entry: ComparisonEntry, weapon: Weapon): string {
  const neg = entry.riven.negative;
  if (!neg) {
    return 'No negative stat — positive stat rolls receive a smaller multiplier (~0.99× / 0.75× vs ~1.24× / 0.94× with a curse).';
  }
  const meta = RIVEN_STAT_META[neg.stat];
  const negLabel = `${neg.value > 0 ? '-' : ''}${neg.value.toFixed(1)}% ${meta.label}`;

  if (ATTRITION_WEAPONS.has(weapon.id) && neg.stat === 'critChance') {
    return `${negLabel} is mathematically IDEAL on ${weapon.name}: lowers crit rate to supercharge 21× Attrition non-crit procs while boosting positive stats.`;
  }
  if (neg.stat === 'zoom' || neg.stat === 'recoil' || neg.stat === 'ammoMax' || neg.stat === 'slideCrit' || neg.stat === 'finisherDamage' || neg.stat === 'projectileSpeed') {
    return `${negLabel} is largely harmless/utility-only here while granting ~25% higher positive stat magnitudes.`;
  }
  if (neg.stat === 'critChance' || neg.stat === 'critDamage' || neg.stat === 'multishot' || neg.stat === 'damage' || neg.stat === 'fireRate' || neg.stat === 'attackSpeed' || neg.stat === 'statusDuration') {
    return `${negLabel} is a high-penalty negative on ${weapon.name} and directly reduces sustained DPS output.`;
  }
  if (neg.stat === 'impact' || neg.stat === 'puncture' || neg.stat === 'slash') {
    return `${negLabel} shifts status weighting toward elemental procs (can help Slash/Viral/Corrosive weighting when reducing Impact/Puncture).`;
  }
  return `${negLabel} trades slight handling/magazine uptime in exchange for stronger positive stat magnitudes.`;
}

/**
 * Ranks any number of Riven comparison entries under consistent assumptions (weapon, enemy, level, steel path, objective).
 * Each Riven stays locked in Slot 1 when supported (Exalted weapons cannot equip Rivens).
 */
export function rankComparisonEntries(
  weapon: Weapon,
  entries: ComparisonEntry[],
  enemy: Enemy,
  sim: SimulationConfig,
  objective: OptimizationObjective
): RankedComparisonRow[] {
  const canEquipRiven = weapon.category !== 'Exalted';

  const evaluated = entries.map((entry) => {
    const build = optimizeBuilds(
      weapon,
      canEquipRiven ? entry.riven : null,
      enemy,
      sim,
      objective,
      false
    )[0];
    return { entry, build };
  });

  // Sort strictly by objective score descending
  evaluated.sort(
    (a, b) => (b.build?.breakdown.objectiveScore ?? 0) - (a.build?.breakdown.objectiveScore ?? 0)
  );

  const winner = evaluated[0];
  const winnerScore = Math.max(0.0001, winner?.build?.breakdown.objectiveScore ?? 1);
  const winnerDps = Math.max(0.0001, winner?.build?.breakdown.totalEffectiveDps ?? 1);

  const originalRow = evaluated.find((r) => r.entry.isOriginal);
  const originalDps = originalRow?.build?.breakdown.totalEffectiveDps ?? null;

  return evaluated.map((row, idx) => {
    const score = row.build?.breakdown.objectiveScore ?? 0;
    const dps = row.build?.breakdown.totalEffectiveDps ?? 0;
    const scoreDeltaVsWinnerPct = idx === 0 ? 0 : ((score - winnerScore) / winnerScore) * 100;
    const dpsDeltaVsWinnerPct = idx === 0 ? 0 : ((dps - winnerDps) / winnerDps) * 100;
    const dpsDeltaVsOriginalPct =
      originalDps && originalDps > 0 && row.entry.id !== originalRow?.entry.id
        ? ((dps - originalDps) / originalDps) * 100
        : originalRow && row.entry.id === originalRow.entry.id
        ? 0
        : null;

    const modDiffVsWinner = winner?.build
      ? computeModDiff(winner.build.slots, row.build.slots)
      : { added: [], removed: [], sharedCount: 0 };

    const negativeImpactNote = evaluateNegativeStatImpact(row.entry, weapon);
    const mismatch = hasWeaponMismatch(row.entry, weapon);

    let explanation = '';
    if (idx === 0) {
      const posNames = row.entry.riven.positives.map((p) => RIVEN_STAT_META[p.stat].shortLabel).join(' / ');
      const runnerUp = evaluated[1];
      if (runnerUp) {
        const gapPct =
          runnerUp.build.breakdown.objectiveScore > 0
            ? ((score - runnerUp.build.breakdown.objectiveScore) / runnerUp.build.breakdown.objectiveScore) * 100
            : 0;
        explanation = `Best roll for ${objective.replace('_', ' ')} (+${gapPct.toFixed(1)}% score ahead of #2). Its ${posNames} stats unlock higher multiplicative scaling around your other 7 mods.`;
      } else {
        explanation = `Current top roll for ${objective.replace('_', ' ')} with ${posNames}. Add more screenshots or hypothetical rolls to compare.`;
      }
    } else {
      const gap = Math.abs(dpsDeltaVsWinnerPct);
      explanation = `Trails #1 by ${gap.toFixed(1)}% effective DPS (${row.build.formaRequired} Forma vs ${winner.build.formaRequired} Forma). ${
        modDiffVsWinner.added.length > 0
          ? `Forces different companion mods (${modDiffVsWinner.added.slice(0, 2).join(', ')}) to compensate.`
          : 'Uses the same 7 companion mods as #1.'
      }`;
    }

    return {
      entry: row.entry,
      rank: idx + 1,
      build: row.build,
      scoreDeltaVsWinnerPct,
      dpsDeltaVsWinnerPct,
      dpsDeltaVsOriginalPct,
      modDiffVsWinner,
      explanation,
      negativeImpactNote,
      weaponMismatch: mismatch,
    };
  });
}
