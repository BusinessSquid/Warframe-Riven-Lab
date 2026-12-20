/**
 * Core domain types for Warframe Riven Lab.
 * All calculation engines and UI components share these strict structures.
 */

export type WeaponCategory = 'Primary' | 'Secondary' | 'Melee' | 'Archgun' | 'Exalted';

export type ModCompatibility =
  | 'Rifle'
  | 'Shotgun'
  | 'Pistol'
  | 'Melee'
  | 'Archgun'
  | 'Bow'
  | 'Sniper'
  | 'AnyPrimary'
  | 'HeavyMelee'
  | 'Archmelee'
  | 'BeastClaws'
  | 'Companion'
  | 'Warframe'
  | 'Aura'
  | 'Parazon';

export type Polarity =
  | 'Madurai'
  | 'Vazarin'
  | 'Naramon'
  | 'Zenurik'
  | 'Unairu'
  | 'Penjaga'
  | 'Umbra'
  | 'Universal';

export type DamageElement =
  | 'Impact'
  | 'Puncture'
  | 'Slash'
  | 'Heat'
  | 'Cold'
  | 'Electricity'
  | 'Toxin'
  | 'Blast'
  | 'Corrosive'
  | 'Gas'
  | 'Magnetic'
  | 'Radiation'
  | 'Viral'
  | 'Tau'
  | 'Bind'
  | 'Marrow'
  | 'Rend'
  | 'True';

export type ModRarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Primed'
  | 'Galvanized'
  | 'Corrupted'
  | 'Umbral'
  | 'Riven';

export type ModCategory =
  | 'Standard'
  | 'Primed'
  | 'Galvanized'
  | 'Corrupted'
  | 'Nightmare'
  | 'Faction'
  | 'Elemental'
  | 'Critical'
  | 'Status'
  | 'Multishot'
  | 'Fire Rate'
  | 'Melee'
  | 'Archgun'
  | 'Archmelee'
  | 'Exilus'
  | 'Conditional'
  | 'Augment'
  | 'Tau'
  | 'Weakpoint'
  | 'Warframe'
  | 'Aura'
  | 'Parazon'
  | 'Companion';

export type WeaponMechanicTag =
  | 'galvanizedAptitudeMultiplicative'
  | 'galvanizedAptitudePartial'
  | 'beam'
  | 'aoe'
  | 'slashWeighted'
  | 'forcedSlash'
  | 'forcedHeat'
  | 'incarnonCapable'
  | 'heavyAttackFocused'
  | 'infiniteBodyPunchThrough'
  | 'highHeadshot'
  | 'explosive'
  | 'noHeadshot'
  | 'chainBeam'
  | 'batteryMagazine'
  | 'glaive'
  | 'innateElement'
  | 'critScaling'
  | 'hybrid';

export type WeaponArchetype =
  | 'rifle'
  | 'shotgun'
  | 'bow'
  | 'beam'
  | 'launcher'
  | 'sniper'
  | 'pistol'
  | 'dualPistol'
  | 'beamPistol'
  | 'sword'
  | 'heavyBlade'
  | 'polearm'
  | 'glaive'
  | 'dualSword'
  | 'archgun'
  | 'exalted';

export interface IncarnonEvolution {
  tier: 2 | 3 | 4;
  name: string;
  description: string;
  bonuses: {
    baseDamageFlat?: number;
    critChanceFlat?: number; // e.g., 0.14 = +14% flat additive to base CC
    critMultiplierFlat?: number; // e.g., 0.4 = +0.4x flat additive
    statusChanceFlat?: number; // e.g., 0.16 = +16% flat additive
    fireRateMult?: number;
    reloadSpeedMult?: number;
    multishotFlat?: number;
    rangeFlat?: number;
  };
}

