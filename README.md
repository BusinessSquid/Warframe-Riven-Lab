# Warframe Riven Lab — Free, Static GitHub Edition

A 100% client-side Warframe build optimizer, Riven roll comparator, damage calculator, and weapon/mod database designed to deploy directly to **GitHub Pages** at zero hosting cost.

- **No backend server required** — pure React + Vite + TypeScript static site.
- **No AI APIs or API keys** — zero Gemini/OpenAI dependencies.
- **Private on-device Riven OCR** — screenshot scanning runs locally inside your browser using **Tesseract.js**. Screenshots, builds, and Rivens are never uploaded to any server.
- **Free forever** — optional support on [Ko-fi](https://ko-fi.com/warframerivenlab) helps fund updates and maintenance.

## Features

- **Arsenal Weapon Optimizer** — 606 Riven-compatible weapons (Primary, Secondary, Melee, Archgun), deterministic damage/status/crit/faction/Tau simulation, Forma & polarity planning, and Top 5 builds.
- **Riven Comparison & Reroll Studio** — Paste (`Ctrl+V`), drag-and-drop, or upload Riven screenshots, crop if needed, extract stats locally via Tesseract.js, review & edit every stat before confirming, and rank rolls side-by-side.
- **Comprehensive Bundled Databases**:
  - **606 Riven-compatible weapons** (`src/data/weapons.ts`, `src/data/generatedWeapons.ts`)
  - **128 optimizer-calculated mods** (`src/data/mods.ts`) audited through **Update 45: Tau** and **Hotfix 45.0.2** rename aliases (including `Kinbound Hornet Strike`, `Kinbound Gunslinger`, `Sensate Shot`, `Crack Shot`, `Final Mercy`, `Caustic Fortuity`, and Umbral/Conditioning mods)
  - **1,553 unique WFCD Warframe mods** (`src/data/modsCatalog.json`) merged cleanly with curated-only Update 45 mods (**1,586–1,587 total searchable mods** covering Warframe, Augment, Stance, Aura, Exilus, Companion, Archwing, Railjack, Necramech, Parazon, Archon, Galvanized, Set, Corrupted, and Dual-Stat)
- **In-Game-Style Mod Artwork & Rank-Aware Tooltips** — Hover or tap any build mod to inspect rank scaling, polarity, drain, and stacking notes.
- **Local Backup & Restore** — Saved builds, favorite weapons, favorite Rivens, and comparison sessions persist in browser `localStorage`. Export or import full JSON backups from **Settings & Data** (Merge or Replace mode).

## Local Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (defaults to `http://localhost:3000`).

### Useful Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 3000 |
| `npm run build` | Build production static bundle into `dist/` |
| `npm run preview` | Preview the built `dist/` site locally |
| `npm run lint` | TypeScript type-check (`tsc --noEmit`) |
| `npm test` | Run deterministic engine & Riven OCR parser unit tests |
| `npm run validate:data` | Verify `modsCatalog.json`, `dataManifest.json`, SHA-256 hash, weapon collisions, Riven dispositions, and Update 45 coverage |
| `npm run audit:artwork` | Report curated mod artwork coverage, unique/duplicate URLs, invalid links, and missing Update 45 entries |
| `npm run update:data` | Maintainer script to fetch, diff, validate, back up, and update bundled mods |
| `npm run update:data:dry` | Dry-run upstream check (prints diff summary without writing any files) |

## Automated Game Data Updates (No Backend, No AI)

Warframe Riven Lab keeps its **static, zero-backend** architecture for all players while automating maintenance inside **GitHub Actions** (`.github/workflows/data-update-check.yml`):

- **Schedule & Manual Runs**: Runs daily at `06:17 UTC` and can be triggered anytime via **Actions → Automated Warframe Game Data Update → Run workflow** (with optional `dry_run` and `allow_large_drop` inputs). A `concurrency` lock prevents overlapping runs.
- **Idempotent**: Computes a canonical **SHA-256 content hash** (`contentHash`) over normalized catalog records. If nothing changed upstream, the workflow exits cleanly with **no commit, no PR, and no deploy**.
- **Trustworthy Sources (Attribution Recorded in `src/data/dataManifest.json`)**:
  1. [WFCD / warframe-items](https://github.com/WFCD/warframe-items) & `api.warframestat.us` (MIT License) — primary mod catalog & revision tracking.
  2. Official Warframe Patch Notes (`warframe.com/en/patch-notes/pc/45-0-0`) — authoritative stats & rename verification.
  3. [Warframe Wiki](https://wiki.warframe.com/) (CC BY-SA) — reference links and verified mod artwork URLs.
- **Catalog Updates vs. Protected Damage Engine**:
  - *Auto-maintained*: searchable mod catalog, ranks, drains, polarities, descriptions, aliases/renames, revision metadata, SHA-256 hash, counts, update history (`src/data/updateHistory.json`), and `public/data-manifest.json`.
  - *Protected / manual review required*: damage-engine math (crit tiers, headshots, weak points, timed Heat armor strip, status DoTs, GunCO/Galvanized Aptitude, attenuation, Riven scaling) and curated `src/data/mods.ts` entries. Newly discovered mods imported automatically appear clearly labeled **`Catalog only · awaiting calc support`** in the Database until formulas are implemented and tested.
- **Safe Validation & Rejection**: Every candidate update must pass schema checks, duplicate ID/name collision checks, `NaN`/`Infinity`/impossible-value checks (negative drain allowed only for Aura/Stance/Posture/Plexus matrices), URL safety (`https://`), Riven disposition bounds, and a `>15%` shrinkage guard (`ALLOW_LARGE_DATA_DROP=1` override for intentional upstream restructures). If a source fails or validation fails, **the previous known-good data is kept untouched**.
- **Rollback**: Before overwriting `src/data/modsCatalog.json`, the updater backs up the prior verified snapshot to `src/data/lastGoodSnapshot.json`. To roll back manually, restore `src/data/modsCatalog.json` and `src/data/dataManifest.json` from that snapshot (or `git revert <commit>`), re-run `npm run validate:data && npm test && npm run build`, and push to `main`.
- **Browser Settings Panel**: Visit **Settings → Game Data Updates** to inspect version, SHA-256 hash, freshness, diff counts, **Check for Updates** (honest offline/CORS/rate-limit handling), **View Update History**, and a direct link to the GitHub Actions workflow. Static pages cannot commit directly to GitHub.

### Required GitHub Repository Permissions

1. **Settings → Pages → Source**: select **GitHub Actions**.
2. **Settings → Actions → General → Workflow permissions**: select **Read and write permissions** and check **Allow GitHub Actions to create and approve pull requests** (used automatically if branch protection blocks direct pushes to `main`).

## Deploy to GitHub Pages (Free)

This repo uses `base: './'` in `vite.config.ts` and hash/state navigation (`#build=...`), so it works cleanly on both custom domains and project subpaths (`https://<username>.github.io/<repo-name>/`).

1. Push this repository to a **public GitHub repository** on branch `main`.
2. Enable the GitHub Pages and Actions permissions above.
3. Push a commit to `main` (or run **Actions → Deploy Warframe Riven Lab to GitHub Pages → Run workflow**).
4. Your live static site will be published at `https://<username>.github.io/<repo-name>/`.

If you ever need an explicit subpath override, set `VITE_BASE_PATH=/your-repo-name/` during build (default `./` already works out of the box).

## Privacy, OCR & Limitations

- **Private OCR**: Screenshots are preprocessed on an HTML canvas and read locally by Tesseract.js inside your browser. Nothing is transmitted to any backend.
- **First-Use OCR Download**: The very first time you scan a screenshot in a browser, Tesseract.js downloads its open-source engine and English language model (~10–15 MB) from jsDelivr CDN and caches them in browser storage. Offline scanning works once cached, and manual entry always works immediately.
- **Local Accuracy**: Tesseract.js is great on tight, clean crops of Warframe Riven cards, though stylized backgrounds or heavy glare can cause misreads. Always verify extracted numbers and signs in the review modal before confirming.
- **Mod Artwork**: **95/128** curated calculator-supported mods have verified external Warframe Wiki / WFCD artwork links (with unique displayed artwork per mod; 3 sibling mods whose upstream WFCD CDN banner is shared prefer their distinct verified Wiki card PNG). The remaining **33** Update 45.0.0 (Tau) mods—not yet published in `api.warframestat.us/mods/`—render cohesive Warframe-inspired procedural crests instead of broken placeholders. Run `npm run audit:artwork` to inspect live coverage.
- **Storage Limits**: Browser `localStorage` is typically ~5–10 MB per origin. Use **Settings → Export Library Backup (JSON)** periodically to keep a personal backup.
- **GitHub Pages Limits**: Standard free GitHub Pages hosting is subject to GitHub's soft bandwidth limit (100 GB/month) and published site size limit (1 GB). This built static app is only a few MB.

## Support (Optional)

Warframe Riven Lab is free with no ads, subscriptions, or accounts. Optional support helps cover maintenance and updates:

**[Support Warframe Riven Lab on Ko-fi](https://ko-fi.com/warframerivenlab)**

## Credits & Attribution

- Game data snapshots include community-maintained records from [WFCD / warframe-items](https://github.com/WFCD/warframe-items) (MIT License), official Warframe patch notes, and the [Warframe Wiki](https://wiki.warframe.com/) (CC BY-SA).
- OCR powered by [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0).
- **Disclaimer**: Warframe Riven Lab is an unofficial fan tool and is not affiliated with, endorsed by, or sponsored by Digital Extremes. Warframe and related assets are trademarks of Digital Extremes Ltd.
