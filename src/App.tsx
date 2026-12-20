/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ScanLine,
  Menu,
  X,
  PanelRight,
} from 'lucide-react';
import { ENEMIES_DATABASE, getEnemyById } from './data/enemies';
import { getModById, MODS_DATABASE } from './data/mods';
import { DATA_MANIFEST, FULL_MODS_CATALOG } from './data/modsCatalog';
import { PRESET_RIVENS } from './data/presetRivens';
import { getWeaponById, WEAPONS_DATABASE } from './data/weapons';
import { calculateWeaponDamage } from './engine/damageEngine';
import { deriveScenarioSimPatch } from './data/weaponMechanicsRegistry';
import { assignPolaritiesAndForma, optimizeBuilds } from './engine/optimizer';
import { computeWeaponRivenProfile } from './engine/recommendations';
import { analyzeConfirmedRivenImpact, evaluateScenarioMatrix } from './engine/rivenBuildAdvisor';
import type {
  AppRoute,
  ComparisonEntry,
  DataSourceStatus,
  EquippedSlot,
  OptimizationObjective,
  OptimizedBuild,
  Riven,
  SavedBuild,
  SimulationConfig,
  WeaponRivenProfile,
} from './types/warframe';
import {
  getHashForRoute,
  getTopSection,
  isRivenLabRoute,
  parseRouteFromHash,
  type TopSection,
} from './utils/routing';
import {
  loadComparisonEntries,
  loadFavoriteRivens,
  loadFavoriteWeapons,
  loadLastSession,
  loadSavedBuilds,
  loadUpdateReport,
  saveBuildsList,
  saveComparisonEntries,
  saveFavoriteRivens,
  saveFavoriteWeapons,
  saveLastSession,
  type LastSessionSnapshot,
} from './utils/storage';
import { WeaponOptimizerView } from './components/WeaponOptimizerView';
import { RecommendedRivenPanel } from './components/RecommendedRivenPanel';
import {
  RivenWorkflowPanel,
  RivenWorkflowStepper,
  type RivenLabStep,
} from './components/RivenWorkflowPanel';
import { RecommendedRivensFullView } from './components/RecommendedRivensFullView';
import { RivenRerollView } from './components/RivenRerollView';
import { RivenComparisonView } from './components/RivenComparisonView';
import { EnemySimulatorView } from './components/EnemySimulatorView';
import { DamageCalculatorView } from './components/DamageCalculatorView';
import { BuildDatabaseView } from './components/BuildDatabaseView';
import { WeaponDatabaseView } from './components/WeaponDatabaseView';
import { SettingsView } from './components/SettingsView';
import { DonateButton } from './components/DonateButton';

const TOP_NAV: Array<{ id: TopSection; label: string; route: AppRoute }> = [
  { id: 'riven-lab', label: 'Riven Lab', route: 'optimizer' },
  { id: 'compare', label: 'Compare', route: 'riven-comparison' },
  { id: 'database', label: 'Database', route: 'weapon-database' },
  { id: 'saved', label: 'Saved Builds', route: 'build-database' },
  { id: 'settings', label: 'Settings', route: 'settings' },
];

const RIVEN_LAB_TABS: Array<{ id: AppRoute; label: string }> = [
  { id: 'optimizer', label: 'Optimizer' },
  { id: 'recommended-rivens', label: 'Recommendations' },
  { id: 'reroll-assistant', label: 'Reroll Assistant' },
  { id: 'enemy-simulator', label: 'Enemy Sim' },
  { id: 'damage-calculator', label: 'Formulas' },
];