export interface Weapon {
  id: string;
  name: string;
  category: WeaponCategory;
  modClass: ModCompatibility;
  archetype: WeaponArchetype;
  variant: 'Base' | 'Prime' | 'Kuva' | 'Tenet' | 'Incarnon' | 'Prisma' | 'Wraith' | 'Vandal' | 'Coda' | 'Exalted';
  masteryRank: number;
  disposition: number; // 0.50 to 1.55
  dispositionPips: 1 | 2 | 3 | 4 | 5;
  damage: Partial<Record<DamageElement, number>>;
  totalBaseDamage: number;
  critChance: number; // 0.35 = 35%
  critMultiplier: number; // 2.2 = 2.2x
  statusChance: number; // 0.28 = 28%
  fireRate: number; // shots/sec or attack speed
  magazine: number;
  reload: number; // seconds
  multishot: number; // base projectiles per shot
  punchThrough: number;
  range?: number; // melee range in meters
  falloff?: string;
  trigger: string;
  projectileType: 'Hitscan' | 'Projectile' | 'Beam' | 'AoE' | 'Melee';
  mechanics: WeaponMechanicTag[];
  incarnonEvolutions?: IncarnonEvolution[];
  specialNotes: string;
  imageUrl?: string; // Optional external URL from live sync
  wikiUrl: string;
  polaritySlots?: Polarity[];
  stancePolarity?: Polarity;
  hasExilus?: boolean;
  dataSource: 'Curated Baseline' | 'Live WFCD/Wiki Sync';
  verified: boolean;
}

export type RivenStatKey =
  | 'critChance'
  | 'critDamage'
  | 'multishot'
  | 'damage'
  | 'elementalHeat'
  | 'elementalCold'
  | 'elementalElectricity'
  | 'elementalToxin'
  | 'impact'
  | 'puncture'
  | 'slash'
  | 'statusChance'
  | 'statusDuration'
  | 'fireRate'
  | 'attackSpeed'
  | 'reloadSpeed'
  | 'magazineCapacity'
  | 'punchThrough'
  | 'range'
  | 'initialCombo'
  | 'comboDuration'
  | 'heavyAttackEfficiency'
  | 'factionGrineer'
  | 'factionCorpus'
  | 'factionInfested'
  | 'ammoMax'
  | 'zoom'
  | 'recoil'
  | 'projectileSpeed'
  | 'finisherDamage'
  | 'slideCrit'
  | 'comboChance';

export interface RivenStatEntry {
  stat: RivenStatKey;
  value: number; // percentage for most (e.g., 145.2 for +145.2%), flat meters for range, flat number for punchThrough/initialCombo
}

export interface Riven {
  id: string;
  label?: string;
  weaponId: string;
  weaponName: string;
  rivenName?: string;
  polarity: Polarity;
  rank: number; // 0 to 8
  maxRank: number;
  drain: number; // usually 18 at rank 8
  masteryRank: number;
  rerolls: number;
  positives: RivenStatEntry[]; // 2 or 3
  negative: RivenStatEntry | null; // 0 or 1
  confirmed: boolean;
  source: 'manual' | 'ocr' | 'hypothetical' | 'preset';
  ocrConfidence?: number;
  /** When true, stat values represent base rank 0 and should be scaled up by rank. Manual/OCR card values are already as-displayed. */
  statsAreBaseRank?: boolean;
  /** Tracks whether the Riven rank was explicitly detected/confirmed vs unknown. */
  rankDetected?: boolean;
  notes?: string;
  createdAt?: number;
}

