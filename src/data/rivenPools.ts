import type { ModCompatibility, RivenStatKey } from '../types/warframe';

export interface RivenStatMeta {
  key: RivenStatKey;
  label: string;
  shortLabel: string;
  unit: '%' | 'm' | 'flat';
  /** Approximate base value at disposition 1.0, 2-positive roll, rank 8 (before curse multiplier) */
  baseRifle: number;
  baseShotgun: number;
  basePistol: number;
  baseMelee: number;
  baseArchgun: number;
  canBePositive: boolean;
  canBeNegative: boolean;
  isElemental?: boolean;
  isPhysical?: boolean;
  ocrAliases: string[];
}

export const RIVEN_STAT_META: Record<RivenStatKey, RivenStatMeta> = {
  critChance: {
    key: 'critChance',
    label: 'Critical Chance',
    shortLabel: 'CC',
    unit: '%',
    baseRifle: 149.9,
    baseShotgun: 90.0,
    basePistol: 149.9,
    baseMelee: 180.0,
    baseArchgun: 99.9,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['critical chance', 'crit chance', 'cc'],
  },
  critDamage: {
    key: 'critDamage',
    label: 'Critical Damage',
    shortLabel: 'CD',
    unit: '%',
    baseRifle: 120.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 90.0,
    baseArchgun: 79.9,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['critical damage', 'crit damage', 'cd', 'crit dmg'],
  },
  multishot: {
    key: 'multishot',
    label: 'Multishot',
    shortLabel: 'MS',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 119.9,
    basePistol: 119.9,
    baseMelee: 0,
    baseArchgun: 60.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['multishot', 'multi-shot', 'ms'],
  },
  damage: {
    key: 'damage',
    label: 'Damage',
    shortLabel: 'DMG',
    unit: '%',
    baseRifle: 165.0,
    baseShotgun: 165.0,
    basePistol: 219.6,
    baseMelee: 164.7,
    baseArchgun: 99.9,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['damage', 'melee damage', 'dmg', 'base damage'],
  },
  elementalToxin: {
    key: 'elementalToxin',
    label: 'Toxin',
    shortLabel: 'Tox',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 90.0,
    baseArchgun: 120.0,
    canBePositive: true,
    canBeNegative: false,
    isElemental: true,
    ocrAliases: ['toxin', 'toxic', 'tox'],
  },
  elementalHeat: {
    key: 'elementalHeat',
    label: 'Heat',
    shortLabel: 'Heat',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 90.0,
    baseArchgun: 120.0,
    canBePositive: true,
    canBeNegative: false,
    isElemental: true,
    ocrAliases: ['heat', 'fire'],
  },
  elementalElectricity: {
    key: 'elementalElectricity',
    label: 'Electricity',
    shortLabel: 'Elec',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 90.0,
    baseArchgun: 120.0,
    canBePositive: true,
    canBeNegative: false,
    isElemental: true,
    ocrAliases: ['electricity', 'electric', 'elec'],
  },
  elementalCold: {
    key: 'elementalCold',
    label: 'Cold',
    shortLabel: 'Cold',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 90.0,
    baseArchgun: 120.0,
    canBePositive: true,
    canBeNegative: false,
    isElemental: true,
    ocrAliases: ['cold', 'ice', 'frost'],
  },
  statusChance: {
    key: 'statusChance',
    label: 'Status Chance',
    shortLabel: 'SC',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 90.0,
    baseArchgun: 60.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['status chance', 'sc'],
  },
  statusDuration: {
    key: 'statusDuration',
    label: 'Status Duration',
    shortLabel: 'SD',
    unit: '%',
    baseRifle: 99.9,
    baseShotgun: 99.9,
    basePistol: 99.9,
    baseMelee: 99.9,
    baseArchgun: 100.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['status duration', 'sd'],
  },
  fireRate: {
    key: 'fireRate',
    label: 'Fire Rate',
    shortLabel: 'FR',
    unit: '%',
    baseRifle: 60.0,
    baseShotgun: 90.0,
    basePistol: 74.7,
    baseMelee: 0,
    baseArchgun: 60.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['fire rate', 'fr', 'rate of fire'],
  },
  attackSpeed: {
    key: 'attackSpeed',
    label: 'Attack Speed',
    shortLabel: 'AS',
    unit: '%',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 55.0,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['attack speed', 'as'],
  },
  reloadSpeed: {
    key: 'reloadSpeed',
    label: 'Reload Speed',
    shortLabel: 'RLD',
    unit: '%',
    baseRifle: 50.0,
    baseShotgun: 50.0,
    basePistol: 50.0,
    baseMelee: 0,
    baseArchgun: 100.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['reload speed', 'reload', 'rld'],
  },
  magazineCapacity: {
    key: 'magazineCapacity',
    label: 'Magazine Capacity',
    shortLabel: 'MAG',
    unit: '%',
    baseRifle: 50.0,
    baseShotgun: 50.0,
    basePistol: 50.0,
    baseMelee: 0,
    baseArchgun: 60.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['magazine capacity', 'magazine', 'mag cap', 'mag'],
  },
  punchThrough: {
    key: 'punchThrough',
    label: 'Punch Through',
    shortLabel: 'PT',
    unit: 'flat',
    baseRifle: 2.7,
    baseShotgun: 2.7,
    basePistol: 2.7,
    baseMelee: 0,
    baseArchgun: 2.7,
    canBePositive: true,
    canBeNegative: false,
    ocrAliases: ['punch through', 'pt'],
  },
  range: {
    key: 'range',
    label: 'Range',
    shortLabel: 'RNG',
    unit: 'm',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 1.9,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['range', 'melee range'],
  },
  initialCombo: {
    key: 'initialCombo',
    label: 'Initial Combo',
    shortLabel: 'IC',
    unit: 'flat',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 24.5,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: false,
    ocrAliases: ['initial combo', 'ic'],
  },
  comboDuration: {
    key: 'comboDuration',
    label: 'Combo Duration',
    shortLabel: 'CDur',
    unit: 'flat',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 8.1,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['combo duration'],
  },
  heavyAttackEfficiency: {
    key: 'heavyAttackEfficiency',
    label: 'Heavy Attack Efficiency',
    shortLabel: 'HAE',
    unit: '%',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 75.0,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: false,
    ocrAliases: ['heavy attack efficiency', 'heavy efficiency'],
  },
  impact: {
    key: 'impact',
    label: 'Impact',
    shortLabel: 'Imp',
    unit: '%',
    baseRifle: 120.0,
    baseShotgun: 120.0,
    basePistol: 120.0,
    baseMelee: 120.0,
    baseArchgun: 90.0,
    canBePositive: true,
    canBeNegative: true,
    isPhysical: true,
    ocrAliases: ['impact'],
  },
  puncture: {
    key: 'puncture',
    label: 'Puncture',
    shortLabel: 'Punc',
    unit: '%',
    baseRifle: 120.0,
    baseShotgun: 120.0,
    basePistol: 120.0,
    baseMelee: 120.0,
    baseArchgun: 90.0,
    canBePositive: true,
    canBeNegative: true,
    isPhysical: true,
    ocrAliases: ['puncture'],
  },
  slash: {
    key: 'slash',
    label: 'Slash',
    shortLabel: 'Slash',
    unit: '%',
    baseRifle: 120.0,
    baseShotgun: 120.0,
    basePistol: 120.0,
    baseMelee: 120.0,
    baseArchgun: 90.0,
    canBePositive: true,
    canBeNegative: true,
    isPhysical: true,
    ocrAliases: ['slash'],
  },
  factionGrineer: {
    key: 'factionGrineer',
    label: 'Damage to Grineer',
    shortLabel: 'DTG',
    unit: '%',
    baseRifle: 45.0,
    baseShotgun: 45.0,
    basePistol: 45.0,
    baseMelee: 45.0,
    baseArchgun: 45.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['damage to grineer', 'grineer'],
  },
  factionCorpus: {
    key: 'factionCorpus',
    label: 'Damage to Corpus',
    shortLabel: 'DTC',
    unit: '%',
    baseRifle: 45.0,
    baseShotgun: 45.0,
    basePistol: 45.0,
    baseMelee: 45.0,
    baseArchgun: 45.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['damage to corpus', 'corpus'],
  },
  factionInfested: {
    key: 'factionInfested',
    label: 'Damage to Infested',
    shortLabel: 'DTI',
    unit: '%',
    baseRifle: 45.0,
    baseShotgun: 45.0,
    basePistol: 45.0,
    baseMelee: 45.0,
    baseArchgun: 45.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['damage to infested', 'infested'],
  },
  ammoMax: {
    key: 'ammoMax',
    label: 'Ammo Maximum',
    shortLabel: 'Ammo',
    unit: '%',
    baseRifle: 50.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 0,
    baseArchgun: 99.9,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['ammo maximum', 'ammo max', 'max ammo'],
  },
  zoom: {
    key: 'zoom',
    label: 'Zoom',
    shortLabel: 'Zoom',
    unit: '%',
    baseRifle: 60.0,
    baseShotgun: 0,
    basePistol: 80.0,
    baseMelee: 0,
    baseArchgun: 60.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['zoom'],
  },
  recoil: {
    key: 'recoil',
    label: 'Weapon Recoil',
    shortLabel: 'Recoil',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 0,
    baseArchgun: 90.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['weapon recoil', 'recoil'],
  },
  projectileSpeed: {
    key: 'projectileSpeed',
    label: 'Projectile Speed',
    shortLabel: 'PSpd',
    unit: '%',
    baseRifle: 90.0,
    baseShotgun: 90.0,
    basePistol: 90.0,
    baseMelee: 0,
    baseArchgun: 90.0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['projectile speed', 'flight speed'],
  },
  finisherDamage: {
    key: 'finisherDamage',
    label: 'Finisher Damage',
    shortLabel: 'Fin',
    unit: '%',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 120.0,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['finisher damage'],
  },
  slideCrit: {
    key: 'slideCrit',
    label: 'Crit Chance on Slide',
    shortLabel: 'SlideCC',
    unit: '%',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 120.0,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['critical chance for slide', 'slide attack'],
  },
  comboChance: {
    key: 'comboChance',
    label: 'Chance to Gain Combo',
    shortLabel: 'CombC',
    unit: '%',
    baseRifle: 0,
    baseShotgun: 0,
    basePistol: 0,
    baseMelee: 105.0,
    baseArchgun: 0,
    canBePositive: true,
    canBeNegative: true,
    ocrAliases: ['additional combo count', 'combo count'],
  },
};

