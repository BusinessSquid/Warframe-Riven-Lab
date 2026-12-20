import rawCatalog from './modsCatalog.json';
import rawManifest from './dataManifest.json';
import rawHistory from './updateHistory.json';
import { MODS_DATABASE } from './mods';
import type { Mod } from '../types/warframe';

export interface CatalogModEntry {
  id: string;
  name: string;
  type: string;
  compatName: string;
  rarity: string;
  polarity: string;
  baseDrain: number;
  maxRank: number;
  isExilus?: boolean;
  isAugment?: boolean;
  effect?: string;
  modSet?: string;
  modSetStats?: string[];
  tags?: string[];
  uniqueName?: string;
  wikiUrl?: string;
  aliases?: string[];
  introducedUpdate?: string;
  isCuratedOptimizerMod?: boolean;
  curatedMod?: Mod;
}

export interface DataDiffSummary {
  added: number;
  modified: number;
  removed: number;
  renamed: number;
  newCatalogOnly: number;
  rejected: number;
}

export interface DataUpdateHistoryEntry {
  timestamp: string;
  datasetVersion: string;
  contentHash: string;
  sourceRevision?: string;
  modCatalogCount: number;
  curatedModCount: number;
  weaponCount: number;
  added: number;
  modified: number;
  removed: number;
  renamed: number;
  newCatalogOnly: number;
  rejected: number;
  sampleAdded?: Array<{ name: string; supportStatus: string }>;
  sampleRenamed?: Array<{ from: string; to: string }>;
  note?: string;
}

export interface DataManifest {
  schemaVersion: number;
  datasetVersion: string;
  lastUpdated: string;
  lastChecked?: string;
  contentHash?: string;
  sourceRevision?: string;
  sourceUrl?: string;
  modCatalogCount: number;
  curatedModCount: number;
  weaponCount: number;
  upstreamRawModCount: number;
  upstreamWeaponCount: number;
  skippedFlawedVariants: number;
  curatedOnlyModsCount: number;
  validationStatus?: 'validated' | 'warning' | 'failed';
  lastDiffSummary?: DataDiffSummary;
  sources: Array<{ name: string; license: string; url: string; provides: string }>;
  limitations: string[];
}

export const DATA_MANIFEST: DataManifest = rawManifest as DataManifest;
export const UPDATE_HISTORY: DataUpdateHistoryEntry[] = rawHistory as DataUpdateHistoryEntry[];

export const WFCD_MODS_CATALOG: CatalogModEntry[] = rawCatalog as CatalogModEntry[];

/**
 * Unified, deduplicated catalog combining all 1,553+ WFCD Warframe mods with
 * all 128 audited / Update 45: Tau optimizer mods so nothing is missing or doubled.
 */
export const FULL_MODS_CATALOG: CatalogModEntry[] = (() => {
  const curatedByName = new Map<string, Mod>();
  for (const mod of MODS_DATABASE) {
    curatedByName.set(mod.name.toLowerCase().trim(), mod);
  }

  const seenCurated = new Set<string>();
  const merged: CatalogModEntry[] = WFCD_MODS_CATALOG.map((entry) => {
    const key = entry.name.toLowerCase().trim();
    const curated = curatedByName.get(key);
    if (curated) {
      seenCurated.add(key);
      return {
        ...entry,
        aliases: curated.aliases,
        introducedUpdate: curated.introducedUpdate,
        isCuratedOptimizerMod: true,
        curatedMod: curated,
      };
    }
    return entry;
  });

  // Append curated Update 45 / Hotfix 45.0.2 mods not yet present in WFCD upstream
  for (const mod of MODS_DATABASE) {
    const key = mod.name.toLowerCase().trim();
    if (seenCurated.has(key)) continue;
    const tags: string[] = [...mod.compatibility, mod.category];
    if (mod.isExilus) tags.push('Exilus');
    if (mod.rarity === 'Umbral' || mod.polarity === 'Umbra') tags.push('Umbral');
    if (mod.introducedUpdate === '45.0.0') tags.push('Update 45');
    if (mod.modSet) tags.push('Set');
    merged.push({
      id: `curated-${mod.id}`,
      name: mod.name,
      type: `${mod.category} Mod`,
      compatName: mod.compatibility.join(', '),
      rarity: mod.rarity,
      polarity: mod.polarity,
      baseDrain: mod.baseDrain,
      maxRank: mod.maxRank,
      isExilus: mod.isExilus,
      effect: mod.description,
      modSet: mod.modSet,
      modSetStats: mod.modSetStats,
      tags: Array.from(new Set(tags)),
      wikiUrl: mod.wikiUrl,
      aliases: mod.aliases,
      introducedUpdate: mod.introducedUpdate,
      isCuratedOptimizerMod: true,
      curatedMod: mod,
    });
  }

  return merged.sort((a, b) => a.name.localeCompare(b.name));
})();