export type ModStatKey =
  | 'damage'
  | 'multishot'
  | 'critChance'
  | 'critChanceHeavyDouble'
  | 'critDamage'
  | 'statusChance'
  | 'statusDuration'
  | 'fireRate'
  | 'attackSpeed'
  | 'heat'
  | 'cold'
  | 'electricity'
  | 'toxin'
  | 'corrosive'
  | 'tau'
  | 'impact'
  | 'puncture'
  | 'slash'
  | 'factionGrineer'
  | 'factionCorpus'
  | 'factionInfested'
  | 'factionCorrupted'
  | 'factionMurmur'
  | 'factionSentient'
  | 'reloadSpeed'
  | 'magazineCapacity'
  | 'punchThrough'
  | 'range'
  | 'initialCombo'
  | 'comboDuration'
  | 'heavyAttackEfficiency'
  | 'conditionalDamagePerStatus' // Galvanized Aptitude / Savvy / Shot / Condition Overload
  | 'conditionalMultishotOnKill' // Galvanized Chamber / Hell / Diffusion
  | 'conditionalCritOnKill' // Galvanized Scope / Crosshairs
  | 'critChancePerCombo' // Blood Rush
  | 'statusChancePerCombo' // Weeping Wounds
  | 'statusDamage' // Rifle Elementalist (+90% DoT Status Damage)
  | 'forcedBleedOnImpact' // Internal Bleeding / Hemorrhage
  | 'bleedOnCrit' // Hunter Munitions
  | 'headshotMultiplier'
  | 'weakpointDamage' // Focus Fire, Overkill, Crack Shot
  | 'weakpointDamageMercy' // Exploitation, Death Sender, Final Mercy
  | 'aoeRadius'
  | 'projectileSpeed'
  | 'recoil'
  | 'ammoMutation'
  | 'heavyWindUp';

export type ModVerificationStatus = 'verified' | 'patch-notes' | 'unverified-fields';

export interface Mod {
  id: string;
  name: string;
  compatibility: ModCompatibility[];
  category: ModCategory;
  rarity: ModRarity;
  polarity: Polarity;
  baseDrain: number;
  maxRank: number;
  isExilus?: boolean;
  exclusiveGroup?: string; // e.g., 'serration', 'vital_sense', 'bane_grineer', 'blood_rush'
  weaponSpecific?: string[]; // weapon name prefixes or IDs
  stats: Partial<Record<ModStatKey, number>>; // at max rank (percent as decimal e.g. 1.65 = +165%, flat for range/punchThrough/initialCombo)
  description: string;
  stackingNote: string;
  aliases?: string[]; // Former/legacy names (e.g. Hotfix 45.0.2 Caustic renames)
  introducedUpdate?: string; // e.g. '45.0.0'
  dropSource?: string;
  verificationStatus?: ModVerificationStatus;
  unverifiedFields?: string[]; // Explicitly documents any fields estimated vs confirmed
  imageUrl?: string;
  wikiCardUrl?: string;
  wikiUrl?: string;
  uniqueName?: string;
  canonicalName?: string;
  modSet?: string;
  modSetStats?: string[];
  levelStats?: string[][];
  imageVerified?: boolean;
  conditional?: boolean;
  conditionalLabel?: string;
  dataSource: 'Curated Baseline' | 'Official Patch Notes' | 'Live WFCD/Wiki Sync';
}

export type Faction =
  | 'Grineer'
  | 'Corpus'
  | 'Infested'
  | 'Corrupted'
  | 'Murmur'
  | 'Sentient'
  | 'Boss';

export type WeakpointType = 'head' | 'non_head' | 'none';

export type HitLocationMode =
  | 'expected'
  | 'body'
  | 'headshot'
  | 'weakpoint'
  | 'critical_headshot'
  | 'critical_weakpoint';

export type HeatStripMode = 'off' | 'timed' | 'max' | 'steady_state';

export interface Enemy {
  id: string;
  name: string;
  faction: Faction;
  baseLevel: number;
  baseHealth: number;
  baseArmor: number;
  baseShields: number;
  isBoss?: boolean;
  hasAttenuation?: boolean;
  resistances: Partial<Record<DamageElement, number>>; // e.g. +0.5 = +50% vuln, -0.5 = 50% resist
  weakpointMult: number;
  headshotMult?: number; // Explicit head multiplier (defaults to weakpointMult when weakpointType is 'head')
  nonHeadWeakpointMult?: number; // Explicit non-head weak point multiplier (no 2x crit-headshot bonus)
  weakpointType?: WeakpointType; // 'head' | 'non_head' | 'none'
  weakpointLabel?: string; // e.g. 'Head', 'Rear Panel (Non-Head)', 'Synovia Joint (Non-Head)'
  headshotExceptionNote?: string;
  specialNotes: string;
}

