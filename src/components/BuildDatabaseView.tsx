import { useMemo, useState } from 'react';
import { Copy, Download, Edit2, Heart, Search, Trash2, Check, X } from 'lucide-react';
import { getModById } from '../data/mods';
import { formatRivenStat } from '../data/rivenPools';
import type { Riven, SavedBuild, Weapon } from '../types/warframe';
import { downloadLibraryBackup } from '../utils/storage';
import { ModArtwork } from './ModArtwork';
import { ModTooltipTrigger } from './ModTooltip';
import { formatCompactNumber } from './WeaponOptimizerView';

function exportSingleSavedBuild(build: SavedBuild): void {
  const blob = new Blob([JSON.stringify({ app: 'Warframe Riven Lab', type: 'saved-build', exportedAt: new Date().toISOString(), build }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${build.weaponId}-saved-build.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function BuildDatabaseView({
  savedBuilds,
  favoriteWeapons,
  favoriteRivens,
  weapons,
  onLoadBuild,
  onRenameBuild,
  onDuplicateBuild,
  onDeleteBuild,
  onSelectWeapon,
  onLoadRiven,
  onDeleteFavoriteRiven,
}: {
  savedBuilds: SavedBuild[];
  favoriteWeapons: string[];
  favoriteRivens: Riven[];
  weapons: Weapon[];
  onLoadBuild: (build: SavedBuild) => void;
  onRenameBuild: (id: string, title: string) => void;
  onDuplicateBuild: (build: SavedBuild) => void;
  onDeleteBuild: (id: string) => void;
  onSelectWeapon: (id: string) => void;
  onLoadRiven: (riven: Riven) => void;
  onDeleteFavoriteRiven: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [confirmDeleteRivenId, setConfirmDeleteRivenId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filteredBuilds = useMemo(() => {
    if (!q) return savedBuilds;
    return savedBuilds.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.weaponName.toLowerCase().includes(q) ||
        b.objective.toLowerCase().includes(q)
    );
  }, [savedBuilds, q]);

  const userBuilds = filteredBuilds.filter((b) => b.isUserCreated);
  const autoBuilds = filteredBuilds.filter((b) => !b.isUserCreated);
  const favWeaponObjects = favoriteWeapons
    .map((id) => weapons.find((w) => w.id === id))
    .filter(Boolean) as Weapon[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222831] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#e5e9ee]">
            Saved Builds
          </h1>
          <p className="text-sm text-[#939eac] mt-1">
            Stored locally in your browser. Changes persist across reloads and updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#687382] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved builds..."
              aria-label="Search saved builds"
              className="wf-input h-9 pl-8 pr-3 w-56 max-w-full text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => downloadLibraryBackup()}
            className="wf-btn wf-btn-secondary h-9 px-3"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export All
          </button>
        </div>
      </div>

      {/* Favorite Weapons */}
      <section className="space-y-2.5 border-b border-[#222831] pb-5">
        <h2 className="font-display text-lg font-semibold text-[#e5e9ee] flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#b59b63] fill-[#b59b63]" aria-hidden="true" />
          Favorite Weapons ({favWeaponObjects.length})
        </h2>
        {favWeaponObjects.length === 0 ? (
          <p className="text-xs text-[#939eac]">Select the heart icon next to any weapon in Riven Lab to pin it here.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {favWeaponObjects.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onSelectWeapon(w.id)}
                className="wf-tab px-3 py-1.5 text-xs text-[#e5e9ee]"
              >
                <span className="font-medium">{w.name}</span>
                <span className="ml-2 font-mono text-[11px] text-[#939eac]">{w.disposition.toFixed(2)}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Saved Builds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BuildListSection
          title={`Edited Builds (${userBuilds.length})`}
          emptyMessage={q ? 'No edited builds match your search.' : 'Save a customized build from the Optimizer to keep it here.'}
          builds={userBuilds}
          onLoad={onLoadBuild}
          onRename={onRenameBuild}
          onDuplicate={onDuplicateBuild}
          onDelete={onDeleteBuild}
        />
        <BuildListSection
          title={`Optimizer Snapshots (${autoBuilds.length})`}
          emptyMessage={q ? 'No optimizer snapshots match your search.' : 'Click Save on any build in the Optimizer to create a snapshot.'}
          builds={autoBuilds}
          onLoad={onLoadBuild}
          onRename={onRenameBuild}
          onDuplicate={onDuplicateBuild}
          onDelete={onDeleteBuild}
        />
      </div>

      {/* Favorite Rivens */}
      <section className="space-y-3 border-t border-[#222831] pt-5">
        <h2 className="font-display text-lg font-semibold text-[#e5e9ee]">
          Saved Rivens ({favoriteRivens.length})
        </h2>
        {favoriteRivens.length === 0 ? (
          <p className="text-xs text-[#939eac]">
            Save scanned or manual Rivens from Riven Lab → Scan Riven to reuse them later.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {favoriteRivens.map((r) => {
              const confirming = confirmDeleteRivenId === r.id;
              return (
                <div key={r.id} className="arsenal-panel rounded p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-[#e5e9ee] truncate">
                        {r.rivenName ?? r.weaponName}
                      </div>
                      <div className="text-[11px] text-[#bfa7d8]">{r.weaponName}</div>
                    </div>
                    {confirming ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteFavoriteRiven(r.id);
                            setConfirmDeleteRivenId(null);
                          }}
                          className="wf-btn wf-btn-danger h-7 px-2 text-[11px]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRivenId(null)}
                          className="wf-btn wf-btn-ghost h-7 px-1.5 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteRivenId(r.id)}
                        aria-label={`Delete saved Riven ${r.rivenName ?? r.weaponName}`}
                        className="wf-btn wf-btn-ghost p-1.5 text-[#939eac] hover:text-[#dda2a9]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-[11px] tabular-nums space-y-0.5 text-[#d8e0e8]">
                    {r.positives.map((p, i) => (
                      <div key={i}>{formatRivenStat(p)}</div>
                    ))}
                    {r.negative && <div className="text-[#dda2a9]">{formatRivenStat(r.negative)}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadRiven(r)}
                    className="wf-btn wf-btn-secondary w-full h-8"
                  >
                    Open in Optimizer
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function BuildListSection({
  title,
  emptyMessage,
  builds,
  onLoad,
  onRename,
  onDuplicate,
  onDelete,
}: {
  title: string;
  emptyMessage: string;
  builds: SavedBuild[];
  onLoad: (b: SavedBuild) => void;
  onRename: (id: string, title: string) => void;
  onDuplicate: (b: SavedBuild) => void;
  onDelete: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) onRename(id, trimmed);
    setEditingId(null);
  };

  return (
    <section className="arsenal-panel rounded p-4 space-y-3">
      <h2 className="font-display text-lg font-semibold text-[#e5e9ee]">{title}</h2>
      {builds.length === 0 ? (
        <p className="text-xs text-[#939eac] py-3">{emptyMessage}</p>
      ) : (
        <div className="divide-y divide-[#222831]">
          {builds.map((b) => {
            const isEditing = editingId === b.id;
            const isConfirmingDelete = confirmDeleteId === b.id;
            return (
              <div key={b.id} className="py-3 space-y-2 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(b.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          aria-label="Rename saved build"
                          className="wf-input h-7 px-2 text-xs flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(b.id)}
                          aria-label="Save new build name"
                          className="wf-btn wf-btn-primary h-7 px-2"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="wf-btn wf-btn-ghost h-7 px-2"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="text-sm font-medium text-[#e5e9ee] truncate">{b.title}</div>
                        <div className="text-[11px] font-mono tabular-nums text-[#939eac] mt-0.5">
                          {b.weaponName} · {b.objective.replace('_', ' ')} · {formatCompactNumber(b.totalDps)} DPS · {b.formaRequired} Forma
                        </div>
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(b.id);
                              setConfirmDeleteId(null);
                            }}
                            className="wf-btn wf-btn-danger h-7 px-2.5 text-[11px]"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="wf-btn wf-btn-ghost h-7 px-2 text-[11px]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onLoad(b)}
                            className="wf-btn wf-btn-secondary h-7 px-2.5"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(b.id);
                              setDraftTitle(b.title);
                            }}
                            aria-label={`Rename build ${b.title}`}
                            title="Rename build"
                            className="wf-btn wf-btn-ghost p-1.5"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicate(b)}
                            aria-label={`Duplicate build ${b.title}`}
                            title="Duplicate build"
                            className="wf-btn wf-btn-ghost p-1.5"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => exportSingleSavedBuild(b)}
                            aria-label={`Export build ${b.title} as JSON`}
                            title="Export JSON"
                            className="wf-btn wf-btn-ghost p-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(b.id)}
                            aria-label={`Delete build ${b.title}`}
                            title="Delete build"
                            className="wf-btn wf-btn-ghost p-1.5 hover:text-[#dda2a9]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {(b.riven || b.modIds.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {b.riven && (
                      <span className="h-8 px-2 inline-flex items-center text-[10px] font-mono text-[#bfa7d8] bg-[#16131b] border border-[#42364f] rounded">
                        Riven
                      </span>
                    )}
                    {b.modIds.map((mid) => {
                      const mod = getModById(mid);
                      if (!mod) return null;
                      const rank = b.modRanks?.[mid] ?? mod.maxRank;
                      return (
                        <ModTooltipTrigger key={mid} mod={mod} rank={rank}>
                          <div
                            tabIndex={0}
                            aria-label={`${mod.name} Rank ${rank}`}
                            className="relative rounded border border-[#2a313d] hover:border-[#6ea8ba] transition-colors focus-visible:outline-2 focus-visible:outline-[#6ea8ba]"
                          >
                            <ModArtwork mod={mod} variant="thumb" className="w-8 h-8" />
                            {rank < mod.maxRank && (
                              <span className="absolute bottom-0 right-0 px-0.5 bg-black/85 text-[8px] font-mono text-[#6ea8ba] leading-tight">
                                R{rank}
                              </span>
                            )}
                          </div>
                        </ModTooltipTrigger>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