const INITIAL_SIM: SimulationConfig = {
  enemyId: 'corrupted-heavy-gunner',
  enemyLevel: 165,
  steelPath: true,
  includeConditionals: true,
  arcaneMode: 'merciless',
  comboMultiplier: 12,
  viralStacks: 10,
  armorStripPercent: 0,
  headshotRate: 0.35,
  weakpointRate: 0.35,
  hitLocation: 'expected',
  heatStripEnabled: true,
  heatStripMode: 'timed',
  heatProcTimeSeconds: 2.0,
  combatDurationSeconds: 10,
  activeIncarnonEvolutions: {},
  heatStacks: 0,
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRouteFromHash(window.location.hash) : 'optimizer'
  );
  // Riven-first: fresh sessions start with NO default weapon and NO preset Riven.
  const [weaponId, setWeaponId] = useState<string | null>(null);
  const [objective, setObjective] = useState<OptimizationObjective>('balanced_dps');
  const [sim, setSim] = useState<SimulationConfig>(INITIAL_SIM);
  const [activeRiven, setActiveRiven] = useState<Riven | null>(null);
  const [rivenLabStep, setRivenLabStep] = useState<RivenLabStep>('input');
  const [weaponChangeNotice, setWeaponChangeNotice] = useState<string | null>(null);
  const [selectedBuildIndex, setSelectedBuildIndex] = useState<number>(0);
  const [manualOverrideBuilds, setManualOverrideBuilds] = useState<OptimizedBuild[] | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  // Returning-user snapshot (never auto-restored — offered via explicit "Resume previous session" button)
  const [lastSession, setLastSession] = useState<LastSessionSnapshot | null>(() => loadLastSession());

  // Persistent user library state
  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>(() => loadSavedBuilds());
  const [favoriteWeapons, setFavoriteWeapons] = useState<string[]>(() => loadFavoriteWeapons());
  const [favoriteRivens, setFavoriteRivens] = useState<Riven[]>(() => loadFavoriteRivens());
  const [comparisonEntries, setComparisonEntries] = useState<ComparisonEntry[]>(() => loadComparisonEntries());

  const [dataStatus] = useState<DataSourceStatus>(() => ({
    mode: 'Curated Baseline',
    sourceLabel: DATA_MANIFEST.datasetVersion,
    version: DATA_MANIFEST.datasetVersion,
    lastUpdated: DATA_MANIFEST.lastUpdated,
    weaponCount: WEAPONS_DATABASE.length,
    modCount: FULL_MODS_CATALOG.length,
    enemyCount: ENEMIES_DATABASE.length,
    coverageNote: `${WEAPONS_DATABASE.length} Riven-compatible weapons, ${MODS_DATABASE.length} optimizer-calculated mods (including Update 45: Tau), and ${FULL_MODS_CATALOG.length.toLocaleString()} total bundled Warframe mods. 100% static client-side edition — no server or API key required.`,
    lastReport: loadUpdateReport(),
  }));

  // Restore shared #build=... links on initial mount
  useEffect(() => {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#build=')) return;
    try {
      const raw = hash.slice('#build='.length);
      const parsed = JSON.parse(decodeURIComponent(escape(atob(raw)))) as {
        w?: string;
        o?: OptimizationObjective;
        m?: string[];
      };
      if (parsed.w && getWeaponById(parsed.w)) {
        setWeaponId(parsed.w);
        setActiveRiven(null);
        setRivenLabStep('optimize');
      }
      if (parsed.o) {
        setObjective(parsed.o);
      }
    } catch {
      // Ignore malformed share hashes safely
    }
  }, []);

  // Keep React route synced with browser back/forward navigation & direct hash edits
  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteFromHash(window.location.hash);
      setRoute(next);
      if (next === 'riven-analyzer') setRivenLabStep('input');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    if (next === 'riven-analyzer') {
      setRivenLabStep('input');
    }
    const targetHash = getHashForRoute(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  const selectedWeapon = useMemo(
    () => (weaponId ? getWeaponById(weaponId) ?? null : null),
    [weaponId]
  );
  const enemy = useMemo(() => getEnemyById(sim.enemyId) ?? ENEMIES_DATABASE[0], [sim.enemyId]);

  // Serialize Riven content so editing ANY stat/value always invalidates cached manual overrides & recalculates
  const activeRivenKey = useMemo(() => {
    if (!activeRiven) return 'none';
    return JSON.stringify({
      id: activeRiven.id,
      w: activeRiven.weaponId,
      r: activeRiven.rank,
      p: activeRiven.polarity,
      pos: activeRiven.positives,
      neg: activeRiven.negative,
      s: activeRiven.source,
    });
  }, [activeRiven]);

  // Guard: never apply a Riven to an incompatible weapon
  const compatibleActiveRiven = useMemo(() => {
    if (!activeRiven || !selectedWeapon) return null;
    return activeRiven.weaponId === selectedWeapon.id ? activeRiven : null;
  }, [activeRiven, selectedWeapon]);

  // Derive non-mutating scenario settings for objective-specific calculations (keeps user's raw sim untouched)
  const effectiveSim = useMemo(() => {
    if (!selectedWeapon) return sim;
    return {
      ...sim,
      ...deriveScenarioSimPatch(objective, selectedWeapon, enemy, sim),
    };
  }, [selectedWeapon, enemy, sim, objective]);

  // Compute Top 5 optimized builds deterministically only when a weapon is selected
  const autoBuilds = useMemo(() => {
    if (!selectedWeapon) return [];
    return optimizeBuilds(selectedWeapon, compatibleActiveRiven, enemy, effectiveSim, objective, false);
  }, [selectedWeapon, compatibleActiveRiven, enemy, effectiveSim, objective]);

  // Compute same-settings No-Riven baseline with identical search depth so users see an honest apples-to-apples delta
  const noRivenBaseline = useMemo(() => {
    if (!selectedWeapon || !compatibleActiveRiven) return null;
    return optimizeBuilds(selectedWeapon, null, enemy, effectiveSim, objective, false)[0] ?? null;
  }, [selectedWeapon, compatibleActiveRiven, enemy, effectiveSim, objective]);

  const builds = manualOverrideBuilds ?? autoBuilds;

  // Analyze confirmed Riven's exact replacement slot, negative impact, and diminishing returns
  const rivenImpact = useMemo(() => {
    if (!selectedWeapon || !compatibleActiveRiven || !autoBuilds[0] || !noRivenBaseline) return null;
    return analyzeConfirmedRivenImpact(
      selectedWeapon,
      compatibleActiveRiven,
      enemy,
      sim,
      objective,
      autoBuilds[0],
      noRivenBaseline
    );
  }, [selectedWeapon, compatibleActiveRiven, enemy, sim, objective, autoBuilds, noRivenBaseline]);

  // Reset manual overrides whenever optimization inputs, hit location, Heat strip timing, or Riven stats change
  useEffect(() => {
    setManualOverrideBuilds(null);
    setSelectedBuildIndex(0);
  }, [
    weaponId,
    activeRivenKey,
    sim.enemyId,
    sim.enemyLevel,
    sim.steelPath,
    sim.includeConditionals,
    sim.arcaneMode,
    sim.viralStacks,
    sim.armorStripPercent,
    sim.headshotRate,
    sim.weakpointRate,
    sim.hitLocation,
    sim.heatStripEnabled,
    sim.heatStripMode,
    sim.heatProcTimeSeconds,
    sim.combatDurationSeconds,
    sim.heatStacks,
    sim.comboMultiplier,
    sim.expectedActiveStatuses,
    sim.attenuationEnabled,
    sim.attenuationMaxDpiOverride,
    sim.attenuationMaxDpsOverride,
    sim.radialFalloffEnabled,
    sim.radialDistanceMeters,
    sim.punchThroughEnabled,
    sim.punchThroughTargets,
    sim.statusCloudEnabled,
    sim.cloudTargetsCount,
    sim.cloudTargetSpacingMeters,
    sim.blastStacks,
    objective,
  ]);

  // Compute Weapon-Specific Recommended Riven Stats profile only when needed and weapon is selected
  const rivenProfile: WeaponRivenProfile | null = useMemo(() => {
    if (!selectedWeapon) return null;
    return computeWeaponRivenProfile(selectedWeapon, enemy, effectiveSim, objective);
  }, [selectedWeapon, enemy, effectiveSim, objective]);

  // Lazily compute multi-scenario comparison rows only while viewing the Recommendations tab
  const scenarioRows = useMemo(() => {
    if (route !== 'recommended-rivens' || !selectedWeapon) return [];
    const curBuild = builds[selectedBuildIndex] ?? builds[0] ?? null;
    return evaluateScenarioMatrix(selectedWeapon, compatibleActiveRiven, curBuild, enemy, sim);
  }, [route, selectedWeapon, compatibleActiveRiven, builds, selectedBuildIndex, enemy, sim]);

  const persistSessionSnapshot = (nextWeaponId: string, nextRiven: Riven | null, nextObj: OptimizationObjective = objective) => {
    const w = getWeaponById(nextWeaponId);
    if (!w) return;
    const snap: LastSessionSnapshot = {
      weaponId: w.id,
      weaponName: w.name,
      riven: nextRiven,
      objective: nextObj,
      updatedAt: Date.now(),
    };
    saveLastSession(snap);
    setLastSession(snap);
  };

  const handleWeaponChange = (newId: string) => {
    const nextW = getWeaponById(newId);
    if (!nextW) return;
    setWeaponId(newId);
    setManualOverrideBuilds(null);
    setSelectedBuildIndex(0);
    // Clear incompatible Rivens safely — never silently load a theoretical preset god-roll
    if (activeRiven && activeRiven.weaponId !== newId) {
      const oldName = activeRiven.rivenName || activeRiven.weaponName;
      setActiveRiven(null);
      setWeaponChangeNotice(
        `Removed "${oldName}" because it belongs to ${activeRiven.weaponName}, not ${nextW.name}. Supply a ${nextW.name} Riven or optimize without one.`
      );
      setTimeout(() => setWeaponChangeNotice(null), 5000);
      if (rivenLabStep === 'optimize') {
        setRivenLabStep('input');
      }
    }
    const defaultEvos: Record<number, string> = {};
    if (nextW.incarnonEvolutions) {
      for (const evo of nextW.incarnonEvolutions) {
        if (!defaultEvos[evo.tier]) defaultEvos[evo.tier] = evo.name;
      }
    }
    setSim((prev) => ({ ...prev, activeIncarnonEvolutions: defaultEvos }));
  };

  const handleSimChange = (patch: Partial<SimulationConfig>) => {
    setSim((prev) => ({ ...prev, ...patch }));
  };

  const handleOptimize = () => {
    if (!selectedWeapon) {
      setRivenLabStep('input');
      navigate('optimizer');
      return;
    }
    setManualOverrideBuilds(null);
    setSelectedBuildIndex(0);
    setRivenLabStep('optimize');
    persistSessionSnapshot(selectedWeapon.id, compatibleActiveRiven, objective);
    navigate('optimizer');
  };

  const handleConfirmRiven = (riven: Riven, jumpToOptimizer = false) => {
    const targetId = riven.weaponId && getWeaponById(riven.weaponId) ? riven.weaponId : weaponId;
    if (!targetId) return;
    const confirmed: Riven = { ...riven, confirmed: true };
    if (targetId !== weaponId) {
      const nextW = getWeaponById(targetId);
      setWeaponId(targetId);
      if (nextW?.incarnonEvolutions) {
        const defaultEvos: Record<number, string> = {};
        for (const evo of nextW.incarnonEvolutions) {
          if (!defaultEvos[evo.tier]) defaultEvos[evo.tier] = evo.name;
        }
        setSim((prev) => ({ ...prev, activeIncarnonEvolutions: defaultEvos }));
      }
    }
    setActiveRiven(confirmed);
    setWeaponChangeNotice(null);
    setManualOverrideBuilds(null);
    setSelectedBuildIndex(0);
    if (confirmed.source !== 'preset') {
      persistSessionSnapshot(targetId, confirmed, objective);
    }
    if (jumpToOptimizer) {
      setRivenLabStep('optimize');
      navigate('optimizer');
    }
  };

  const handleResumeLastSession = () => {
    if (!lastSession || !getWeaponById(lastSession.weaponId)) return;
    setWeaponId(lastSession.weaponId);
    setActiveRiven(lastSession.riven ?? null);
    if (lastSession.objective) {
      setObjective(lastSession.objective as OptimizationObjective);
    }
    setManualOverrideBuilds(null);
    setSelectedBuildIndex(0);
    setRivenLabStep('optimize');
    navigate('optimizer');
  };

  const handleLoadDemoExample = () => {
    const demo = PRESET_RIVENS['laetum'] ?? Object.values(PRESET_RIVENS)[0];
    if (!demo) return;
    handleConfirmRiven({ ...demo, source: 'preset' }, true);
  };

  const handleToggleFavoriteWeapon = (id: string) => {
    setFavoriteWeapons((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavoriteWeapons(next);
      return next;
    });
  };

  const handleSaveFavoriteRiven = (riven: Riven) => {
    setFavoriteRivens((prev) => {
      const next = [riven, ...prev.filter((r) => r.id !== riven.id)];
      saveFavoriteRivens(next);
      return next;
    });
  };

  const handleDeleteFavoriteRiven = (id: string) => {
    setFavoriteRivens((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveFavoriteRivens(next);
      return next;
    });
  };

  const updateComparisonState = (updater: (prev: ComparisonEntry[]) => ComparisonEntry[]) => {
    setComparisonEntries((prev) => {
      const next = updater(prev);
      saveComparisonEntries(next);
      return next;
    });
  };

  const handleAddComparisonEntry = (entry: ComparisonEntry) => {
    updateComparisonState((prev) => [...prev, entry]);
  };

  const handleUpdateComparisonEntry = (
    id: string,
    patch: Partial<ComparisonEntry> | ((prev: ComparisonEntry) => ComparisonEntry)
  ) => {
    updateComparisonState((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return typeof patch === 'function' ? patch(item) : { ...item, ...patch, updatedAt: Date.now() };
      })
    );
  };

  const handleRemoveComparisonEntry = (id: string) => {
    updateComparisonState((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearComparisonEntries = () => {
    updateComparisonState(() => []);
  };

  const handleAddRivenToComparison = (riven: Riven, sourceType: ComparisonEntry['sourceType'] = 'manual', isOriginal?: boolean) => {
    updateComparisonState((prev) => {
      const nextEntry: ComparisonEntry = {
        id: `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: riven.label || riven.rivenName || `Roll #${prev.length + 1}`,
        isOriginal: isOriginal ?? prev.length === 0,
        sourceType,
        riven: { ...riven },
        ocrStatus: riven.confirmed ? 'verified' : 'needs_review',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      return [...prev, nextEntry];
    });
  };

  const handleSaveBuild = (build: OptimizedBuild) => {
    if (!selectedWeapon) return;
    const newEntry: SavedBuild = {
      id: `save-${Date.now()}`,
      title: `${selectedWeapon.name} — ${build.name.replace('Top Build — ', '')}`,
      isUserCreated: Boolean(build.isUserBuild),
      weaponId: selectedWeapon.id,
      weaponName: selectedWeapon.name,
      objective: build.objective,
      enemyId: enemy.id,
      enemyLevel: sim.enemyLevel,
      steelPath: sim.steelPath,
      modIds: build.slots.map((s) => s.mod?.id).filter(Boolean) as string[],
      modRanks: build.slots.reduce<Record<string, number>>((acc, s) => {
        if (s.mod) acc[s.mod.id] = s.rank ?? s.mod.maxRank;
        return acc;
      }, {}),
      riven: activeRiven,
      totalDps: build.breakdown.totalEffectiveDps,
      burstDps: build.breakdown.burstDpsEffective,
      singleShot: build.breakdown.singleShotEffective,
      critChance: build.breakdown.critChance,
      critMultiplier: build.breakdown.critMultiplier,
      statusChance: build.breakdown.statusChancePerPellet,
      formaRequired: build.formaRequired,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSavedBuilds((prev) => {
      const next = [newEntry, ...prev];
      saveBuildsList(next);
      return next;
    });
  };

  const handleLoadSavedBuild = (saved: SavedBuild) => {
    const targetWeapon = getWeaponById(saved.weaponId);
    if (!targetWeapon) return;
    setWeaponId(saved.weaponId);
    setObjective(saved.objective);
    setActiveRiven(saved.riven);
    setSim((prev) => ({
      ...prev,
      enemyId: saved.enemyId,
      enemyLevel: saved.enemyLevel,
      steelPath: saved.steelPath,
    }));

    const targetEnemy = getEnemyById(saved.enemyId) ?? enemy;
    const rawSlots: EquippedSlot[] = [];
    if (saved.riven) {
      rawSlots.push({ slotIndex: 0, isRiven: true, riven: saved.riven, effectiveDrain: saved.riven.drain });
    }
    saved.modIds.forEach((mid) => {
      const mod = getModById(mid);
      if (mod && rawSlots.length < 8) {
        const rank = Math.max(0, Math.min(saved.modRanks?.[mid] ?? mod.maxRank, mod.maxRank));
        rawSlots.push({ slotIndex: rawSlots.length, mod, rank, effectiveDrain: mod.baseDrain + rank });
      }
    });
    const { updatedSlots, totalCapacityUsed, formaRequired, polarityPlan } = assignPolaritiesAndForma(
      rawSlots,
      targetWeapon.polaritySlots ?? []
    );
    const bd = calculateWeaponDamage(targetWeapon, updatedSlots, targetEnemy, {
      ...sim,
      enemyId: saved.enemyId,
      enemyLevel: saved.enemyLevel,
      steelPath: saved.steelPath,
    }, saved.objective);
    const restored: OptimizedBuild = {
      id: `restored-${saved.id}`,
      rank: 1,
      name: saved.title,
      objective: saved.objective,
      weaponId: targetWeapon.id,
      slots: updatedSlots,
      totalCapacityUsed,
      capacityLimit: 60,
      formaRequired,
      polarityPlan,
      breakdown: bd,
      synergies: ['Loaded from Saved Builds'],
      explanation: 'Saved configuration restored from local browser storage.',
      isUserBuild: saved.isUserCreated,
      createdAt: saved.createdAt,
    };
    setManualOverrideBuilds([restored]);
    setSelectedBuildIndex(0);
    setRivenLabStep('optimize');
    navigate('optimizer');
  };

  const handleRenameBuild = (id: string, title: string) => {
    setSavedBuilds((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, title, updatedAt: Date.now() } : b));
      saveBuildsList(next);
      return next;
    });
  };

  const handleDuplicateBuild = (b: SavedBuild) => {
    const copy: SavedBuild = {
      ...b,
      id: `save-${Date.now()}`,
      title: `${b.title} (Copy)`,
      isUserCreated: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSavedBuilds((prev) => {
      const next = [copy, ...prev];
      saveBuildsList(next);
      return next;
    });
  };

  const handleDeleteBuild = (id: string) => {
    setSavedBuilds((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBuildsList(next);
      return next;
    });
  };

  const handleUpdateBuildSlot = (idx: number, updated: OptimizedBuild) => {
    setManualOverrideBuilds((prev) => {
      const base = [...(prev ?? autoBuilds)];
      base[idx] = updated;
      return base;
    });
  };

  const topSection = getTopSection(route);
  const inRivenLab = isRivenLabRoute(route);
  const showSidePanel = route === 'optimizer' && rivenLabStep === 'optimize' && Boolean(selectedWeapon && rivenProfile);

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0d10] text-[#e5e9ee] overflow-x-clip">
      {/* Clean Single-Row Top Navigation */}
      <header className="sticky top-0 z-30 h-14 px-3 sm:px-5 lg:px-6 bg-[#0d1014]/95 backdrop-blur border-b border-[#222831]">
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-3">
          {/* Brand + Mobile menu button */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden wf-btn wf-btn-ghost p-1.5"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('optimizer')}
              className="font-display text-base sm:text-xl font-bold tracking-[0.04em] uppercase text-[#e5e9ee] hover:text-white transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6ea8ba] focus-visible:outline-offset-2 rounded"
            >
              Warframe Riven Lab
            </button>
          </div>

          {/* Primary Navigation (5 clear destinations) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center h-full gap-1 text-xs font-medium">
            {TOP_NAV.map((item) => {
              const active = topSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`h-full px-3.5 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#6ea8ba] focus-visible:outline-offset-[-2px] ${
                    active
                      ? 'text-[#f2f6f8] shadow-[inset_0_-2px_0_#6ea8ba]'
                      : 'text-[#939eac] hover:text-[#e5e9ee]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'compare' && comparisonEntries.length > 0 && (
                    <span className="font-mono text-[10px] tabular-nums text-[#6ea8ba]">
                      {comparisonEntries.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right actions: optional mobile panel trigger + Ko-fi support button */}
          <div className="flex items-center gap-2 shrink-0">
            {showSidePanel && (
              <button
                type="button"
                onClick={() => setMobilePanelOpen(true)}
                aria-label="Open Recommended Riven Stats panel"
                className="xl:hidden wf-btn wf-btn-secondary p-2"
              >
                <PanelRight className="w-4 h-4" />
              </button>
            )}
            <DonateButton variant="header" />
          </div>
        </div>
      </header>

      {/* Secondary Navigation inside Riven Lab */}
      {inRivenLab && (
        <div className="bg-[#0e1116] border-b border-[#222831] px-3 sm:px-5 lg:px-6">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            <nav aria-label="Riven Lab workspace" className="flex items-center gap-1 overflow-x-auto">
              {RIVEN_LAB_TABS.map((tab) => {
                const active = route === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => navigate(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`wf-subtab px-3 py-2.5 text-xs ${active ? 'wf-subtab-active' : ''}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => navigate('riven-analyzer')}
              aria-current={route === 'riven-analyzer' ? 'page' : undefined}
              className={`wf-btn h-8 px-3 my-1.5 ${
                route === 'riven-analyzer' ? 'wf-btn-primary' : 'wf-btn-secondary'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Scan / Edit Riven</span>
              <span className="sm:hidden">Scan</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto flex gap-5 px-3 sm:px-5 lg:px-6 py-4 sm:py-5">
        <div className="flex-1 min-w-0 space-y-4">
          {weaponChangeNotice && (
            <div className="text-xs text-[#fde68a] bg-[#241c0d] border border-[#7a581c] px-3 py-2 rounded-[2px]">
              {weaponChangeNotice}
            </div>
          )}

          {(route === 'optimizer' || route === 'riven-analyzer') && (
            <RivenWorkflowStepper
              activeStep={route === 'riven-analyzer' ? (rivenLabStep === 'optimize' ? 'input' : rivenLabStep) : rivenLabStep}
              hasActiveRiven={Boolean(compatibleActiveRiven)}
              hasDraft={Boolean(activeRiven)}
              onSelectStep={(step) => {
                setRivenLabStep(step);
                if (step === 'optimize' && route !== 'optimizer') {
                  navigate('optimizer');
                } else if (step !== 'optimize' && route !== 'optimizer') {
                  navigate('optimizer');
                }
              }}
            />
          )}

          {route === 'optimizer' && (rivenLabStep !== 'optimize' || !selectedWeapon) && (
            <RivenWorkflowPanel
              step={rivenLabStep === 'verify' ? 'verify' : 'input'}
              weapon={selectedWeapon}
              weapons={WEAPONS_DATABASE}
              currentRiven={compatibleActiveRiven}
              lastSession={lastSession}
              onStepChange={setRivenLabStep}
              onWeaponChange={handleWeaponChange}
              onConfirmRiven={handleConfirmRiven}
              onOptimizeWithoutRiven={() => {
                setActiveRiven(null);
                if (selectedWeapon) setRivenLabStep('optimize');
              }}
              onLoadExampleRiven={(r) => handleConfirmRiven(r, true)}
              onResumeLastSession={handleResumeLastSession}
              onSaveFavoriteRiven={handleSaveFavoriteRiven}
              onAddToComparison={(r) => handleAddRivenToComparison(r, r.source === 'ocr' ? 'screenshot' : 'manual')}
            />
          )}

          {route === 'optimizer' && rivenLabStep === 'optimize' && selectedWeapon && (
            <WeaponOptimizerView
              weapon={selectedWeapon}
              weapons={WEAPONS_DATABASE}
              enemies={ENEMIES_DATABASE}
              enemy={enemy}
              sim={sim}
              objective={objective}
              activeRiven={compatibleActiveRiven}
              noRivenBaseline={noRivenBaseline}
              rivenImpact={rivenImpact}
              builds={builds}
              selectedBuildIndex={selectedBuildIndex}
              isFavorite={favoriteWeapons.includes(selectedWeapon.id)}
              onWeaponChange={handleWeaponChange}
              onObjectiveChange={setObjective}
              onSimChange={handleSimChange}
              onOptimize={handleOptimize}
              onSelectBuild={setSelectedBuildIndex}
              onOpenRivenEditor={() => setRivenLabStep(compatibleActiveRiven ? 'verify' : 'input')}
              onClearRiven={() => {
                setActiveRiven(null);
                setRivenLabStep('input');
              }}
              onCompareRiven={(r) => {
                handleAddRivenToComparison(r, r.source === 'ocr' ? 'screenshot' : 'manual', true);
                navigate('riven-comparison');
              }}
              onLoadRiven={(r) => handleConfirmRiven(r, true)}
              onToggleFavorite={() => handleToggleFavoriteWeapon(selectedWeapon.id)}
              onSaveBuild={handleSaveBuild}
              onUpdateBuildSlot={handleUpdateBuildSlot}
            />
          )}

          {route === 'riven-analyzer' && (
            <RivenWorkflowPanel
              step={rivenLabStep === 'verify' ? 'verify' : 'input'}
              weapon={selectedWeapon}
              weapons={WEAPONS_DATABASE}
              currentRiven={compatibleActiveRiven}
              lastSession={lastSession}
              onStepChange={(step) => {
                setRivenLabStep(step);
                if (step === 'optimize') navigate('optimizer');
              }}
              onWeaponChange={handleWeaponChange}
              onConfirmRiven={handleConfirmRiven}
              onOptimizeWithoutRiven={() => {
                setActiveRiven(null);
                setRivenLabStep(selectedWeapon ? 'optimize' : 'input');
                navigate('optimizer');
              }}
              onLoadExampleRiven={(r) => handleConfirmRiven(r, true)}
              onResumeLastSession={handleResumeLastSession}
              onSaveFavoriteRiven={handleSaveFavoriteRiven}
              onAddToComparison={(r) => handleAddRivenToComparison(r, r.source === 'ocr' ? 'screenshot' : 'manual')}
            />
          )}

          {route === 'recommended-rivens' && (
            selectedWeapon && rivenProfile ? (
              <RecommendedRivensFullView
                weapon={selectedWeapon}
                weapons={WEAPONS_DATABASE}
                enemy={enemy}
                profile={rivenProfile}
                objective={objective}
                confirmedRiven={compatibleActiveRiven}
                rivenImpact={rivenImpact}
                scenarioRows={scenarioRows}
                onWeaponChange={handleWeaponChange}
                onObjectiveChange={setObjective}
                onLoadScenarioBuild={(obj) => {
                  setObjective(obj);
                  setSelectedBuildIndex(0);
                  setRivenLabStep('optimize');
                  navigate('optimizer');
                }}
                onLoadHypothetical={(r) => handleConfirmRiven(r, true)}
              />
            ) : (
              <section className="arsenal-panel rounded-[2px] p-6 space-y-3">
                <h1 className="font-display text-2xl font-bold text-[#f1f6fb]">No Weapon Selected Yet</h1>
                <p className="text-sm text-[#939eac]">
                  Supply your Riven first (or browse the Database to choose a weapon) to view theoretical Riven recommendations.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => navigate('optimizer')} className="wf-btn wf-btn-primary h-9 px-4">
                    Supply Your Riven
                  </button>
                  <button type="button" onClick={() => navigate('weapon-database')} className="wf-btn wf-btn-secondary h-9 px-4">
                    Browse Database
                  </button>
                  <button type="button" onClick={handleLoadDemoExample} className="wf-btn wf-btn-ghost h-9 px-3">
                    Load Demonstration Example
                  </button>
                </div>
              </section>
            )
          )}

          {route === 'reroll-assistant' && (
            selectedWeapon && rivenProfile ? (
              <RivenRerollView
                weapon={selectedWeapon}
                enemy={enemy}
                sim={sim}
                objective={objective}
                currentRiven={compatibleActiveRiven}
                profile={rivenProfile}
                onApplyRivenToOptimizer={(r) => handleConfirmRiven(r, true)}
                onSendToComparison={(hypo) => {
                  if (compatibleActiveRiven && !comparisonEntries.some((e) => e.riven.id === compatibleActiveRiven.id)) {
                    handleAddRivenToComparison({ ...compatibleActiveRiven, label: 'Original Roll' }, compatibleActiveRiven.source === 'ocr' ? 'screenshot' : 'manual', true);
                  }
                  handleAddRivenToComparison(hypo, 'hypothetical', false);
                  navigate('riven-comparison');
                }}
              />
            ) : (
              <section className="arsenal-panel rounded-[2px] p-6 space-y-3">
                <h1 className="font-display text-2xl font-bold text-[#f1f6fb]">Reroll Assistant Needs a Weapon</h1>
                <p className="text-sm text-[#939eac]">
                  Paste, upload, or enter your Riven first so the Reroll Assistant evaluates rolls against your actual weapon.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => navigate('optimizer')} className="wf-btn wf-btn-primary h-9 px-4">
                    Supply Your Riven
                  </button>
                  <button type="button" onClick={() => navigate('weapon-database')} className="wf-btn wf-btn-secondary h-9 px-4">
                    Browse Database
                  </button>
                </div>
              </section>
            )
          )}

          {route === 'riven-comparison' && (
            <RivenComparisonView
              weapon={selectedWeapon ?? WEAPONS_DATABASE[0]}
              weapons={WEAPONS_DATABASE}
              enemies={ENEMIES_DATABASE}
              enemy={enemy}
              sim={sim}
              objective={objective}
              entries={comparisonEntries}
              onWeaponChange={handleWeaponChange}
              onObjectiveChange={setObjective}
              onSimChange={handleSimChange}
              onAddEntry={handleAddComparisonEntry}
              onUpdateEntry={handleUpdateComparisonEntry}
              onRemoveEntry={handleRemoveComparisonEntry}
              onClearEntries={handleClearComparisonEntries}
              onLoadWinner={(r) => handleConfirmRiven(r, true)}
            />
          )}

          {route === 'enemy-simulator' && (
            selectedWeapon ? (
              <EnemySimulatorView
                weapon={selectedWeapon}
                enemies={ENEMIES_DATABASE}
                enemy={enemy}
                sim={sim}
                activeBuild={builds[selectedBuildIndex] ?? builds[0]}
                onSimChange={handleSimChange}
              />
            ) : (
              <section className="arsenal-panel rounded-[2px] p-6 space-y-3">
                <h1 className="font-display text-2xl font-bold text-[#f1f6fb]">Enemy Simulator Needs an Active Build</h1>
                <p className="text-sm text-[#939eac]">
                  Supply your Riven or select a weapon from the Database to simulate armor DR, shields, and time-to-kill curves.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => navigate('optimizer')} className="wf-btn wf-btn-primary h-9 px-4">
                    Supply Your Riven
                  </button>
                  <button type="button" onClick={() => navigate('weapon-database')} className="wf-btn wf-btn-secondary h-9 px-4">
                    Browse Database
                  </button>
                </div>
              </section>
            )
          )}

          {route === 'damage-calculator' && (
            <DamageCalculatorView
              weapon={selectedWeapon}
              activeBuild={selectedWeapon ? builds[selectedBuildIndex] ?? builds[0] : undefined}
            />
          )}

          {route === 'build-database' && (
            <BuildDatabaseView
              savedBuilds={savedBuilds}
              favoriteWeapons={favoriteWeapons}
              favoriteRivens={favoriteRivens}
              weapons={WEAPONS_DATABASE}
              onLoadBuild={handleLoadSavedBuild}
              onRenameBuild={handleRenameBuild}
              onDuplicateBuild={handleDuplicateBuild}
              onDeleteBuild={handleDeleteBuild}
              onSelectWeapon={(id) => {
                handleWeaponChange(id);
                navigate('optimizer');
              }}
              onLoadRiven={(r) => {
                setWeaponId(r.weaponId);
                handleConfirmRiven(r, true);
              }}
              onDeleteFavoriteRiven={handleDeleteFavoriteRiven}
            />
          )}

          {route === 'weapon-database' && (
            <WeaponDatabaseView
              weapons={WEAPONS_DATABASE}
              favoriteWeapons={favoriteWeapons}
              onSelectWeapon={(id) => {
                handleWeaponChange(id);
                navigate('optimizer');
              }}
              onToggleFavorite={handleToggleFavoriteWeapon}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              dataStatus={dataStatus}
              savedBuildCount={savedBuilds.length}
              favoriteWeaponCount={favoriteWeapons.length}
              favoriteRivenCount={favoriteRivens.length}
              comparisonEntryCount={comparisonEntries.length}
              onRestoreLibrary={(restored) => {
                setSavedBuilds(restored.savedBuilds);
                setFavoriteWeapons(restored.favoriteWeapons);
                setFavoriteRivens(restored.favoriteRivens);
                setComparisonEntries(restored.comparisonEntries);
              }}
              onClearLocal={() => {
                setSavedBuilds([]);
                setFavoriteRivens([]);
                setComparisonEntries([]);
              }}
            />
          )}
        </div>

        {/* Optional Desktop Recommendations Summary Panel inside Optimizer */}
        {showSidePanel && selectedWeapon && rivenProfile && (
          <div className="hidden xl:block w-[290px] shrink-0 sticky top-[76px] max-h-[calc(100vh-96px)]">
            <RecommendedRivenPanel
              weapon={selectedWeapon}
              profile={rivenProfile}
              objective={objective}
              onObjectiveChange={setObjective}
              onTestCombo={(r) => handleConfirmRiven(r, true)}
              onOpenFullView={() => navigate('recommended-rivens')}
            />
          </div>
        )}
      </main>

      {/* Clean Footer with optional Ko-fi support link */}
      <footer className="border-t border-[#222831] bg-[#0d1014] px-4 sm:px-6 py-5 mt-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 text-xs text-[#939eac] max-w-2xl">
            <div className="font-medium text-[#e5e9ee]">
              Warframe Riven Lab
            </div>
            <p className="leading-relaxed">
              {WEAPONS_DATABASE.length} Riven-compatible weapons · {MODS_DATABASE.length} optimizer-calculated mods · {FULL_MODS_CATALOG.length.toLocaleString()} total searchable mods. Runs locally in your browser — screenshots and builds are never uploaded. Unofficial fan utility, not affiliated with Digital Extremes.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-1 shrink-0">
            <DonateButton variant="full" />
            <span className="text-[11px] text-[#687382]">Optional donation — free forever</span>
          </div>
        </div>
      </footer>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div role="dialog" aria-modal="true" aria-label="Navigation menu" className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-72 max-w-[82vw] bg-[#0d1014] border-r border-[#222831] p-4 flex flex-col gap-1 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#222831]">
              <span className="font-display text-lg font-bold tracking-wide uppercase text-[#e5e9ee]">Warframe Riven Lab</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="wf-btn wf-btn-ghost p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {TOP_NAV.map((item) => {
                const active = topSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm wf-nav-item ${
                      active ? 'wf-nav-item-active' : ''
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'compare' && comparisonEntries.length > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[#6ea8ba]">
                        {comparisonEntries.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#222831] space-y-0.5">
              <div className="px-3 pb-1 text-[11px] font-medium text-[#687382]">Riven Lab</div>
              {[...RIVEN_LAB_TABS, { id: 'riven-analyzer' as AppRoute, label: 'Scan / Edit Riven' }].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate(sub.id)}
                  className={`w-full text-left px-3 py-2 text-xs wf-nav-item ${
                    route === sub.id ? 'wf-nav-item-active' : ''
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Mobile Recommended Riven Panel Drawer */}
      {mobilePanelOpen && selectedWeapon && rivenProfile && (
        <div role="dialog" aria-modal="true" aria-label="Recommended Riven Stats drawer" className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div className="flex-1 bg-black/70" onClick={() => setMobilePanelOpen(false)} />
          <div className="w-[330px] max-w-[90vw] bg-[#0d1014] border-l border-[#222831] flex flex-col">
            <div className="p-2 flex justify-end border-b border-[#222831]">
              <button
                type="button"
                onClick={() => setMobilePanelOpen(false)}
                aria-label="Close Recommended Riven Stats"
                className="wf-btn wf-btn-ghost p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <RecommendedRivenPanel
                weapon={selectedWeapon}
                profile={rivenProfile}
                objective={objective}
                onObjectiveChange={setObjective}
                onTestCombo={(r) => {
                  handleConfirmRiven(r, true);
                  setMobilePanelOpen(false);
                }}
                onOpenFullView={() => {
                  navigate('recommended-rivens');
                  setMobilePanelOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