export interface SimulationConfig {
  enemyId: string;
  enemyLevel: number;
  steelPath: boolean;
  includeConditionals: boolean; // Galvanized stacks, CO, Blood Rush, Merciless arcane
  arcaneMode: 'none' | 'merciless' | 'deadhead' | 'dexterity';
  comboMultiplier: number; // 1 to 12 for melee
  viralStacks: number; // 0 to 10
  armorStripPercent: number; // 0 to 100 (other external non-Heat strip, stacked multiplicatively with Heat)
  headshotRate: number; // 0 to 1 (used in 'expected' hitLocation mode for heads)
  weakpointRate?: number; // 0 to 1 (used in 'expected' hitLocation mode for non-head weak points; defaults to headshotRate)
  hitLocation?: HitLocationMode; // defaults to 'expected' for backwards compatibility
  heatStripEnabled?: boolean; // explicit user toggle for Heat armor stripping
  heatStripMode?: HeatStripMode; // 'off' | 'timed' | 'max' | 'steady_state'
  heatProcTimeSeconds?: number; // elapsed seconds since first Heat proc (0..6+); default 2.0 when timed
  combatDurationSeconds?: number; // duration for ramp-averaged sustained DPS comparison; default 10
  otherStripSourceLabel?: string; // optional label (e.g. 'Corrosive / Ability')
  // Optional lightweight advanced mechanics (all off/defaulted so ordinary calculations stay fast & backwards-compatible)
  expectedActiveStatuses?: number; // configurable status count for GunCO / Condition Overload (default 3.5)
  attenuationEnabled?: boolean; // optional Update 40 boss damage attenuation estimate (default false)
  attenuationMaxDpiOverride?: number; // optional custom max damage per instance
  attenuationMaxDpsOverride?: number; // optional custom max damage per second
  radialFalloffEnabled?: boolean; // optional linear radial explosion falloff (default false)
  radialDistanceMeters?: number; // selected distance from explosion center (default 0)
  punchThroughEnabled?: boolean; // optional deterministic multi-target punch-through estimate (default false)
  punchThroughTargets?: number; // requested line targets to penetrate (default 2)
  statusCloudEnabled?: boolean; // optional simplified Gas & Blast cloud estimate (default false)
  cloudTargetsCount?: number; // total enemies in cluster including primary (default 3)
  cloudTargetSpacingMeters?: number; // spacing between nearby enemies (default 2.0m)
  blastStacks?: number; // assumed Blast stack threshold (1..10; 10 triggers early 5m AoE)
  activeIncarnonEvolutions: Record<number, string>; // tier -> evolution name
  heatStacks: number; // legacy field retained for backwards compatibility
}

export type OptimizationObjective =
  | 'balanced_dps'
  | 'steel_path'
  | 'boss_damage'
  | 'boss_attenuation'
  | 'max_crit'
  | 'sustained_dps'
  | 'burst_dps'
  | 'single_shot'
  | 'headshot_damage'
  | 'weakpoint_damage'
  | 'status_output'
  | 'heat_armor_strip'
  | 'gas_area'
  | 'blast_area'
  | 'gunco_synergy'
  | 'radial_multi_target'
  | 'general_purpose'
  | 'melee_damage'
  | 'selected_enemy';

export type MechanicSupportLevel = 'confirmed' | 'partial' | 'unsupported';

export type ScenarioMetricKind =
  | 'sustained_total_dps'
  | 'burst_dps'
  | 'sustained_direct_dps'
  | 'single_shot'
  | 'status_dot_dps'
  | 'gas_cloud_dps'
  | 'blast_aoe_dps'
  | 'line_pt_damage'
  | 'attenuated_dps';

