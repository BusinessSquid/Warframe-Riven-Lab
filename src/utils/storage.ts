import type { ComparisonEntry, ModUpdateReport, Riven, SavedBuild } from '../types/warframe';
import { migrateSavedBuildMods } from '../data/modAliases';

const KEYS = {
  SAVED_BUILDS: 'wrl_saved_builds_v1',
  FAV_WEAPONS: 'wrl_fav_weapons_v1',
  FAV_RIVENS: 'wrl_fav_rivens_v1',
  COMPARISON_RIVENS: 'wrl_comparison_rivens_v1',
  COMPARISON_ENTRIES: 'wrl_comparison_entries_v2',
  UPDATE_REPORT: 'wrl_update_report_v1',
  LAST_SESSION: 'wrl_last_session_v1',
};

export interface LastSessionSnapshot {
  weaponId: string;
  weaponName: string;
  riven: Riven | null;
  objective: string;
  updatedAt: number;
}

export function loadLastSession(): LastSessionSnapshot | null {
  const s = safeRead<LastSessionSnapshot | null>(KEYS.LAST_SESSION, null);
  if (!s || typeof s.weaponId !== 'string' || !s.weaponName) return null;
  return s;
}

export function saveLastSession(snapshot: LastSessionSnapshot): void {
  safeWrite(KEYS.LAST_SESSION, snapshot);
}

