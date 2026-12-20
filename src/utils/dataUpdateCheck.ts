import type { DataManifest } from '../data/modsCatalog';

export const DATA_UPDATE_CHECK_STORAGE_KEY = 'wrl_last_data_update_check_v1';
export const GITHUB_ACTIONS_WORKFLOW_URL =
  'https://github.com/Shougreed/warframe-riven-lab/actions/workflows/data-update-check.yml';
export const PUBLIC_WFCD_COMMITS_URL =
  'https://api.github.com/repos/WFCD/warframe-items/commits/master';

export type UpdateCheckOutcome =
  | 'up-to-date'
  | 'update-available'
  | 'source-revision-advanced'
  | 'check-failed';

export interface StoredDataCheckResult {
  checkedAt: string;
  outcome: UpdateCheckOutcome;
  summary: string;
  remoteHash?: string;
  remoteUpdated?: string;
  remoteRevision?: string;
  errorDetail?: string;
}

export interface DataFreshnessInfo {
  label: string;
  tone: 'ok' | 'warn' | 'muted';
  ageDays: number;
}

export function computeDataFreshness(isoTimestamp: string, nowMs = Date.now()): DataFreshnessInfo {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) {
    return { label: 'Unknown age', tone: 'muted', ageDays: -1 };
  }
  const ageDays = Math.max(0, Math.floor((nowMs - parsed) / (1000 * 60 * 60 * 24)));
  if (ageDays <= 3) return { label: ageDays === 0 ? 'Fresh (today)' : `Fresh (${ageDays}d ago)`, tone: 'ok', ageDays };
  if (ageDays <= 14) return { label: `Current (${ageDays}d ago)`, tone: 'ok', ageDays };
  return { label: `Review recommended (${ageDays}d ago)`, tone: 'warn', ageDays };
}

export function loadLastDataCheck(): StoredDataCheckResult | null {
  try {
    const raw = localStorage.getItem(DATA_UPDATE_CHECK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDataCheckResult;
    if (!parsed || !parsed.checkedAt || !parsed.outcome) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLastDataCheck(result: StoredDataCheckResult): void {
  try {
    localStorage.setItem(DATA_UPDATE_CHECK_STORAGE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} from ${new URL(url, window.location.href).hostname}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Compares the currently loaded bundled manifest against:
 * 1) the latest published static `./data-manifest.json` on the host (if a newer Pages deploy exists), and
 * 2) public WFCD/warframe-items commit metadata (when reachable without CORS/rate-limit errors).
 *
 * Never falsely reports "up to date" when network, CORS, or rate limits prevent verification.
 */
export async function checkForGameDataUpdates(
  bundled: DataManifest,
  nowIso = new Date().toISOString()
): Promise<StoredDataCheckResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      checkedAt: nowIso,
      outcome: 'check-failed',
      summary: 'Offline — could not check for remote game-data updates. Bundled snapshot remains available.',
      errorDetail: 'Browser reports no network connection.',
    };
  }

  let remoteManifest: Partial<DataManifest> | null = null;
  let manifestError: string | null = null;
  try {
    const data = await fetchJsonWithTimeout('./data-manifest.json');
    if (data && typeof data === 'object' && 'contentHash' in data) {
      remoteManifest = data as Partial<DataManifest>;
    } else {
      manifestError = 'Published manifest did not include a valid SHA-256 contentHash.';
    }
  } catch (err) {
    manifestError = err instanceof Error ? err.message : 'Unable to reach published data-manifest.json.';
  }

  let remoteWfcdSha: string | null = null;
  let wfcdError: string | null = null;
  try {
    const commit = await fetchJsonWithTimeout(PUBLIC_WFCD_COMMITS_URL);
    if (commit && typeof commit === 'object' && 'sha' in commit && typeof (commit as { sha?: unknown }).sha === 'string') {
      remoteWfcdSha = (commit as { sha: string }).sha.slice(0, 12);
    } else {
      wfcdError = 'Unexpected response format from GitHub WFCD commits endpoint.';
    }
  } catch (err) {
    wfcdError = err instanceof Error ? err.message : 'Could not reach WFCD/warframe-items (CORS or rate limit).';
  }

  // Case 1: Published static manifest on this host has a newer contentHash than the cached bundle.
  if (remoteManifest?.contentHash && bundled.contentHash && remoteManifest.contentHash !== bundled.contentHash) {
    return {
      checkedAt: nowIso,
      outcome: 'update-available',
      summary: `A newer validated game-data snapshot (${remoteManifest.contentHash.slice(0, 12)}…) is live on this host. Reload the page to use it.`,
      remoteHash: remoteManifest.contentHash,
      remoteUpdated: remoteManifest.lastUpdated,
      remoteRevision: remoteWfcdSha ? `wfcd:${remoteWfcdSha}` : remoteManifest.sourceRevision,
    };
  }

  // Case 2: Both remote manifest and WFCD revision failed — never claim "up to date".
  if (!remoteManifest && !remoteWfcdSha) {
    return {
      checkedAt: nowIso,
      outcome: 'check-failed',
      summary: 'Update check could not be completed (network, CORS, or rate limit). Your bundled data is unchanged.',
      errorDetail: [manifestError, wfcdError].filter(Boolean).join(' · '),
    };
  }

  // Case 3: We reached WFCD upstream revision and it differs from our recorded revision.
  if (remoteWfcdSha) {
    const remoteRev = `wfcd:${remoteWfcdSha}`;
    if (!bundled.sourceRevision || bundled.sourceRevision === 'baseline-wfcd-u45') {
      return {
        checkedAt: nowIso,
        outcome: 'source-revision-advanced',
        summary: `Reached live WFCD revision (${remoteRev}). Run the GitHub Actions update workflow to compare against this baseline snapshot.`,
        remoteHash: remoteManifest?.contentHash,
        remoteUpdated: remoteManifest?.lastUpdated,
        remoteRevision: remoteRev,
      };
    }
    if (bundled.sourceRevision.startsWith('wfcd:') && bundled.sourceRevision !== remoteRev) {
      return {
        checkedAt: nowIso,
        outcome: 'source-revision-advanced',
        summary: `Upstream WFCD/warframe-items advanced to ${remoteRev} (bundled: ${bundled.sourceRevision}). Run the automated workflow to inspect and validate changes.`,
        remoteHash: remoteManifest?.contentHash,
        remoteUpdated: remoteManifest?.lastUpdated,
        remoteRevision: remoteRev,
      };
    }
  }

  // Case 4: Host manifest matched AND (either WFCD matched or only host manifest could be verified).
  if (remoteManifest?.contentHash && remoteManifest.contentHash === bundled.contentHash && wfcdError) {
    return {
      checkedAt: nowIso,
      outcome: 'up-to-date',
      summary: 'Matches the latest deployed snapshot on this host. (Could not verify upstream WFCD commit due to rate limit or CORS.)',
      remoteHash: remoteManifest.contentHash,
      remoteUpdated: remoteManifest.lastUpdated,
      errorDetail: wfcdError,
    };
  }

  return {
    checkedAt: nowIso,
    outcome: 'up-to-date',
    summary: 'Your bundled game data matches the latest verified snapshot and upstream revision.',
    remoteHash: remoteManifest?.contentHash,
    remoteUpdated: remoteManifest?.lastUpdated,
    remoteRevision: remoteWfcdSha ? `wfcd:${remoteWfcdSha}` : bundled.sourceRevision,
  };
}