export interface BuildObjectiveMeta {
  value: OptimizationObjective;
  label: string;
  shortLabel: string;
  description: string;
  metricKind: ScenarioMetricKind;
  metricLabel: string;
  applicable: boolean;
  supportLevel: MechanicSupportLevel;
  unavailableReason?: string;
  assumptionsNote: string;
}

export interface RivenImpactAnalysis {
  weaponId: string;
  rivenId: string;
  objective: OptimizationObjective;
  withRivenScore: number;
  noRivenScore: number;
  withRivenDps: number;
  noRivenDps: number;
  deltaDpsPercent: number;
  deltaScorePercent: number;
  bestReplacedModId: string | null;
  bestReplacedModName: string | null;
  replacedModGainPercent: number;
  addedModsVsNoRiven: string[];
  droppedModsVsNoRiven: string[];
  buildCompositionChanged: boolean;
  negativeImpactPercent: number | null; // % change when actual negative is kept vs removed
  negativeImpactNote: string;
  diminishingReturns: string[];
  positiveRoleSummary: string[];
  withRivenBuild: OptimizedBuild;
  noRivenBuild: OptimizedBuild;
}

export interface ScenarioRecommendationRow {
  objective: OptimizationObjective;
  label: string;
  supportLevel: MechanicSupportLevel;
  metricKind: ScenarioMetricKind;
  metricLabel: string;
  primaryValue: number;
  statusDotValue: number;
  recommendedBuild: OptimizedBuild;
  noRivenBuild: OptimizedBuild;
  deltaVsCurrentPercent: number | null;
  deltaVsNoRivenPercent: number;
  assumptionsSummary: string;
  caveats: string[];
  enemyId: string;
  enemyLevel: number;
  steelPath: boolean;
}

export interface EquippedSlot {
  slotIndex: number; // 0..7
  mod?: Mod;
  rank?: number;
  isRiven?: boolean;
  riven?: Riven;
  assignedPolarity?: Polarity;
  effectiveDrain: number;
}

export interface ElementalDamageEntry {
  element: DamageElement;
  damage: number;
  share: number; // 0..1
  statusWeight: number; // 0..1
  procsPerShot: number;
  dotDamagePerTick: number;
}

export interface CritTierBreakdown {
  tier: number;
  label: string;
  probability: number;
  multiplier: number;
}

export interface FormulaStep {
  label: string;
  formula: string;
  value: string;
  note?: string;
}