export function getBaseRivenStatValue(stat: RivenStatKey, modClass: ModCompatibility): number {
  const meta = RIVEN_STAT_META[stat];
  if (!meta) return 0;
  if (modClass === 'Shotgun') return meta.baseShotgun;
  if (modClass === 'Pistol') return meta.basePistol;
  if (modClass === 'Melee' || modClass === 'HeavyMelee') return meta.baseMelee;
  if (modClass === 'Archgun') return meta.baseArchgun;
  return meta.baseRifle;
}

/**
 * Exact Warframe Riven buff/curse count multipliers:
 * - 2 positives, 0 neg: 0.99
 * - 2 positives, 1 neg: 1.2375  (curse: -0.495)
 * - 3 positives, 0 neg: 0.75
 * - 3 positives, 1 neg: 0.9375  (curse: -0.75)
 */
export function getRivenStatMultiplier(numPositives: number, hasNegative: boolean): { pos: number; neg: number } {
  if (numPositives >= 3) {
    return hasNegative ? { pos: 0.9375, neg: 0.75 } : { pos: 0.75, neg: 0 };
  }
  return hasNegative ? { pos: 1.2375, neg: 0.495 } : { pos: 0.99, neg: 0 };
}

export function getExpectedRivenRange(
  stat: RivenStatKey,
  modClass: ModCompatibility,
  disposition: number,
  numPositives: number,
  hasNegative: boolean,
  isNegative: boolean,
  rank = 8,
  maxRank = 8
): { min: number; avg: number; max: number } {
  const base = getBaseRivenStatValue(stat, modClass);
  const mult = getRivenStatMultiplier(numPositives, hasNegative);
  const rankFactor = maxRank > 0 ? (rank + 1) / (maxRank + 1) : 1;
  const avg = base * disposition * (isNegative ? mult.neg : mult.pos) * rankFactor;
  const signedAvg = isNegative ? -Math.abs(avg) : Math.abs(avg);
  const min = signedAvg * (isNegative ? 1.1 : 0.9);
  const max = signedAvg * (isNegative ? 0.9 : 1.1);
  return {
    min: Number(min.toFixed(1)),
    avg: Number(signedAvg.toFixed(1)),
    max: Number(max.toFixed(1)),
  };
}

