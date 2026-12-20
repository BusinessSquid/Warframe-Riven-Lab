import { useMemo, useState } from 'react';
import { ExternalLink, Heart } from 'lucide-react';
import { getModDrainAtRank, MODS_DATABASE } from '../data/mods';
import { DATA_MANIFEST, FULL_MODS_CATALOG } from '../data/modsCatalog';
import { matchesModQuery } from '../data/modAliases';
import type { ModCategory, Polarity, Weapon } from '../types/warframe';
import { DispositionPips, PolarityIcon } from './ArsenalIcons';
import { ModArtwork } from './ModArtwork';
import { ModDetailModal, ModTooltipTrigger } from './ModTooltip';
import { WeaponArtwork } from './WeaponArtwork';

const WEAPON_FILTERS = ['All', 'Primary', 'Secondary', 'Melee', 'Archgun', 'Incarnon', 'Prime', 'Kuva', 'Tenet', 'Coda', 'Prisma', 'Wraith', 'Vandal'];
const CATALOG_FILTERS = [
  'All',
  'Update 45',
  'Warframe',
  'Primary',
  'Secondary',
  'Melee',
  'Stance',
  'Aura',
  'Exilus',
  'Augment',
  'Companion',
  'Archwing',
  'Archgun',
  'Railjack',
  'Necramech',
  'Parazon',
  'K-Drive',
  'Focus',
  'Archon',
  'Galvanized',
  'Umbral',
  'Primed',
  'Set',
  'Corrupted',
  'Dual-Stat',
];