export interface DamageBreakdown {
  baseDamagePerShot: number;
  modifiedDamagePerPellet: number;
  damagePerShot: number; // with multishot
  effectiveDamagePerShot: number; // after enemy armor/shields/resistances/weakpoints
  critChance: number;
  critMultiplier: number;
  avgCritMultiplier: number;
  critTiers: CritTierBreakdown[];
  statusChancePerPellet: number;
  expectedProcsPerShot: number;
  multishot: number;
  fireRate: number;
  magazine: number;
  reload: number;
  statusDuration: number;
  punchThrough: number;
  range: number;
  initialCombo: number;
  factionMultiplier: number;
  baseDamageMultiplier: number;
  gunCOMultiplier: number;
  elementalBonusTotal: number;
  headshotEffectiveMult: number;
  // Detailed hit-location breakdown
  hitLocationMode: HitLocationMode;
  hitLocationLabel: string;
  headshotBaseMult: number;
  weakpointBaseMult: number;
  critHeadshotBonusMult: number; // 2.0 on crit headshots, 1.0 otherwise
  modHeadshotBonus: number; // Headshot-exclusive mods/arcanes (e.g. Deadhead)
  modWeakpointBonus: number; // Weak point mods (e.g. Crack Shot / Focus Fire / Overkill)
  appliedLocationalMult: number; // Effective location factor including any crit-headshot 2x expectation
  effectiveCritAndLocationMult: number; // Combined crit × attrition × location multiplier (no double-counting)
  locationalStatusNote: string;
  isForcedCritTier: boolean;
  isRadialExcluded: boolean;
  // Detailed armor-strip breakdown
  armorBeforeStrip: number;
  heatStripEnabled: boolean;
  heatStripMode: HeatStripMode;
  heatProcTimeSeconds: number;
  heatStripPercent: number; // 0..0.5
  otherStripPercent: number; // 0..1
  armorAfterOtherStrip: number;
  totalStripPercent: number; // 0..1 effective combined strip vs pre-strip armor
  heatRampAvgStripPercent: number; // time-averaged Heat strip across combatDurationSeconds
  combatDurationSeconds: number;
  sustainedRampDpsEffective: number; // sustained direct DPS accounting for Heat ramp-up
  directDamageNoMitigation: number;
  // GunCO registry metadata
  gunCoMode: string;
  directDamageShare: number;
  expectedActiveStatuses: number;
  gunCoNotes: string;
  // Boss attenuation breakdown
  attenuationApplied: boolean;
  attenuationEnabled: boolean;
  attenuationLabel: string;
  attenuationMaxDpi: number;
  attenuationMaxDps: number;
  unattenuatedSingleShot: number;
  unattenuatedTotalDps: number;
  attenuatedReductionPct: number;
  // Radial falloff & punch-through breakdown
  radialFalloffEnabled: boolean;
  radialDistanceMeters: number;
  radialFalloffMultiplier: number;
  radialRadiusMeters: number;
  radialFalloffVerified: boolean;
  directComponentDamage: number;
  radialComponentDamage: number;
  punchThroughEnabled: boolean;
  punchThroughTargetsHit: number;
  punchThroughLineDamage: number;
  // Gas & Blast cloud breakdown
  statusCloudEnabled: boolean;
  gasRadiusMeters: number;
  gasOriginalTargetDps: number;
  gasNearbyTargetsHit: number;
  gasNearbyTotalDps: number;
  blastRadiusMeters: number;
  blastTriggerMode: 'fuse_1_5s' | 'early_10_stack_aoe' | 'none';
  blastOriginalTargetDps: number;
  blastNearbyTargetsHit: number;
  blastNearbyTotalDps: number;
  cloudAssumptionsNote: string;
  elementalDistribution: ElementalDamageEntry[];
  burstDpsRaw: number;
  sustainedDpsRaw: number;
  burstDpsEffective: number;
  sustainedDpsEffective: number;
  statusDotDpsEffective: number;
  totalEffectiveDps: number;
  singleShotEffective: number;
  estimatedTtkSeconds: number;
  enemyEffectiveHealth: number;
  enemyArmorFinal: number;
  enemyArmorDR: number;
  enemyShieldsFinal: number;
  enemyHealthFinal: number;
  objectiveScore: number;
  formulas: FormulaStep[];
  calculationLog: string[];
  caveats: string[];
}

export interface OptimizedBuild {
  id: string;
  rank: number;
  name: string;
  objective: OptimizationObjective;
  weaponId: string;
  slots: EquippedSlot[];
  exilusMod?: Mod;
  totalCapacityUsed: number;
  capacityLimit: number;
  formaRequired: number;
  umbraFormaRequired?: number;
  polarityPlan: Polarity[];
  breakdown: DamageBreakdown;
  synergies: string[];
  explanation: string;
  isUserBuild?: boolean;
  createdAt: number;
}

export interface RivenRecommendationEntry {
  stat: RivenStatKey;
  label: string;
  rank: number;
  deltaPercent: number; // % improvement over empty riven slot (or impact for negative)
  grade: 'Optimal' | 'Strong' | 'Situational' | 'Low Value' | 'Harmless' | 'Harmful' | 'Avoid';
  simulatedValue: number;
  reason: string;
}

export interface RivenComboRecommendation {
  id: string;
  label: string;
  positives: RivenStatKey[];
  positiveValues: RivenStatEntry[];
  suggestedNegative: RivenStatKey;
  negativeValue: RivenStatEntry;
  objectiveScore: number;
  sustainedDps: number;
  burstDps: number;
  gainOverNoRivenPercent: number;
  explanation: string;
}

