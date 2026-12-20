import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  History,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import { MODS_DATABASE } from '../data/mods';
import { DATA_MANIFEST, FULL_MODS_CATALOG, UPDATE_HISTORY } from '../data/modsCatalog';
import type { ComparisonEntry, DataSourceStatus, Riven, SavedBuild } from '../types/warframe';
import {
  applyImportedLibrary,
  clearAllLocalData,
  downloadLibraryBackup,
  parseAndValidateLibraryBackup,
} from '../utils/storage';
import {
  GITHUB_ACTIONS_WORKFLOW_URL,
  checkForGameDataUpdates,
  computeDataFreshness,
  loadLastDataCheck,
  saveLastDataCheck,
  type StoredDataCheckResult,
} from '../utils/dataUpdateCheck';
import { DonateButton } from './DonateButton';

export function SettingsView({
  dataStatus,
  savedBuildCount,
  favoriteWeaponCount,
  favoriteRivenCount,
  comparisonEntryCount,
  onRestoreLibrary,
  onClearLocal,
}: {
  dataStatus: DataSourceStatus;
  savedBuildCount: number;
  favoriteWeaponCount: number;
  favoriteRivenCount: number;
  comparisonEntryCount: number;
  onRestoreLibrary: (restored: {
    savedBuilds: SavedBuild[];
    favoriteWeapons: string[];
    favoriteRivens: Riven[];
    comparisonEntries: ComparisonEntry[];
  }) => void;
  onClearLocal: () => void;
}) {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [showUpdateHistory, setShowUpdateHistory] = useState(false);
  const [lastCheck, setLastCheck] = useState<StoredDataCheckResult | null>(() => loadLastDataCheck());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const freshness = useMemo(() => computeDataFreshness(DATA_MANIFEST.lastUpdated), []);

  const handleCheckForUpdates = async () => {
    setCheckingUpdates(true);
    try {
      const result = await checkForGameDataUpdates(DATA_MANIFEST);
      setLastCheck(result);
      saveLastDataCheck(result);
    } finally {
      setCheckingUpdates(false);
    }
  };

  const localAudit = useMemo(() => {
    const verifiedArt = MODS_DATABASE.filter((m) => m.imageVerified).length;
    const patchNotesMods = MODS_DATABASE.filter((m) => m.introducedUpdate === '45.0.0').length;
    const renamedAliases = MODS_DATABASE.filter((m) => Array.isArray(m.aliases) && m.aliases.length > 0).length;
    const unverifiedFields = MODS_DATABASE.filter((m) => m.verificationStatus === 'unverified-fields').length;
    return { verifiedArt, patchNotesMods, renamedAliases, unverifiedFields };
  }, []);

  const handleImportFile = async (file: File) => {
    setMessage(null);
    try {
      const text = await file.text();
      const parsed = parseAndValidateLibraryBackup(text);
      if (!parsed.ok) {
        setMessage({ type: 'error', text: parsed.error || 'Could not import backup file.' });
        return;
      }
      const applied = applyImportedLibrary(
        {
          savedBuilds: parsed.savedBuilds ?? [],
          favoriteWeapons: parsed.favoriteWeapons ?? [],
          favoriteRivens: parsed.favoriteRivens ?? [],
          comparisonEntries: parsed.comparisonEntries ?? [],
        },
        importMode
      );
      onRestoreLibrary(applied);
      setMessage({
        type: 'ok',
        text: `Backup ${importMode === 'merge' ? 'merged' : 'restored'}: ${applied.savedBuilds.length} builds, ${applied.favoriteWeapons.length} favorite weapons, ${applied.favoriteRivens.length} favorite Rivens, ${applied.comparisonEntries.length} comparison entries.`,
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to read backup JSON file.',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-[#1e2631] pb-4">
        <h1 className="font-display text-3xl font-bold tracking-wide text-[#eaeff4]">
          Settings, Backup & Data Sources
        </h1>
        <p className="text-sm text-[#8c9aab] mt-1">
          Static GitHub Edition — 100% client-side, free, no API keys, no remote servers, and full local backup/restore.
        </p>
      </div>

      {/* Privacy & Architecture */}
      <section className="arsenal-panel rounded-[2px] p-5 space-y-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#74bf8c] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#eaeff4]">
              Private, Client-Side Only
            </h2>
            <p className="text-xs text-[#9eacbc] leading-relaxed">
              Your Riven screenshots, builds, favorites, and comparisons never leave your browser. Screenshot scanning runs locally using Tesseract.js (on your first scan, the open-source engine and English model ~10–15 MB are fetched from jsDelivr CDN and cached in your browser). No accounts, subscriptions, API keys, or backend servers are required.
            </p>
          </div>
        </div>
      </section>

      {/* Local Backup Export / Import */}
      <section className="arsenal-panel rounded-[2px] p-5 space-y-4">
        <div className="border-b border-[#1e2631] pb-3">
          <h2 className="font-display text-xl font-semibold text-[#eaeff4]">
            Local Library Backup & Restore
          </h2>
          <p className="text-xs text-[#8c9aab] mt-0.5">
            Everything persists in browser <code className="font-mono text-[#cbd4de]">localStorage</code>. Export a JSON backup anytime to move your builds and Riven comparisons across browsers or devices.
          </p>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-[#0a0d12] border border-[#222b37] rounded-[2px] p-3">
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Saved Builds</dt>
            <dd className="font-mono text-base font-semibold text-[#e2e8ee] tabular-nums">{savedBuildCount}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Fav Weapons</dt>
            <dd className="font-mono text-base font-semibold text-[#cfb376] tabular-nums">{favoriteWeaponCount}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Fav Rivens</dt>
            <dd className="font-mono text-base font-semibold text-[#bea3d8] tabular-nums">{favoriteRivenCount}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Comparisons</dt>
            <dd className="font-mono text-base font-semibold text-[#8ab8c9] tabular-nums">{comparisonEntryCount}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              downloadLibraryBackup();
              setMessage({ type: 'ok', text: 'Downloaded Warframe Riven Lab JSON backup.' });
            }}
            className="wf-btn wf-btn-primary h-9 px-4"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Library Backup (JSON)
          </button>

          <select
            aria-label="Import mode"
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="wf-input h-9 px-3 text-xs"
          >
            <option value="merge">Import Mode: Merge</option>
            <option value="replace">Import Mode: Replace</option>
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImportFile(file);
              e.currentTarget.value = '';
            }}
            className="sr-only"
            aria-label="Import backup JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="wf-btn wf-btn-secondary h-9 px-4"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import Backup (JSON)
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1.5 sm:ml-auto">
              <span className="text-xs text-[#dda2a9]">Clear all local data?</span>
              <button
                type="button"
                onClick={() => {
                  clearAllLocalData();
                  onClearLocal();
                  setConfirmClear(false);
                  setMessage({ type: 'ok', text: 'Cleared all locally saved builds, favorites, and comparisons.' });
                }}
                className="wf-btn wf-btn-danger h-9 px-3"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="wf-btn wf-btn-ghost h-9 px-2.5"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="wf-btn wf-btn-danger h-9 px-3.5 sm:ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Saved Library
            </button>
          )}
        </div>

        {message && (
          <div
            className={`p-3 rounded-[2px] border text-xs flex items-start gap-2 ${
              message.type === 'ok'
                ? 'bg-[#0e2017] border-[#2f5e41] text-[#bfe3cb]'
                : 'bg-[#241215] border-[#6b393f] text-[#edc3c7]'
            }`}
          >
            {message.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#74bf8c]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#d99aa1]" aria-hidden="true" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </section>

      {/* Game Data Updates Panel */}
      <section className="arsenal-panel rounded-[2px] p-5 space-y-4">
        <div className="border-b border-[#1e2631] pb-3 flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold text-[#eaeff4]">
              Game Data Updates
            </h2>
            <p className="text-xs text-[#8c9aab] mt-0.5">
              Bundled Warframe catalogs refresh automatically via daily GitHub Actions, validated before publishing. Visitors never need a GitHub account or API key.
            </p>
          </div>
          <div className="shrink-0 text-left sm:text-right text-[11px] font-mono">
            <div
              className={
                DATA_MANIFEST.validationStatus === 'failed'
                  ? 'text-[#d99aa1]'
                  : DATA_MANIFEST.validationStatus === 'warning'
                    ? 'text-[#d9bd78]'
                    : 'text-[#74bf8c]'
              }
            >
              {DATA_MANIFEST.validationStatus === 'failed'
                ? 'Validation Failed'
                : DATA_MANIFEST.validationStatus === 'warning'
                  ? 'Validation Warning'
                  : 'Validation Passed'}
            </div>
            <div
              className={
                freshness.tone === 'warn' ? 'text-[#d9bd78]' : 'text-[#8c9aab]'
              }
            >
              {freshness.label}
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs bg-[#0a0d12] border border-[#222b37] rounded-[2px] p-3.5">
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Dataset Version</dt>
            <dd className="font-medium text-[#e2e8ee] mt-0.5">{DATA_MANIFEST.datasetVersion}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Last Successful Update</dt>
            <dd className="font-mono tabular-nums text-[#cbd4de] mt-0.5">
              {new Date(DATA_MANIFEST.lastUpdated).toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Last Checked</dt>
            <dd className="font-mono tabular-nums text-[#cbd4de] mt-0.5">
              {lastCheck?.checkedAt
                ? new Date(lastCheck.checkedAt).toLocaleString()
                : DATA_MANIFEST.lastChecked
                  ? new Date(DATA_MANIFEST.lastChecked).toLocaleString()
                  : 'Not checked in this browser'}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Source Revision & Hash</dt>
            <dd className="font-mono text-[#8ab8c9] mt-0.5 break-all">
              {DATA_MANIFEST.sourceRevision || 'baseline'} · {DATA_MANIFEST.contentHash ? `${DATA_MANIFEST.contentHash.slice(0, 12)}…` : 'unhashed'}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Searchable Weapons / Mods</dt>
            <dd className="font-mono tabular-nums text-[#e2e8ee] mt-0.5">
              {dataStatus.weaponCount} weapons · {FULL_MODS_CATALOG.length.toLocaleString()} mods ({dataStatus.enemyCount} enemies)
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase text-[#8c9aab]">Calculator-Supported Mods</dt>
            <dd className="font-mono tabular-nums text-[#74bf8c] mt-0.5">
              {MODS_DATABASE.length} calculated · {(FULL_MODS_CATALOG.length - MODS_DATABASE.length).toLocaleString()} catalog-only
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-[#0a0d12] border border-[#222b37] rounded-[2px] p-3">
          <div>
            <div className="text-[10px] uppercase text-[#8c9aab]">Added</div>
            <div className="font-mono text-base font-semibold text-[#74bf8c] tabular-nums">
              {DATA_MANIFEST.lastDiffSummary?.added ?? 0}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-[#8c9aab]">Modified</div>
            <div className="font-mono text-base font-semibold text-[#8ab8c9] tabular-nums">
              {DATA_MANIFEST.lastDiffSummary?.modified ?? 0}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-[#8c9aab]">Renamed</div>
            <div className="font-mono text-base font-semibold text-[#cfb376] tabular-nums">
              {DATA_MANIFEST.lastDiffSummary?.renamed ?? 0}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-[#8c9aab]">Removed</div>
            <div className="font-mono text-base font-semibold text-[#cbd4de] tabular-nums">
              {DATA_MANIFEST.lastDiffSummary?.removed ?? 0}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCheckForUpdates}
            disabled={checkingUpdates}
            className="wf-btn wf-btn-primary h-9 px-4"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {checkingUpdates ? 'Checking…' : 'Check for Updates'}
          </button>

          <button
            type="button"
            onClick={() => setShowUpdateHistory((prev) => !prev)}
            className="wf-btn wf-btn-secondary h-9 px-4"
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            {showUpdateHistory ? 'Hide Update History' : `View Update History (${UPDATE_HISTORY.length})`}
          </button>

          <a
            href={GITHUB_ACTIONS_WORKFLOW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="wf-btn wf-btn-ghost h-9 px-3 sm:ml-auto"
          >
            GitHub Actions Workflow
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>

        {lastCheck && (
          <div
            className={`p-3 rounded-[2px] border text-xs flex items-start gap-2 ${
              lastCheck.outcome === 'check-failed'
                ? 'bg-[#241215] border-[#6b393f] text-[#edc3c7]'
                : lastCheck.outcome === 'update-available' || lastCheck.outcome === 'source-revision-advanced'
                  ? 'bg-[#201a0e] border-[#6e5826] text-[#ead7a1]'
                  : 'bg-[#0e2017] border-[#2f5e41] text-[#bfe3cb]'
            }`}
          >
            {lastCheck.outcome === 'up-to-date' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#74bf8c]" aria-hidden="true" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  lastCheck.outcome === 'check-failed' ? 'text-[#d99aa1]' : 'text-[#d9bd78]'
                }`}
                aria-hidden="true"
              />
            )}
            <div className="space-y-1 min-w-0">
              <div className="font-medium">{lastCheck.summary}</div>
              {lastCheck.errorDetail && (
                <div className="text-[11px] opacity-85 font-mono break-words">{lastCheck.errorDetail}</div>
              )}
            </div>
          </div>
        )}

        {showUpdateHistory && (
          <div className="bg-[#0a0d12] border border-[#222b37] rounded-[2px] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#1e2631] pb-2">
              <h3 className="text-xs font-semibold text-[#e2e8ee]">Recorded Dataset Update History</h3>
              <span className="text-[10px] font-mono text-[#8c9aab]">Last {UPDATE_HISTORY.length} snapshot(s)</span>
            </div>
            <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {UPDATE_HISTORY.map((entry, idx) => (
                <li key={`${entry.contentHash}-${idx}`} className="border-b border-[#19202a] last:border-b-0 pb-2 last:pb-0 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[#e2e8ee]">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                    <span className="font-mono text-[10px] text-[#8ab8c9]">
                      {entry.sourceRevision || 'baseline'} · #{entry.contentHash}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9eacbc] font-mono tabular-nums">
                    {entry.modCatalogCount} catalog mods · {entry.curatedModCount} calculated · {entry.weaponCount} weapons · +{entry.added} / ~{entry.modified} / ⇄{entry.renamed} / -{entry.removed}
                  </div>
                  {entry.note && <div className="text-[11px] text-[#8c9aab]">{entry.note}</div>}
                  {entry.sampleAdded && entry.sampleAdded.length > 0 && (
                    <div className="text-[11px] text-[#a6b4c3]">
                      New: {entry.sampleAdded.map((m) => `${m.name} (${m.supportStatus})`).join(', ')}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="bg-[#0a0d12] border border-[#222b37] rounded-[2px] p-3 text-[11px] text-[#9eacbc] leading-relaxed space-y-1">
          <div className="font-semibold text-[#e2e8ee]">How Automated Updates Work (Static Site Note)</div>
          <p>
            Because this app is a static GitHub Pages site with no backend, clicking <strong className="text-[#e2e8ee]">Check for Updates</strong> compares your cached bundle against the latest published manifest and public WFCD commit metadata. It cannot write files to GitHub directly. Repository maintainers trigger updates manually from <strong className="text-[#e2e8ee]">GitHub Actions → Automated Warframe Game Data Update → Run workflow</strong> (or let the daily schedule run automatically). Newly discovered mods stay clearly labeled <span className="font-mono text-[#a39475]">Catalog only</span> until damage-engine formulas are added and tested.
          </p>
        </div>

        <div className="text-[11px] font-mono tabular-nums text-[#8c9aab]">
          Curated audit breakdown: {localAudit.verifiedArt} verified art · {localAudit.patchNotesMods} Update 45 · {localAudit.renamedAliases} alias-linked · {localAudit.unverifiedFields} partial fields
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#e2e8ee]">Sources & Attribution</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DATA_MANIFEST.sources.map((src) => (
              <div key={src.name} className="bg-[#0a0d12] border border-[#222b37] rounded-[2px] p-3 space-y-1.5 min-w-0 overflow-hidden">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#8ab8c9] hover:text-[#e2e8ee] flex items-center gap-1 max-w-full min-w-0"
                >
                  <span className="truncate min-w-0">{src.name}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
                <div className="text-[10px] font-mono text-[#cfb376]">{src.license}</div>
                <div className="text-[11px] text-[#9eacbc] leading-snug">{src.provides}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-[#e2e8ee]">Known Limitations</h3>
          <ul className="list-disc pl-5 space-y-1 text-[11px] text-[#9eacbc] leading-relaxed">
            {DATA_MANIFEST.limitations.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* About & Optional Support */}
      <section className="arsenal-panel rounded-[2px] p-5 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#eaeff4]">
          About & Optional Support
        </h2>
        <p className="text-xs text-[#9eacbc] leading-relaxed">
          Warframe Riven Lab is free and open-source with zero paywalls, ads, or accounts. If the optimizer or Riven roll comparator saves you Kuva and time, optional support on Ko-fi helps keep updates and maintenance going.
        </p>
        <div className="pt-1 flex flex-wrap items-center gap-3">
          <DonateButton variant="full" />
          <span className="text-[11px] text-[#8c9aab]">Completely optional — every feature is free forever.</span>
        </div>
      </section>
    </div>
  );
}