export function clearLastSession(): void {
  try {
    window.localStorage.removeItem(KEYS.LAST_SESSION);
  } catch {
    // Ignore
  }
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedBuilds(): SavedBuild[] {
  const raw = safeRead<SavedBuild[]>(KEYS.SAVED_BUILDS, []);
  return raw.map((b) => migrateSavedBuildMods(b));
}

export function saveBuildsList(builds: SavedBuild[]): void {
  safeWrite(KEYS.SAVED_BUILDS, builds);
}

export function loadFavoriteWeapons(): string[] {
  return safeRead<string[]>(KEYS.FAV_WEAPONS, []);
}

export function saveFavoriteWeapons(ids: string[]): void {
  safeWrite(KEYS.FAV_WEAPONS, ids);
}

export function loadFavoriteRivens(): Riven[] {
  return safeRead<Riven[]>(KEYS.FAV_RIVENS, []);
}

export function saveFavoriteRivens(rivens: Riven[]): void {
  safeWrite(KEYS.FAV_RIVENS, rivens);
}

export function loadComparisonRivens(): Riven[] {
  return safeRead<Riven[]>(KEYS.COMPARISON_RIVENS, []);
}

export function saveComparisonRivens(rivens: Riven[]): void {
  safeWrite(KEYS.COMPARISON_RIVENS, rivens);
}

/**
 * Persists unlimited Riven comparison entries across routes & reloads.
 * Uses compact thumbnails first; if browser quota is tight, drops embedded base64 data
 * while strictly preserving every entry's parsed stats, labels, OCR status, and verification state.
 */
export function loadComparisonEntries(): ComparisonEntry[] {
  const entries = safeRead<ComparisonEntry[]>(KEYS.COMPARISON_ENTRIES, []);
  if (entries.length > 0) {
    return entries.map((e) => ({
      ...e,
      // Reset stale in-flight scanning state across page reloads
      ocrStatus: e.ocrStatus === 'scanning' ? 'error' : e.ocrStatus,
      ocrError: e.ocrStatus === 'scanning' ? 'Scan interrupted by reload. Click Retry OCR to scan again.' : e.ocrError,
    }));
  }

  // Seamless one-time migration from legacy v1 Riven list
  const legacy = loadComparisonRivens();
  if (legacy.length > 0) {
    return legacy.map((r, i) => ({
      id: `cmp-migrated-${r.id}`,
      label: r.label || r.rivenName || `Roll ${i + 1}`,
      isOriginal: i === 0,
      sourceType: r.source === 'ocr' ? 'screenshot' : r.source === 'hypothetical' ? 'hypothetical' : r.source === 'preset' ? 'preset' : 'manual',
      riven: r,
      ocrStatus: r.confirmed ? 'verified' : 'needs_review',
      createdAt: r.createdAt ?? Date.now() - (legacy.length - i) * 1000,
      updatedAt: Date.now(),
    }));
  }
  return [];
}

export function saveComparisonEntries(entries: ComparisonEntry[]): void {
  // Prefer storing compact thumbnails for persistence so many screenshots fit in localStorage
  const compact: ComparisonEntry[] = entries.map((e) => ({
    ...e,
    screenshotDataUrl: e.thumbnailDataUrl ?? (e.screenshotDataUrl && e.screenshotDataUrl.length < 180_000 ? e.screenshotDataUrl : undefined),
  }));

  if (safeWrite(KEYS.COMPARISON_ENTRIES, compact)) return;

  // Fallback if quota exceeded: keep all stats/metadata intact without heavy image payloads
  const statsOnly: ComparisonEntry[] = entries.map((e) => ({
    ...e,
    screenshotDataUrl: undefined,
    thumbnailDataUrl: undefined,
  }));
  safeWrite(KEYS.COMPARISON_ENTRIES, statsOnly);
}

export function loadUpdateReport(): ModUpdateReport | undefined {
  return safeRead<ModUpdateReport | undefined>(KEYS.UPDATE_REPORT, undefined);
}

export function saveUpdateReport(report: ModUpdateReport): void {
  safeWrite(KEYS.UPDATE_REPORT, report);
}

export function clearAllLocalData(): void {
  try {
    Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export interface LibraryBackup {
  app: 'Warframe Riven Lab';
  schemaVersion: 1;
  exportedAt: string;
  savedBuilds: SavedBuild[];
  favoriteWeapons: string[];
  favoriteRivens: Riven[];
  comparisonEntries: ComparisonEntry[];
}

export function exportUserLibrary(): LibraryBackup {
  // Strip large original screenshot blobs from exported JSON only when oversized;
  // keep compact thumbnails and all parsed stats, labels, and verification states.
  const entries = loadComparisonEntries().map((e) => ({
    ...e,
    screenshotDataUrl: e.thumbnailDataUrl ?? (e.screenshotDataUrl && e.screenshotDataUrl.length < 180_000 ? e.screenshotDataUrl : undefined),
  }));

  return {
    app: 'Warframe Riven Lab',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    savedBuilds: loadSavedBuilds(),
    favoriteWeapons: loadFavoriteWeapons(),
    favoriteRivens: loadFavoriteRivens(),
    comparisonEntries: entries,
  };
}

export function downloadLibraryBackup(): void {
  const backup = exportUserLibrary();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  link.download = `warframe-riven-lab-backup-${dateTag}.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export interface ImportLibraryResult {
  ok: boolean;
  error?: string;
  savedBuilds?: SavedBuild[];
  favoriteWeapons?: string[];
  favoriteRivens?: Riven[];
  comparisonEntries?: ComparisonEntry[];
}

export function parseAndValidateLibraryBackup(rawJson: string): ImportLibraryResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Choose a Warframe Riven Lab backup JSON exported from this app.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const savedBuilds = Array.isArray(obj.savedBuilds)
    ? (obj.savedBuilds as SavedBuild[])
        .filter((b) => b && typeof b.id === 'string' && typeof b.weaponId === 'string' && Array.isArray(b.modIds))
        .map((b) => migrateSavedBuildMods(b))
    : [];
  const favoriteWeapons = Array.isArray(obj.favoriteWeapons)
    ? (obj.favoriteWeapons as unknown[]).filter((id): id is string => typeof id === 'string')
    : [];
  const favoriteRivens = Array.isArray(obj.favoriteRivens)
    ? (obj.favoriteRivens as Riven[]).filter(
        (r) => r && typeof r.id === 'string' && typeof r.weaponId === 'string' && Array.isArray(r.positives)
      )
    : [];
  const comparisonEntries = Array.isArray(obj.comparisonEntries)
    ? (obj.comparisonEntries as ComparisonEntry[]).filter(
        (e) => e && typeof e.id === 'string' && e.riven && typeof e.riven.weaponId === 'string'
      )
    : [];

  if (
    !Array.isArray(obj.savedBuilds) &&
    !Array.isArray(obj.favoriteWeapons) &&
    !Array.isArray(obj.favoriteRivens) &&
    !Array.isArray(obj.comparisonEntries)
  ) {
    return { ok: false, error: 'This JSON file does not contain any Warframe Riven Lab library arrays.' };
  }

  return {
    ok: true,
    savedBuilds,
    favoriteWeapons,
    favoriteRivens,
    comparisonEntries,
  };
}

export function applyImportedLibrary(
  data: Required<Pick<ImportLibraryResult, 'savedBuilds' | 'favoriteWeapons' | 'favoriteRivens' | 'comparisonEntries'>>,
  mode: 'merge' | 'replace'
): {
  savedBuilds: SavedBuild[];
  favoriteWeapons: string[];
  favoriteRivens: Riven[];
  comparisonEntries: ComparisonEntry[];
} {
  const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of existing) map.set(item.id, item);
    for (const item of incoming) map.set(item.id, item);
    return Array.from(map.values());
  };

  const nextBuilds = mode === 'replace' ? data.savedBuilds : mergeById(loadSavedBuilds(), data.savedBuilds);
  const nextFavWeapons =
    mode === 'replace'
      ? Array.from(new Set(data.favoriteWeapons))
      : Array.from(new Set([...loadFavoriteWeapons(), ...data.favoriteWeapons]));
  const nextFavRivens = mode === 'replace' ? data.favoriteRivens : mergeById(loadFavoriteRivens(), data.favoriteRivens);
  const nextComparisons =
    mode === 'replace' ? data.comparisonEntries : mergeById(loadComparisonEntries(), data.comparisonEntries);

  saveBuildsList(nextBuilds);
  saveFavoriteWeapons(nextFavWeapons);
  saveFavoriteRivens(nextFavRivens);
  saveComparisonEntries(nextComparisons);

  return {
    savedBuilds: nextBuilds,
    favoriteWeapons: nextFavWeapons,
    favoriteRivens: nextFavRivens,
    comparisonEntries: nextComparisons,
  };
}