export interface WeaponRivenProfile {
  weaponId: string;
  weaponName: string;
  objective: OptimizationObjective;
  disposition: number;
  baselineNoRivenDps: number;
  rankedPositives: RivenRecommendationEntry[];
  rankedNegatives: RivenRecommendationEntry[];
  topCombos: RivenComboRecommendation[];
  archetypeNote: string;
  computedAt: number;
}

export interface SavedBuild {
  id: string;
  title: string;
  notes?: string;
  isUserCreated: boolean;
  weaponId: string;
  weaponName: string;
  objective: OptimizationObjective;
  enemyId: string;
  enemyLevel: number;
  steelPath: boolean;
  modIds: string[];
  modRanks?: Record<string, number>;
  riven: Riven | null;
  exilusModId?: string;
  totalDps: number;
  burstDps: number;
  singleShot: number;
  critChance: number;
  critMultiplier: number;
  statusChance: number;
  formaRequired: number;
  createdAt: number;
  updatedAt: number;
}

export interface SyncSourceStatus {
  id: 'wfcd-mods' | 'wfcd-weapons' | 'patch-notes' | 'wiki-api';
  name: string;
  url: string;
  status: 'ok' | 'partial' | 'unreachable';
  httpStatus?: number;
  itemCount?: number;
  provides: string;
  detail: string;
}

export interface SyncedModCandidate {
  name: string;
  type?: string;
  rarity?: string;
  polarity?: string;
  baseDrain?: number;
  fusionLimit?: number;
  isExilus?: boolean;
  description?: string;
  uniqueName?: string;
  matchedAliasOf?: string;
}

export interface SyncedModChange {
  id: string;
  name: string;
  field: 'rarity' | 'polarity' | 'baseDrain' | 'maxRank' | 'name';
  localValue: string;
  upstreamValue: string;
}

export interface ModUpdateReport {
  checkedAt: string;
  latestPatchDetected?: string;
  sources: SyncSourceStatus[];
  totalUpstreamMods: number;
  totalUpstreamWeapons: number;
  localModCount: number;
  localWeaponCount: number;
  newMods: SyncedModCandidate[];
  renamedMatches: Array<{ localId: string; localName: string; upstreamName: string; matchedVia: string }>;
  updatedMods: SyncedModChange[];
  missingFromUpstream: string[];
  summary: string;
}

export interface DataSourceStatus {
  mode: 'Curated Baseline' | 'Live Synced' | 'Partial Sync' | 'Cached After Failed Sync';
  sourceLabel: string;
  version: string;
  lastUpdated: string;
  weaponCount: number;
  modCount: number;
  enemyCount: number;
  liveSyncError?: string;
  coverageNote: string;
  lastReport?: ModUpdateReport;
}

export interface ValidationTestResult {
  id: string;
  name: string;
  category: string;
  expected: string;
  actual: string;
  passed: boolean;
  status: 'Validated' | 'Estimated' | 'Failed';
  detail: string;
}

export type ComparisonOcrStatus = 'none' | 'scanning' | 'needs_review' | 'verified' | 'error';

export interface ComparisonEntry {
  id: string;
  label: string;
  isOriginal?: boolean;
  sourceType: 'screenshot' | 'manual' | 'hypothetical' | 'preset';
  riven: Riven;
  screenshotDataUrl?: string; // Working image for preview/crop/retry
  thumbnailDataUrl?: string; // Compact JPEG thumbnail for persistent localStorage
  mimeType?: string;
  ocrStatus: ComparisonOcrStatus;
  ocrError?: string;
  ocrConfidence?: number;
  ocrRawText?: string;
  detectedWeaponName?: string;
  weaponMismatch?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type AppRoute =
  | 'optimizer'
  | 'riven-analyzer'
  | 'recommended-rivens'
  | 'reroll-assistant'
  | 'build-database'
  | 'damage-calculator'
  | 'enemy-simulator'
  | 'riven-comparison'
  | 'weapon-database'
  | 'settings';
