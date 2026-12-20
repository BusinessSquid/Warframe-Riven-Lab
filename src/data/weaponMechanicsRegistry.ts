import type { Weapon } from '../types/warframe';

export type GunCoMode =
  | 'additive'
  | 'multiplicative'
  | 'direct_only_additive'
  | 'direct_only_multiplicative'
  | 'none';

export interface RadialFalloffProfile {
  radiusMeters: number;
  falloffPct: number; // 0..1 (e.g. 0.9 = loses 90% at outer edge, retaining 10%)
  verified: boolean;
  sourceNote: string;
}

export interface WeaponMechanicProfile {
  weaponId: string;
  gunCoMode: GunCoMode;
  directDamageShare: number; // 0..1 fraction of total shot damage that is direct impact vs radial explosion
  radialProfile?: RadialFalloffProfile;
  verified: boolean;
  notes: string;
  sourceUrl?: string;
}

/**
 * Compact, typed registry of verified Warframe weapon-specific GunCO / Galvanized Aptitude
 * and direct-vs-radial explosion behavior.
 *
 * Avoids scattering weapon ID conditionals across damageEngine.ts.
 * Verified 2026-12-20 against https://wiki.warframe.com/w/Galvanized_Aptitude and weapon pages.
 */
export const WEAPON_MECHANICS_REGISTRY: Record<string, WeaponMechanicProfile> = {
  'torid-incarnon': {
    weaponId: 'torid-incarnon',
    gunCoMode: 'direct_only_multiplicative',
    directDamageShare: 0.75,
    radialProfile: {
      radiusMeters: 4.0,
      falloffPct: 0.5,
      verified: false,
      sourceNote: 'Estimated chain/cloud spread profile; Incarnon flat base damage perks are excluded from GunCO.',
    },
    verified: true,
    notes: 'Direct primary beam benefits from multiplicative GunCO; chain spread and Incarnon flat base evolution bonuses do not scale identically.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  'latron-prime-incarnon': {
    weaponId: 'latron-prime-incarnon',
    gunCoMode: 'direct_only_multiplicative',
    directDamageShare: 0.45,
    radialProfile: {
      radiusMeters: 5.0,
      falloffPct: 0.7,
      verified: false,
      sourceNote: 'Estimated Incarnon shrapnel AoE radius/falloff; direct projectile hit receives Multi-CO, radial shrapnel does not.',
    },
    verified: true,
    notes: 'Direct projectile impact receives multiplicative Galvanized Aptitude; radial shrapnel explosion is excluded from GunCO.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  'burston-prime-incarnon': {
    weaponId: 'burston-prime-incarnon',
    gunCoMode: 'direct_only_additive',
    directDamageShare: 0.6,
    radialProfile: {
      radiusMeters: 4.0,
      falloffPct: 0.6,
      verified: false,
      sourceNote: 'Estimated Incarnon explosive bolt radius; GunCO applies additively to direct hit only.',
    },
    verified: true,
    notes: 'Incarnon bolts split direct hit (additive GunCO) from radial blast (excluded from GunCO).',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  laetum: {
    weaponId: 'laetum',
    gunCoMode: 'direct_only_multiplicative',
    directDamageShare: 0.75,
    radialProfile: {
      radiusMeters: 3.0,
      falloffPct: 0.5,
      verified: false,
      sourceNote: 'Estimated Incarnon small AoE splash; direct hit receives GunCO, splash does not.',
    },
    verified: true,
    notes: 'Direct hit benefits from Galvanized Shot; radial splash and Incarnon flat damage evolutions do not multiply with GunCO.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Shot',
  },
  phenmor: {
    weaponId: 'phenmor',
    gunCoMode: 'multiplicative',
    directDamageShare: 1.0,
    verified: true,
    notes: 'Direct projectile/Incarnon beam benefits from multiplicative Galvanized Aptitude (flat evolution base damage excluded).',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  felarx: {
    weaponId: 'felarx',
    gunCoMode: 'multiplicative',
    directDamageShare: 1.0,
    verified: true,
    notes: 'Direct shotgun pellets benefit from multiplicative Galvanized Savvy.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Savvy',
  },
  nataruk: {
    weaponId: 'nataruk',
    gunCoMode: 'additive',
    directDamageShare: 1.0,
    verified: true,
    notes: 'Standard additive Galvanized Aptitude scaling; infinite body punch-through applies cleanly on line shots.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  'kuva-bramma': {
    weaponId: 'kuva-bramma',
    gunCoMode: 'direct_only_additive',
    directDamageShare: 0.1,
    radialProfile: {
      radiusMeters: 8.3,
      falloffPct: 0.9,
      verified: true,
      sourceNote: 'Verified Warframe Wiki: 8.3m main explosion radius, 90% max radial falloff (cluster bombs excluded).',
    },
    verified: true,
    notes: 'Deals ~90% radial AoE damage which ignores Galvanized Aptitude completely; only direct arrow impact scales.',
    sourceUrl: 'https://wiki.warframe.com/w/Kuva_Bramma',
  },
  'kuva-zarr': {
    weaponId: 'kuva-zarr',
    gunCoMode: 'direct_only_additive',
    directDamageShare: 0.15,
    radialProfile: {
      radiusMeters: 4.9,
      falloffPct: 0.7,
      verified: true,
      sourceNote: 'Verified Warframe Wiki (Cannon mode): 4.9m initial blast, 70% radial falloff (0–7m linear). Cluster bomblets excluded.',
    },
    verified: true,
    notes: 'Cannon radial blast ignores GunCO; direct impact portion is small.',
    sourceUrl: 'https://wiki.warframe.com/w/Kuva_Zarr',
  },
  'kuva-tonkor': {
    weaponId: 'kuva-tonkor',
    gunCoMode: 'direct_only_additive',
    directDamageShare: 0.15,
    radialProfile: {
      radiusMeters: 7.0,
      falloffPct: 0.7,
      verified: true,
      sourceNote: 'Verified Warframe Wiki: 7.0m explosion radius, 70% linear falloff across 0–7m.',
    },
    verified: true,
    notes: 'Grenade radial blast ignores GunCO; only direct grenade hit scales.',
    sourceUrl: 'https://wiki.warframe.com/w/Kuva_Tonkor',
  },
  'rubico-prime': {
    weaponId: 'rubico-prime',
    gunCoMode: 'additive',
    directDamageShare: 1.0,
    verified: true,
    notes: 'Hitscan sniper rifle: standard additive Galvanized Aptitude scaling.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  'tiberon-prime': {
    weaponId: 'tiberon-prime',
    gunCoMode: 'additive',
    directDamageShare: 1.0,
    verified: true,
    notes: 'Hitscan burst/auto rifle: standard additive Galvanized Aptitude scaling.',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
};

/**
 * Resolves the weapon's GunCO and direct-vs-radial mechanic profile.
 * Falls back cleanly to conservative, labeled rules when a weapon is not in the curated registry.
 */
export function resolveWeaponMechanicProfile(weapon: Weapon): WeaponMechanicProfile {
  const registered = WEAPON_MECHANICS_REGISTRY[weapon.id];
  if (registered) return registered;

  const isMelee = weapon.category === 'Melee' || weapon.modClass === 'Melee';
  if (isMelee) {
    return {
      weaponId: weapon.id,
      gunCoMode: 'additive',
      directDamageShare: 1.0,
      verified: true,
      notes: 'Melee Condition Overload stacks additively with base melee damage mods.',
      sourceUrl: 'https://wiki.warframe.com/w/Condition_Overload',
    };
  }

  const isExplosive = weapon.mechanics.includes('explosive');
  const isAoE = weapon.mechanics.includes('aoe');
  const hasMultFlag = weapon.mechanics.includes('galvanizedAptitudeMultiplicative');

  if (isExplosive) {
    return {
      weaponId: weapon.id,
      gunCoMode: 'direct_only_additive',
      directDamageShare: 0.15,
      radialProfile: {
        radiusMeters: 6.0,
        falloffPct: 0.7,
        verified: false,
        sourceNote: 'Estimated explosive radius/falloff (exact weapon profile not in registry).',
      },
      verified: false,
      notes: 'Default explosive fallback: GunCO excludes radial explosion (~85% estimated radial share).',
    };
  }

  if (hasMultFlag && !isAoE) {
    return {
      weaponId: weapon.id,
      gunCoMode: 'multiplicative',
      directDamageShare: 1.0,
      verified: false,
      notes: 'Weapon flagged as multiplicative GunCO projectile.',
    };
  }

  if (weapon.projectileType === 'Projectile' && !isAoE) {
    return {
      weaponId: weapon.id,
      gunCoMode: 'multiplicative',
      directDamageShare: 1.0,
      verified: false,
      notes: 'Default projectile fallback (unverified per-weapon exception): modeled as multiplicative direct-hit GunCO.',
    };
  }

  if (isAoE) {
    return {
      weaponId: weapon.id,
      gunCoMode: 'direct_only_additive',
      directDamageShare: 0.6,
      radialProfile: {
        radiusMeters: 4.0,
        falloffPct: 0.5,
        verified: false,
        sourceNote: 'Estimated AoE radius/falloff (exact weapon profile not in registry).',
      },
      verified: false,
      notes: 'Default AoE fallback: GunCO applies additively to estimated 60% direct share only.',
    };
  }

  return {
    weaponId: weapon.id,
    gunCoMode: 'additive',
    directDamageShare: 1.0,
    verified: false,
    notes: 'Default hitscan/beam fallback: standard additive GunCO scaling.',
  };
}

// ── Extended Weapon Mechanics Classification & Objective Support ─────────────

import type {
  BuildObjectiveMeta,
  Enemy,
  MechanicSupportLevel,
  OptimizationObjective,
  ScenarioMetricKind,
  SimulationConfig,
} from '../types/warframe';
import { getAttenuationProfileForEnemy } from './attenuationProfiles';

export type WeaponDamageProfileClass =
  | 'crit'
  | 'status'
  | 'hybrid'
  | 'attrition'
  | 'aoe'
  | 'beam'
  | 'heavy_melee';

export interface ExtendedWeaponMechanicProfile extends WeaponMechanicProfile {
  profileClass: WeaponDamageProfileClass;
  headshotEligible: boolean;
  weakpointEligible: boolean;
  hasInnatePunchThrough: boolean;
  hasBeamRamp: boolean;
  hasRadialComponent: boolean;
  hasIncarnon: boolean;
  multishotNote: string;
  supportLevel: MechanicSupportLevel;
  defaultObjective: OptimizationObjective;
}

const ATTRITION_WEAPON_IDS = new Set(['laetum', 'phenmor', 'felarx']);

/**
 * Computes a complete, data-driven mechanic profile for any bundled weapon without duplicating weapon rows.
 * Combines the curated WEAPON_MECHANICS_REGISTRY with intrinsic weapon stats and tags.
 */
export function resolveExtendedWeaponProfile(weapon: Weapon): ExtendedWeaponMechanicProfile {
  const base = resolveWeaponMechanicProfile(weapon);
  const isMelee = weapon.category === 'Melee' || weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee';
  const isBeam = weapon.projectileType === 'Beam' || weapon.mechanics.includes('beam') || weapon.mechanics.includes('chainBeam');
  const isHeavyMelee = isMelee && weapon.mechanics.includes('heavyAttackFocused');
  const isAttrition = ATTRITION_WEAPON_IDS.has(weapon.id);
  const isRadialOnly = weapon.mechanics.includes('noHeadshot') || (weapon.mechanics.includes('explosive') && base.directDamageShare <= 0.2);
  const hasRadialComponent = base.directDamageShare < 0.99 || weapon.mechanics.includes('aoe') || weapon.mechanics.includes('explosive');
  const hasInnatePunchThrough = weapon.punchThrough > 0 || weapon.mechanics.includes('infiniteBodyPunchThrough');
  const hasIncarnon = Boolean(weapon.incarnonEvolutions && weapon.incarnonEvolutions.length > 0) || weapon.mechanics.includes('incarnonCapable');

  let profileClass: WeaponDamageProfileClass = 'hybrid';
  if (isAttrition) profileClass = 'attrition';
  else if (isHeavyMelee) profileClass = 'heavy_melee';
  else if (isRadialOnly) profileClass = 'aoe';
  else if (isBeam) profileClass = 'beam';
  else if (weapon.critChance >= 0.24 && weapon.statusChance < 0.20) profileClass = 'crit';
  else if (weapon.statusChance >= 0.28 && weapon.critChance < 0.18) profileClass = 'status';
  else profileClass = 'hybrid';

  const headshotEligible = !isMelee && !isRadialOnly;
  const weakpointEligible = !isMelee && !isRadialOnly;
  const supportLevel: MechanicSupportLevel = base.verified ? 'confirmed' : 'partial';

  let defaultObjective: OptimizationObjective = 'balanced_dps';
  if (isHeavyMelee) defaultObjective = 'melee_damage';
  else if (isRadialOnly) defaultObjective = 'radial_multi_target';
  else if (profileClass === 'status' || isBeam) defaultObjective = 'status_output';
  else if (profileClass === 'crit') defaultObjective = 'max_crit';
  else defaultObjective = 'balanced_dps';

  const multishotNote = isBeam
    ? 'Beams scale damage & status procs per tick continuously with multishot.'
    : weapon.modClass === 'Shotgun'
    ? 'Shotgun multishot multiplies base pellet count; status chance applies per pellet.'
    : 'Standard multiplicative projectile/pellet count scaling.';

  return {
    ...base,
    profileClass,
    headshotEligible,
    weakpointEligible,
    hasInnatePunchThrough,
    hasBeamRamp: isBeam,
    hasRadialComponent,
    hasIncarnon,
    multishotNote,
    supportLevel,
    defaultObjective,
  };
}

export function getDefaultObjectiveForWeapon(weapon: Weapon): OptimizationObjective {
  return resolveExtendedWeaponProfile(weapon).defaultObjective;
}

interface RawObjectiveDef {
  value: OptimizationObjective;
  label: string;
  shortLabel: string;
  description: string;
  metricKind: ScenarioMetricKind;
  metricLabel: string;
  defaultSupport: MechanicSupportLevel;
  assumptionsNote: string;
}

export const CORE_BUILD_OBJECTIVES: RawObjectiveDef[] = [
  {
    value: 'balanced_dps',
    label: 'Balanced Practical DPS',
    shortLabel: 'Balanced DPS',
    description: 'Balances sustained direct DPS, DoT output, and practical burst against the selected enemy.',
    metricKind: 'sustained_total_dps',
    metricLabel: 'Sustained + DoT DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Uses active enemy, level, Steel Path, hit location, and armor-strip settings.',
  },
  {
    value: 'burst_dps',
    label: 'Burst Direct Damage',
    shortLabel: 'Burst DPS',
    description: 'Maximizes immediate magazine fire-rate DPS before reload downtime.',
    metricKind: 'burst_dps',
    metricLabel: 'Burst Direct DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Excludes reload downtime; light DoT weighting.',
  },
  {
    value: 'sustained_dps',
    label: 'Sustained Direct DPS',
    shortLabel: 'Sustained DPS',
    description: 'Maximizes long-window direct DPS including magazine size and reload uptime.',
    metricKind: 'sustained_direct_dps',
    metricLabel: 'Sustained Direct DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Includes magazine & reload downtime across continuous firing.',
  },
  {
    value: 'max_crit',
    label: 'Critical-Hit Damage',
    shortLabel: 'Crit Damage',
    description: 'Prioritizes critical tier scaling, critical multiplier, and single-hit crit magnitude.',
    metricKind: 'single_shot',
    metricLabel: 'Avg Hit (Crit Focus)',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Uses exact expected crit-tier formula (yellow/orange/red+).',
  },
  {
    value: 'headshot_damage',
    label: 'Headshot Damage',
    shortLabel: 'Headshot',
    description: 'Evaluates 100% headshots including verified 2× critical-headshot multiplier and headshot mods.',
    metricKind: 'single_shot',
    metricLabel: 'Per-Shot Headshot',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Assumes 100% head hits on enemies with a head weak spot.',
  },
  {
    value: 'weakpoint_damage',
    label: 'Weak-Point Damage',
    shortLabel: 'Weak Point',
    description: 'Evaluates 100% weak-point hits (uses non-head rules when the enemy lacks a head).',
    metricKind: 'single_shot',
    metricLabel: 'Per-Shot Weak Pt',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Excludes 2× critical-headshot bonus on non-head weak points.',
  },
  {
    value: 'status_output',
    label: 'Status & DoT Output',
    shortLabel: 'Status / DoT',
    description: 'Prioritizes status proc frequency, Status Duration, Faction double-dip, and equilibrium DoTs.',
    metricKind: 'status_dot_dps',
    metricLabel: 'Eq. Status DoT DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Assumes continuous firing reaching steady-state DoT ticks.',
  },
  {
    value: 'heat_armor_strip',
    label: 'Heat Armor-Strip Sustained',
    shortLabel: 'Heat Strip',
    description: 'Evaluates ramp-averaged sustained DPS using the configured Heat proc time and enemy armor.',
    metricKind: 'sustained_total_dps',
    metricLabel: 'Heat-Ramp DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Uses exact Warframe Heat strip ramp (0%→50% over 2.0s), never instant max strip.',
  },
  {
    value: 'gas_area',
    label: 'Gas Area Damage (Est.)',
    shortLabel: 'Gas Area',
    description: 'Prioritizes Gas cloud DPS (0.5× base/tick, 3.0m + 0.3m/stack up to 6.0m) across grouped targets.',
    metricKind: 'gas_cloud_dps',
    metricLabel: 'Gas Cloud Est. DPS',
    defaultSupport: 'partial',
    assumptionsNote: 'Estimate: stationary linear cluster, continuous procs; primary & nearby counted separately.',
  },
  {
    value: 'blast_area',
    label: 'Blast Area Damage (Est.)',
    shortLabel: 'Blast Area',
    description: 'Prioritizes Update 36 Blast (1.5s fuse 0.3× primary; 10-stack 5.0m early AoE 3.0× nearby).',
    metricKind: 'blast_aoe_dps',
    metricLabel: 'Blast Est. DPS',
    defaultSupport: 'partial',
    assumptionsNote: 'Estimate: stationary cluster; avoids double-counting 3.0× AoE onto primary target.',
  },
  {
    value: 'gunco_synergy',
    label: 'GunCO / Galvanized Aptitude',
    shortLabel: 'GunCO Synergy',
    description: 'Evaluates Condition Overload / Galvanized Aptitude using weapon-specific direct-vs-radial rules.',
    metricKind: 'sustained_total_dps',
    metricLabel: 'GunCO-Weighted DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Applies active status count only to eligible direct damage share.',
  },
  {
    value: 'radial_multi_target',
    label: 'Radial / Multi-Target (Est.)',
    shortLabel: 'Radial / PT',
    description: 'Evaluates AoE linear radial falloff or deterministic line punch-through across targets.',
    metricKind: 'line_pt_damage',
    metricLabel: 'Multi-Target Est.',
    defaultSupport: 'partial',
    assumptionsNote: 'Estimate: uses wiki falloff where verified; simplified line punch-through (no 3D physics).',
  },
  {
    value: 'selected_enemy',
    label: 'Selected Enemy Adjusted',
    shortLabel: 'Selected Enemy',
    description: 'Optimizes total effective DPS strictly against the currently selected enemy, level, and defenses.',
    metricKind: 'sustained_total_dps',
    metricLabel: 'Enemy-Adj. DPS',
    defaultSupport: 'confirmed',
    assumptionsNote: 'Uses selected enemy resistances, armor, shields, level, and Steel Path modifiers.',
  },
  {
    value: 'boss_attenuation',
    label: 'Boss Attenuation (Est.)',
    shortLabel: 'Boss Atten.',
    description: 'Applies optional Update 40 MDPI/MDPS estimate proportional to scaled enemy Max HP.',
    metricKind: 'attenuated_dps',
    metricLabel: 'Attenuated DPS Est.',
    defaultSupport: 'partial',
    assumptionsNote: 'Estimate: DE does not publish exact per-boss ratios; adjustable MDPI/MDPS caps.',
  },
];

export function getSupportedBuildObjectives(weapon: Weapon, enemy: Enemy): BuildObjectiveMeta[] {
  const ext = resolveExtendedWeaponProfile(weapon);
  const weakpointType = enemy.weakpointType ?? (enemy.weakpointMult > 1 ? 'head' : 'none');
  const isBossEnemy = Boolean(enemy.isBoss || enemy.hasAttenuation || getAttenuationProfileForEnemy(enemy.id));
  const hasAnyArmor = enemy.baseArmor > 0;

  return CORE_BUILD_OBJECTIVES.map((def) => {
    let applicable = true;
    let supportLevel: MechanicSupportLevel = def.defaultSupport;
    let unavailableReason: string | undefined;

    if (def.value === 'headshot_damage') {
      if (!ext.headshotEligible) {
        applicable = false;
        unavailableReason = weapon.category === 'Melee'
          ? 'Melee attacks use body-shot baseline (no ranged headshot scaling).'
          : 'Radial/explosive weapons ignore headshot & 2× critical-headshot bonuses.';
      } else if (weakpointType !== 'head') {
        applicable = false;
        unavailableReason = `${enemy.name} has no head weak spot (${enemy.weakpointLabel ?? 'non-head / none'}).`;
      }
    }

    if (def.value === 'weakpoint_damage') {
      if (!ext.weakpointEligible) {
        applicable = false;
        unavailableReason = weapon.category === 'Melee'
          ? 'Melee attacks do not scale with ranged weak-point mods.'
          : 'Radial/explosive weapons ignore weak-point bonuses.';
      } else if (weakpointType === 'none') {
        applicable = false;
        unavailableReason = `${enemy.name} has no weak point multiplier.`;
      }
    }

    if (def.value === 'heat_armor_strip' && !hasAnyArmor) {
      applicable = false;
      unavailableReason = `${enemy.name} has 0 base armor (Heat strip gives no armor gain).`;
    }

    if (def.value === 'radial_multi_target') {
      if (!ext.hasRadialComponent && !ext.hasInnatePunchThrough) {
        // Still allow if user can mod punch-through, marked partial
        supportLevel = 'partial';
      } else if (ext.radialProfile?.verified) {
        supportLevel = 'confirmed';
      }
    }

    if (def.value === 'gunco_synergy') {
      supportLevel = ext.verified ? 'confirmed' : 'partial';
      if (ext.directDamageShare <= 0.15) {
        unavailableReason = `${weapon.name} deals ~${Math.round((1 - ext.directDamageShare) * 100)}% radial damage excluded from GunCO (evaluated honestly on direct share only).`;
      }
    }

    if (def.value === 'boss_attenuation' && !isBossEnemy) {
      supportLevel = 'partial';
      unavailableReason = `${enemy.name} is not a registered attenuated boss (uses custom estimate if run).`;
    }

    return {
      value: def.value,
      label: def.label,
      shortLabel: def.shortLabel,
      description: def.description,
      metricKind: def.metricKind,
      metricLabel: def.metricLabel,
      applicable,
      supportLevel,
      unavailableReason,
      assumptionsNote: def.assumptionsNote,
    };
  });
}

export function getBuildObjectiveMeta(
  objective: OptimizationObjective,
  weapon: Weapon,
  enemy: Enemy
): BuildObjectiveMeta {
  const list = getSupportedBuildObjectives(weapon, enemy);
  const found = list.find((o) => o.value === objective);
  if (found) return found;
  // Legacy objective aliases map cleanly for display
  const legacyLabels: Record<string, string> = {
    steel_path: 'Steel Path',
    boss_damage: 'Boss Damage',
    single_shot: 'Single Shot',
    general_purpose: 'General Purpose',
    melee_damage: 'Melee Damage',
  };
  return {
    value: objective,
    label: legacyLabels[objective] ?? objective.replace(/_/g, ' '),
    shortLabel: legacyLabels[objective] ?? objective.replace(/_/g, ' '),
    description: 'Legacy optimization objective retained for backwards compatibility.',
    metricKind: objective === 'single_shot' ? 'single_shot' : objective === 'boss_damage' ? 'burst_dps' : 'sustained_total_dps',
    metricLabel: objective === 'single_shot' ? 'Per-Shot Effective' : 'Sustained + DoT DPS',
    applicable: true,
    supportLevel: 'confirmed',
    assumptionsNote: 'Uses active enemy, hit location, and simulation settings.',
  };
}

/**
 * Derives explicit, non-mutating scenario simulation settings for evaluating a specific Build Objective
 * independently under its own assumptions.
 */
export function deriveScenarioSimPatch(
  objective: OptimizationObjective,
  weapon: Weapon,
  enemy: Enemy,
  baseSim: SimulationConfig
): Partial<SimulationConfig> {
  const ext = resolveExtendedWeaponProfile(weapon);
  switch (objective) {
    case 'headshot_damage':
      return { hitLocation: 'headshot' };
    case 'weakpoint_damage':
      return { hitLocation: 'weakpoint' };
    case 'heat_armor_strip': {
      const procTime = baseSim.heatProcTimeSeconds && baseSim.heatProcTimeSeconds > 0 ? baseSim.heatProcTimeSeconds : 2.0;
      return {
        heatStripEnabled: enemy.baseArmor > 0,
        heatStripMode: baseSim.heatStripMode && baseSim.heatStripMode !== 'off' ? baseSim.heatStripMode : 'timed',
        heatProcTimeSeconds: procTime,
      };
    }
    case 'gas_area':
    case 'blast_area':
      return {
        statusCloudEnabled: true,
        cloudTargetsCount: baseSim.cloudTargetsCount ?? 4,
        cloudTargetSpacingMeters: baseSim.cloudTargetSpacingMeters ?? 2.0,
        blastStacks: objective === 'blast_area' ? (baseSim.blastStacks ?? 10) : baseSim.blastStacks,
      };
    case 'radial_multi_target':
      return {
        radialFalloffEnabled: ext.hasRadialComponent ? true : Boolean(baseSim.radialFalloffEnabled),
        radialDistanceMeters: baseSim.radialDistanceMeters ?? 0,
        punchThroughEnabled: !ext.hasRadialComponent ? true : Boolean(baseSim.punchThroughEnabled),
        punchThroughTargets: baseSim.punchThroughTargets ?? 3,
      };
    case 'boss_attenuation':
      return { attenuationEnabled: true };
    case 'gunco_synergy':
      return {
        expectedActiveStatuses: baseSim.expectedActiveStatuses ?? 3.5,
      };
    default:
      return {};
  }
}

