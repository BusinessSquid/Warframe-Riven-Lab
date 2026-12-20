import type { Mod, SavedBuild } from '../types/warframe';

/**
 * Canonical legacy-name & Hotfix 45.0.2 rename registry.
 * Maps old/alternate names and legacy IDs to the single canonical Mod ID so renamed
 * mods never create duplicate records and saved builds migrate safely.
 */
export const MOD_ALIAS_TO_ID: Record<string, string> = {
  // Update 45.0.2 Caustic mod renames (45.0.0 -> 45.0.2)
  'caustic trigger': 'caustic-induction',
  'caustic-trigger': 'caustic-induction',
  'caustic ravage': 'caustic-ruinate',
  'caustic-ravage': 'caustic-ruinate',
  'caustic scope': 'caustic-fortuity',
  'caustic-scope': 'caustic-fortuity',
  'caustic reach': 'caustic-span',
  'caustic-reach': 'caustic-span',
  'caustic furor': 'caustic-bloodlust',
  'caustic-furor': 'caustic-bloodlust',
  'caustic edge': 'caustic-severity',
  'caustic-edge': 'caustic-severity',
  'caustic ammo chain': 'caustic-barillet',
  'caustic-ammo-chain': 'caustic-barillet',

  // Historical / canonical faction & legacy ID aliases
  'primed bane of corrupted': 'primed-bane-corrupted',
  'primed bane of orokin': 'primed-bane-corrupted',
  'primed-bane-of-orokin': 'primed-bane-corrupted',
  'blaze': 'vigilante-shell',
  'vigilante-shell': 'vigilante-shell',
};

/**
 * Normalizes a mod name or alias for deterministic comparison and search matching.
 */
export function normalizeModKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ');
}

/**
 * Resolves a legacy name, Hotfix 45.0.2 old name, or slug to a canonical mod ID.
 */
export function resolveModAlias(nameOrId: string, mods?: Mod[]): string | undefined {
  const key = normalizeModKey(nameOrId);
  if (!key) return undefined;

  if (MOD_ALIAS_TO_ID[key]) return MOD_ALIAS_TO_ID[key];

  if (mods) {
    for (const m of mods) {
      if (m.id.toLowerCase() === key) return m.id;
      if (normalizeModKey(m.name) === key) return m.id;
      if (m.canonicalName && normalizeModKey(m.canonicalName) === key) return m.id;
      if (m.aliases?.some((a) => normalizeModKey(a) === key)) return m.id;
    }
  }
  return undefined;
}

/**
 * Checks whether a mod matches a free-text search query across current name,
 * canonical in-game name, legacy aliases, description, category, rarity, and compatibility.
 */
export function matchesModQuery(mod: Mod, rawQuery: string): boolean {
  const q = normalizeModKey(rawQuery);
  if (!q) return true;

  if (normalizeModKey(mod.name).includes(q)) return true;
  if (mod.canonicalName && normalizeModKey(mod.canonicalName).includes(q)) return true;
  if (mod.aliases?.some((a) => normalizeModKey(a).includes(q))) return true;
  if (normalizeModKey(mod.description).includes(q)) return true;
  if (normalizeModKey(mod.compatibility.join(' ')).includes(q)) return true;
  if (normalizeModKey(mod.category).includes(q)) return true;
  if (normalizeModKey(mod.rarity).includes(q)) return true;
  if (mod.dropSource && normalizeModKey(mod.dropSource).includes(q)) return true;
  return false;
}

/**
 * Migrates saved build mod references through canonical aliases so renamed mods
 * continue linking cleanly to the exact same canonical mod record.
 */
export function migrateSavedBuildMods(build: SavedBuild, mods?: Mod[]): SavedBuild {
  let changed = false;

  const migratedModIds = build.modIds.map((rawId) => {
    const resolved = resolveModAlias(rawId, mods);
    if (resolved && resolved !== rawId) {
      changed = true;
      return resolved;
    }
    return rawId;
  });

  // Deduplicate in case both old and new IDs appeared in a corrupted entry
  const uniqueModIds = Array.from(new Set(migratedModIds));
  if (uniqueModIds.length !== migratedModIds.length) changed = true;

  let migratedRanks = build.modRanks;
  if (build.modRanks) {
    const nextRanks: Record<string, number> = {};
    for (const [k, v] of Object.entries(build.modRanks)) {
      const resolved = resolveModAlias(k, mods) ?? k;
      if (resolved !== k) changed = true;
      nextRanks[resolved] = v;
    }
    migratedRanks = nextRanks;
  }

  let migratedExilus = build.exilusModId;
  if (build.exilusModId) {
    const resolved = resolveModAlias(build.exilusModId, mods);
    if (resolved && resolved !== build.exilusModId) {
      migratedExilus = resolved;
      changed = true;
    }
  }

  if (!changed) return build;
  return {
    ...build,
    modIds: uniqueModIds,
    modRanks: migratedRanks,
    exilusModId: migratedExilus,
    updatedAt: Date.now(),
  };
}