export function WeaponDatabaseView({
  weapons,
  favoriteWeapons,
  onSelectWeapon,
  onToggleFavorite,
}: {
  weapons: Weapon[];
  favoriteWeapons: string[];
  onSelectWeapon: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  const [tab, setTab] = useState<'weapons' | 'mods' | 'catalog'>('weapons');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [modCategory, setModCategory] = useState<string>('All');
  const [catalogFilter, setCatalogFilter] = useState<string>('All');
  const [inspectModId, setInspectModId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [catalogVisible, setCatalogVisible] = useState(60);

  const filteredWeapons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return weapons.filter((w) => {
      if (category !== 'All') {
        if (['Incarnon', 'Prime', 'Kuva', 'Tenet', 'Coda', 'Prisma', 'Wraith', 'Vandal'].includes(category)) {
          if (w.variant !== category) return false;
        } else if (w.category !== category) return false;
      }
      if (!q) return true;
      return w.name.toLowerCase().includes(q) || w.archetype.toLowerCase().includes(q) || w.variant.toLowerCase().includes(q);
    });
  }, [weapons, query, category]);

  const displayedWeapons = useMemo(() => filteredWeapons.slice(0, visibleCount), [filteredWeapons, visibleCount]);

  const modCategories: Array<'All' | 'Update 45' | 'Umbral' | ModCategory> = [
    'All',
    'Update 45',
    'Umbral',
    'Primed',
    'Galvanized',
    'Corrupted',
    'Nightmare',
    'Critical',
    'Multishot',
    'Elemental',
    'Tau',
    'Weakpoint',
    'Faction',
    'Conditional',
    'Melee',
    'Archgun',
    'Archmelee',
    'Warframe',
    'Aura',
    'Parazon',
    'Companion',
    'Augment',
    'Exilus',
  ];

  const filteredMods = useMemo(() => {
    return MODS_DATABASE.filter((m) => {
      if (modCategory === 'Update 45') {
        if (m.introducedUpdate !== '45.0.0') return false;
      } else if (modCategory === 'Umbral') {
        if (m.rarity !== 'Umbral' && m.polarity !== 'Umbra') return false;
      } else if (modCategory !== 'All' && m.category !== modCategory) {
        return false;
      }
      return matchesModQuery(m, query);
    });
  }, [query, modCategory]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FULL_MODS_CATALOG.filter((m) => {
      if (catalogFilter === 'Update 45') {
        if (m.introducedUpdate !== '45.0.0' && !(m.tags || []).includes('Update 45')) return false;
      } else if (catalogFilter !== 'All') {
        const hasTag = (m.tags || []).includes(catalogFilter);
        const matchesType = m.type.toLowerCase().includes(catalogFilter.toLowerCase());
        if (!hasTag && !matchesType) return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.effect || '').toLowerCase().includes(q) ||
        m.compatName.toLowerCase().includes(q) ||
        m.type.toLowerCase().includes(q) ||
        (m.modSet || '').toLowerCase().includes(q) ||
        (m.aliases || []).some((a) => a.toLowerCase().includes(q)) ||
        (m.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, catalogFilter]);

  const displayedCatalog = useMemo(
    () => filteredCatalog.slice(0, catalogVisible),
    [filteredCatalog, catalogVisible]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1e2631] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#eaeff4]">
            Weapon & Mod Database
          </h1>
          <p className="text-sm text-[#8c9aab] mt-1">
            {weapons.length} Riven-compatible weapons · {MODS_DATABASE.length} optimizer-calculated mods · {FULL_MODS_CATALOG.length.toLocaleString()} total bundled Warframe mods ({new Date(DATA_MANIFEST.lastUpdated).toLocaleDateString()} snapshot).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0a0d12] border border-[#222b37] rounded-[2px]">
          <button
            type="button"
            onClick={() => setTab('weapons')}
            className={`wf-tab px-3 py-1.5 text-xs font-medium border-transparent ${
              tab === 'weapons' ? 'wf-tab-active' : 'bg-transparent'
            }`}
          >
            Weapons ({weapons.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mods')}
            className={`wf-tab px-3 py-1.5 text-xs font-medium border-transparent ${
              tab === 'mods' ? 'wf-tab-active' : 'bg-transparent'
            }`}
          >
            Build Mods ({MODS_DATABASE.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`wf-tab px-3 py-1.5 text-xs font-medium border-transparent ${
              tab === 'catalog' ? 'wf-tab-active' : 'bg-transparent'
            }`}
          >
            All Mods ({FULL_MODS_CATALOG.length.toLocaleString()})
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(48);
            setCatalogVisible(60);
          }}
          placeholder={
            tab === 'weapons'
              ? 'Search weapons by name or variant...'
              : 'Search mods by name, alias, effect, set, or class...'
          }
          aria-label="Search database"
          className="wf-input h-9 w-72 max-w-full px-3 text-xs"
        />

        {tab === 'weapons' ? (
          <div className="flex flex-wrap gap-1">
            {WEAPON_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setVisibleCount(48);
                }}
                className={`wf-tab px-2.5 py-1.5 text-xs ${category === cat ? 'wf-tab-active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
        ) : tab === 'mods' ? (
          <select
            aria-label="Filter build mods by category"
            value={modCategory}
            onChange={(e) => setModCategory(e.target.value)}
            className="wf-input h-9 px-3 text-xs"
          >
            {modCategories.map((mc) => (
              <option key={mc} value={mc}>
                {mc}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter full mod catalog by category or tag"
              value={catalogFilter}
              onChange={(e) => {
                setCatalogFilter(e.target.value);
                setCatalogVisible(60);
              }}
              className="wf-input h-9 px-3 text-xs"
            >
              {CATALOG_FILTERS.map((cf) => (
                <option key={cf} value={cf}>
                  {cf}
                </option>
              ))}
            </select>
            <span className="text-xs font-mono tabular-nums text-[#8c9aab]">
              {filteredCatalog.length.toLocaleString()} matches
            </span>
          </div>
        )}
      </div>

      {tab === 'weapons' ? (
        <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {displayedWeapons.map((w) => {
            const isFav = favoriteWeapons.includes(w.id);
            return (
              <div key={w.id} className="arsenal-panel rounded-[2px] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-bold text-[#f1f6fb] truncate">
                        {w.name}
                      </h2>
                      <div className="text-[11px] text-[#8c9aab]">
                        {w.category} · <span className={w.variant === 'Prime' || w.variant === 'Incarnon' ? 'text-[#cfb376]' : 'text-[#b6c1cc]'}>{w.variant}</span> · MR {w.masteryRank}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(w.id)}
                      aria-label={isFav ? `Unfavorite ${w.name}` : `Favorite ${w.name}`}
                      className="p-1 text-[#6c7b8c] hover:text-[#cfb376] cursor-pointer transition-colors"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-[#b89b5e] text-[#b89b5e]' : ''}`} />
                    </button>
                  </div>

                  <WeaponArtwork weapon={w} size="sm" />

                  <div className="grid grid-cols-4 gap-2 text-center font-mono text-[11px] tabular-nums pt-1">
                    <div>
                      <div className="font-sans text-[10px] text-[#728294]">DMG</div>
                      <div className="text-[#e2e8ee]">{w.totalBaseDamage}</div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-[#728294]">CC</div>
                      <div className="text-[#cfb376]">{(w.critChance * 100).toFixed(0)}%</div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-[#728294]">CD</div>
                      <div className="text-[#e2e8ee]">{w.critMultiplier.toFixed(1)}×</div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-[#728294]">SC</div>
                      <div className="text-[#8ab8c9]">{(w.statusChance * 100).toFixed(0)}%</div>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#1e2631] flex items-center justify-between gap-2">
                  <DispositionPips pips={w.dispositionPips} value={w.disposition} />
                  <div className="flex items-center gap-2">
                    <a
                      href={w.wikiUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${w.name} on Warframe Wiki`}
                      className="p-1.5 text-[#728294] hover:text-[#e2e8ee] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectWeapon(w.id)}
                      className="wf-btn wf-btn-secondary h-7 px-3"
                    >
                      Optimize
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {filteredWeapons.length > displayedWeapons.length && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <span className="text-xs text-[#8c9aab]">
              Showing {displayedWeapons.length} of {filteredWeapons.length} weapons
            </span>
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 60)}
              className="wf-btn wf-btn-secondary h-9 px-4"
            >
              Load More Weapons
            </button>
          </div>
        )}
        </div>
      ) : tab === 'mods' ? (
        <div className="arsenal-panel rounded-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                <th className="py-2.5 px-4 font-medium">Mod Name</th>
                <th className="py-2.5 px-3 font-medium">Class</th>
                <th className="py-2.5 px-3 font-medium">Rarity</th>
                <th className="py-2.5 px-3 font-medium">Polarity / Drain</th>
                <th className="py-2.5 px-4 font-medium">Effect & Stacking Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152333]">
              {filteredMods.map((m) => (
                <tr key={m.id} className="hover:bg-[#101c2b]">
                  <td className="py-2 px-4 whitespace-nowrap">
                    <ModTooltipTrigger mod={m} rank={m.maxRank}>
                      <button
                        type="button"
                        onClick={() => setInspectModId(m.id)}
                        className="flex items-center gap-2.5 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px]"
                      >
                        <ModArtwork mod={m} variant="thumb" className="shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-[#e2e8ee] group-hover:text-white transition-colors">
                            {m.name}
                          </div>
                          {m.canonicalName && m.canonicalName.toLowerCase() !== m.name.toLowerCase() && (
                            <div className="text-[10px] text-[#728294]">{m.canonicalName}</div>
                          )}
                          {m.aliases && m.aliases.some((a) => a.toLowerCase() !== m.name.toLowerCase()) && (
                            <div className="text-[10px] text-[#cfb376]">
                              Formerly {m.aliases.filter((a) => a.toLowerCase() !== m.name.toLowerCase()).join(', ')}
                            </div>
                          )}
                        </div>
                      </button>
                    </ModTooltipTrigger>
                  </td>
                  <td className="py-2.5 px-3 text-[#95a3b3] whitespace-nowrap">{m.compatibility[0]}</td>
                  <td className="py-2.5 px-3 text-[#cfb376] whitespace-nowrap">{m.rarity}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-[#cbd4de] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <PolarityIcon polarity={m.polarity} className="w-3.5 h-3.5 text-[#8ab8c9]" />
                      {getModDrainAtRank(m, m.maxRank)} (R{m.maxRank})
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="text-[#d8e0e8]">{m.description}</div>
                    <div className="text-[11px] text-[#728294] mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>{m.stackingNote}</span>
                      {m.introducedUpdate === '45.0.0' && (
                        <span className="font-mono text-[10px] text-[#d9bd78]">U45</span>
                      )}
                      {m.wikiUrl && (
                        <a
                          href={m.wikiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#8ab8c9] hover:text-[#e2e8ee] whitespace-nowrap"
                        >
                          Source <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-[#939eac]">
            Showing all bundled Warframe mod records. Entries tagged <span className="font-mono text-[#6ea8ba]">Optimizer-calculated</span> are modeled in the Weapon Optimizer; other records are searchable for reference.
          </p>
          <div className="arsenal-panel rounded overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                  <th className="py-2.5 px-4 font-medium">Mod Name</th>
                  <th className="py-2.5 px-3 font-medium">Type / Slot</th>
                  <th className="py-2.5 px-3 font-medium">Rarity</th>
                  <th className="py-2.5 px-3 font-medium">Polarity / Drain</th>
                  <th className="py-2.5 px-4 font-medium">Max-Rank Effect & Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#152333]">
                {displayedCatalog.map((m) => (
                  <tr key={m.id} className="hover:bg-[#101c2b]">
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {m.curatedMod ? (
                        <button
                          type="button"
                          onClick={() => setInspectModId(m.curatedMod!.id)}
                          className="text-left font-medium text-[#e2e8ee] hover:text-[#8ab8c9] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#76afc2] rounded-[2px]"
                        >
                          <div>{m.name}</div>
                          {m.aliases && m.aliases.length > 0 && (
                            <div className="text-[10px] text-[#cfb376]">
                              Formerly {m.aliases.join(', ')}
                            </div>
                          )}
                        </button>
                      ) : (
                        <div className="font-medium text-[#e2e8ee]">{m.name}</div>
                      )}
                      {m.modSet && (
                        <div className="text-[10px] text-[#7c94ad]">Set: {m.modSet}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[#95a3b3] whitespace-nowrap">
                      <div>{m.type}</div>
                      <div className="text-[10px] text-[#6d7e91]">{m.compatName}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[#cfb376] whitespace-nowrap">{m.rarity}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#cbd4de] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <PolarityIcon
                          polarity={(['Madurai', 'Vazarin', 'Naramon', 'Zenurik', 'Unairu', 'Penjaga', 'Umbra'].includes(m.polarity)
                            ? m.polarity
                            : 'Universal') as Polarity}
                          className="w-3.5 h-3.5 text-[#8ab8c9]"
                        />
                        {Math.abs(m.baseDrain) + m.maxRank} (R{m.maxRank})
                      </span>
                    </td>
                    <td className="py-2.5 px-4 max-w-md">
                      <div className="text-[#d8e0e8] leading-snug">
                        {m.effect || 'Effect details available on Warframe Wiki.'}
                      </div>
                      <div className="text-[10px] text-[#728294] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {m.isCuratedOptimizerMod ? (
                          <span className="font-mono text-[#76afc2]">Optimizer-calculated</span>
                        ) : (
                          <span
                            className="font-mono text-[#a39475]"
                            title="Searchable reference entry only — damage/status math is not yet implemented in the optimizer."
                          >
                            Catalog only · awaiting calc support
                          </span>
                        )}
                        {m.introducedUpdate === '45.0.0' && (
                          <span className="font-mono text-[#d9bd78]">U45</span>
                        )}
                        {m.isExilus && <span className="font-mono text-[#9eacbc]">Exilus</span>}
                        {m.isAugment && <span className="font-mono text-[#b39ddb]">Augment</span>}
                        {m.wikiUrl && (
                          <a
                            href={m.wikiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[#8ab8c9] hover:text-[#e2e8ee] whitespace-nowrap"
                          >
                            Wiki <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredCatalog.length > displayedCatalog.length && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <span className="text-xs text-[#8c9aab] tabular-nums">
                Showing {displayedCatalog.length.toLocaleString()} of {filteredCatalog.length.toLocaleString()} mods
              </span>
              <button
                type="button"
                onClick={() => setCatalogVisible((prev) => prev + 80)}
                className="wf-btn wf-btn-secondary h-9 px-4"
              >
                Load More Mods
              </button>
            </div>
          )}
        </div>
      )}

      {inspectModId && (() => {
        const mod = MODS_DATABASE.find((m) => m.id === inspectModId);
        if (!mod) return null;
        return (
          <ModDetailModal
            mod={mod}
            rank={mod.maxRank}
            onClose={() => setInspectModId(null)}
          />
        );
      })()}
    </div>
  );
}