export function getApplicablePositiveStats(modClass: ModCompatibility): RivenStatKey[] {
  if (modClass === 'Melee' || modClass === 'HeavyMelee') {
    return [
      'critDamage',
      'critChance',
      'attackSpeed',
      'range',
      'damage',
      'elementalToxin',
      'elementalHeat',
      'elementalElectricity',
      'elementalCold',
      'statusChance',
      'statusDuration',
      'initialCombo',
      'comboDuration',
      'heavyAttackEfficiency',
      'factionGrineer',
      'factionCorpus',
      'slash',
    ];
  }
  return [
    'critDamage',
    'critChance',
    'multishot',
    'damage',
    'fireRate',
    'elementalToxin',
    'elementalHeat',
    'elementalElectricity',
    'elementalCold',
    'statusChance',
    'statusDuration',
    'reloadSpeed',
    'magazineCapacity',
    'punchThrough',
    'factionGrineer',
    'factionCorpus',
    'slash',
  ];
}

export function getApplicableNegativeStats(modClass: ModCompatibility): RivenStatKey[] {
  if (modClass === 'Melee' || modClass === 'HeavyMelee') {
    return [
      'impact',
      'puncture',
      'finisherDamage',
      'slideCrit',
      'comboDuration',
      'range',
      'attackSpeed',
      'statusChance',
      'statusDuration',
      'factionGrineer',
      'factionCorpus',
      'factionInfested',
      'critChance',
      'critDamage',
      'damage',
      'slash',
    ];
  }
  return [
    'zoom',
    'recoil',
    'ammoMax',
    'impact',
    'puncture',
    'projectileSpeed',
    'magazineCapacity',
    'reloadSpeed',
    'fireRate',
    'statusChance',
    'statusDuration',
    'factionGrineer',
    'factionCorpus',
    'factionInfested',
    'multishot',
    'critChance',
    'critDamage',
    'damage',
  ];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Precompute aliases sorted longest-first to avoid partial/short-code collisions
const SORTED_STAT_ALIASES: Array<{ key: RivenStatKey; alias: string; regex: RegExp }> = Object.entries(
  RIVEN_STAT_META
)
  .flatMap(([key, meta]) => {
    const k = key as RivenStatKey;
    const rawAliases = [meta.label.toLowerCase(), ...meta.ocrAliases.map((a) => a.toLowerCase())];
    const unique = Array.from(new Set(rawAliases));
    return unique.map((alias) => ({
      key: k,
      alias,
      regex: new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i'),
    }));
  })
  .sort((a, b) => b.alias.length - a.alias.length);

export function normalizeRivenStatName(raw: string): RivenStatKey | null {
  const cleaned = raw.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  // 1. Exact key / label / alias match first
  for (const [key, meta] of Object.entries(RIVEN_STAT_META)) {
    if (cleaned === key.toLowerCase() || cleaned === meta.label.toLowerCase()) {
      return key as RivenStatKey;
    }
  }
  for (const item of SORTED_STAT_ALIASES) {
    if (cleaned === item.alias) return item.key;
  }

  // 2. Word-boundary match sorted longest-first (so "damage to grineer" beats "damage", and "slash" never matches "as")
  for (const item of SORTED_STAT_ALIASES) {
    if (item.alias.length <= 2) {
      // Only allow 2-letter abbreviations when the entire cleaned label matches that token
      continue;
    }
    if (item.regex.test(cleaned)) {
      return item.key;
    }
  }
  return null;
}

export function formatRivenStat(entry: { stat: RivenStatKey; value: number }, signed = true): string {
  const meta = RIVEN_STAT_META[entry.stat];
  if (!meta) return `${entry.value} ${entry.stat}`;
  const sign = signed ? (entry.value >= 0 ? '+' : '') : '';
  if (meta.unit === '%') return `${sign}${entry.value.toFixed(1)}% ${meta.label}`;
  if (meta.unit === 'm') return `${sign}${entry.value.toFixed(2)}m ${meta.label}`;
  return `${sign}${entry.value.toFixed(1)} ${meta.label}`;
}
