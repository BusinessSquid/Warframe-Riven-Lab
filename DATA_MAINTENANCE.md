# Maintaining Bundled Game Data

Warframe Riven Lab serves all weapon and mod databases statically from files committed inside `src/data/`. Players visiting the GitHub Pages site never wait on or depend on a backend server to search weapons or mods.

## Files

- `src/data/modsCatalog.json` — Normalized, deduplicated catalog of all verifiable Warframe mods pulled from the public WFCD API (`api.warframestat.us/mods/`), with flawed/damaged variants skipped and highest rank kept.
- `src/data/dataManifest.json` — Dataset version, timestamp, record counts, source licenses, and known limitations displayed in **Settings & Data Sources**.
- `src/data/mods.ts` — Curated, mathematically audited mods used inside the Weapon Optimizer (including Update 45: Tau mods, Conditioning mods, and verified artwork references).
- `src/data/modAliases.ts` — Rename aliases (such as Hotfix 45.0.2 Caustic pistol mod renames) used for search and automatic migration of saved builds.
- `src/data/generatedWeapons.ts` & `src/data/weapons.ts` — Complete source-driven list of 606 Riven-compatible weapons (non-Riven items excluded).

## Refreshing the Mod Catalog

After a new Warframe update or hotfix, maintainers can refresh the bundled static catalog locally:

```bash
npm run update:data
npm run validate:data
npm test
npm run lint
npm run build
```

### What `npm run update:data` does

1. Fetches mods from `https://api.warframestat.us/mods/`.
2. Filters out flawed/damaged variants (`flawed ...`, `damaged ...`, `/flawed`).
3. Deduplicates entries by name + compatibility slot, retaining the highest `fusionLimit`.
4. Cleans escaped newlines/HTML tags in effect text and assigns accurate category tags (avoiding WFCD's overly broad `isAugment` flag on non-augment Warframe mods).
5. Writes `src/data/modsCatalog.json` and updates `src/data/dataManifest.json` with exact counts and timestamps.
6. Logs any curated mods in `src/data/mods.ts` that are not yet indexed upstream (they are automatically preserved in the UI via `src/data/modsCatalog.ts`).

### Adding New Patch-Note Mods (Before WFCD Updates)

If Digital Extremes releases brand-new mods before community APIs index them:

1. Add the audited mod record to `src/data/mods.ts` with `introducedUpdate` set to the patch string (e.g. `'45.0.0'`).
2. If an existing mod was renamed, add its former name to `aliases` and update `src/data/modAliases.ts` so older saved builds auto-migrate.
3. Run `npm run validate:data`, `npm test`, and `npm run build`.
4. Commit and push to `main` — GitHub Actions validates, tests, builds, and republishes the static site automatically.
