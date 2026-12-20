import type { Enemy } from '../types/warframe';

/**
 * Enemy profiles aligned with Warframe's simplified faction resistance system (Jade Shadows / Damage 3.0)
 * where enemy armor is capped at 2,700 (90% max damage reduction) and resistances are faction-based.
 */
export const ENEMIES_DATABASE: Enemy[] = [
  {
    id: 'grineer-heavy-gunner',
    name: 'Corrupted / Grineer Heavy Gunner',
    faction: 'Grineer',
    baseLevel: 8,
    baseHealth: 300,
    baseArmor: 500,
    baseShields: 0,
    resistances: { Corrosive: 0.5, Impact: 0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'High armor scaling up to the 2,700 cap (90% DR). Weak to Corrosive and Impact. Slash Bleed bypasses armor completely.',
  },
  {
    id: 'grineer-bombard',
    name: 'Grineer Bombard',
    faction: 'Grineer',
    baseLevel: 4,
    baseHealth: 300,
    baseArmor: 500,
    baseShields: 0,
    resistances: { Corrosive: 0.5, Impact: 0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'Armored heavy unit. Benchmark for Steel Path armor-penetration and Viral+Slash builds.',
  },
  {
    id: 'grineer-nox',
    name: 'Grineer Nox',
    faction: 'Grineer',
    baseLevel: 15,
    baseHealth: 350,
    baseArmor: 250,
    baseShields: 0,
    hasAttenuation: true,
    resistances: { Corrosive: 0.5, Impact: 0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Glass Helmet / Head',
    headshotExceptionNote: 'Body shots suffer strong built-in damage reduction until helmet is shattered; model excludes glass-helmet shield state.',
    specialNotes: 'Built-in body damage reduction until glass helmet is shattered. Rewards high headshot accuracy.',
  },
  {
    id: 'corpus-tech',
    name: 'Corpus Tech',
    faction: 'Corpus',
    baseLevel: 15,
    baseHealth: 700,
    baseArmor: 0,
    baseShields: 250,
    resistances: { Magnetic: 0.5, Puncture: 0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'Heavy shields vulnerable to Magnetic & Puncture. Toxin damage and procs bypass Shields entirely.',
  },
  {
    id: 'corpus-bursa',
    name: 'Isolator Bursa',
    faction: 'Corpus',
    baseLevel: 15,
    baseHealth: 1200,
    baseArmor: 200,
    baseShields: 700,
    resistances: { Magnetic: 0.5, Puncture: 0.5 },
    weakpointMult: 2.0,
    headshotMult: 1.0,
    nonHeadWeakpointMult: 2.0,
    weakpointType: 'non_head',
    weakpointLabel: 'Rear Control Panel (Non-Head)',
    headshotExceptionNote: 'Non-head weak point: receives weak-point damage mods (2.0× base) but does NOT grant the 2× critical-headshot bonus or headshot-only passives like Deadhead.',
    specialNotes: 'Combined shields and armor. Strong benchmark for Magnetic + Toxin or Corrosive.',
  },
  {
    id: 'infested-ancient',
    name: 'Infested Ancient Healer',
    faction: 'Infested',
    baseLevel: 1,
    baseHealth: 400,
    baseArmor: 0,
    baseShields: 0,
    resistances: { Heat: 0.5, Slash: 0.5, Viral: -0.5 },
    weakpointMult: 2.0,
    headshotMult: 2.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'Unarmored high-HP unit weak to Heat & Slash, resistant to Viral direct damage (Viral status still amplifies HP damage).',
  },
  {
    id: 'corrupted-heavy-gunner',
    name: 'Corrupted Heavy Gunner',
    faction: 'Corrupted',
    baseLevel: 8,
    baseHealth: 700,
    baseArmor: 500,
    baseShields: 0,
    resistances: { Puncture: 0.5, Viral: 0.5, Radiation: -0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'Gold standard Simulacrum Steel Path test target. Weak to Puncture & Viral; resists Radiation.',
  },
  {
    id: 'murmur-culverin',
    name: 'Rogue Culverin (Murmur)',
    faction: 'Murmur',
    baseLevel: 50,
    baseHealth: 1400,
    baseArmor: 300,
    baseShields: 0,
    resistances: { Electricity: 0.5, Radiation: 0.5, Viral: -0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Upper Flask / Head',
    specialNotes: 'Weak to Electricity and Radiation; resists Viral direct damage. Ideal for Melee Influence testing.',
  },
  {
    id: 'sentient-battalyst',
    name: 'Sentient Battalyst',
    faction: 'Sentient',
    baseLevel: 20,
    baseHealth: 1200,
    baseArmor: 200,
    baseShields: 0,
    resistances: { Radiation: 0.5, Cold: 0.5, Corrosive: -0.5 },
    weakpointMult: 2.0,
    headshotMult: 2.0,
    weakpointType: 'head',
    weakpointLabel: 'Head / Core',
    specialNotes: 'Adapts damage resistance across health gates in real gameplay. Weak to Radiation & Cold.',
  },
  {
    id: 'boss-acolyte',
    name: 'Steel Path Acolyte (Violence)',
    faction: 'Boss',
    baseLevel: 100,
    baseHealth: 22000,
    baseArmor: 1200,
    baseShields: 0,
    isBoss: true,
    hasAttenuation: true,
    resistances: { Corrosive: 0.5, Slash: 0.25 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head',
    specialNotes: 'Caps status procs at 4 stacks per type and applies dynamic damage attenuation per shot. Favors high critical & raw burst.',
  },
  {
    id: 'boss-archon-boreal',
    name: 'Archon Boreal',
    faction: 'Boss',
    baseLevel: 130,
    baseHealth: 450000,
    baseArmor: 0,
    baseShields: 0,
    isBoss: true,
    hasAttenuation: true,
    resistances: { Radiation: 0.5 },
    weakpointMult: 3.0,
    headshotMult: 3.0,
    weakpointType: 'head',
    weakpointLabel: 'Head / Gem',
    specialNotes: 'Heavy damage attenuation favors huge single-volley multishot shotguns (Felarx, Kuva Hek) and weak-point hits. Estimate excludes dynamic attenuation curve.',
  },
  {
    id: 'boss-eidolon-hydrolyst',
    name: 'Eidolon Hydrolyst (Synovia)',
    faction: 'Boss',
    baseLevel: 60,
    baseHealth: 120000,
    baseArmor: 1800,
    baseShields: 0,
    isBoss: true,
    resistances: { Radiation: 0.5, Cold: 0.25 },
    weakpointMult: 1.0,
    headshotMult: 1.0,
    nonHeadWeakpointMult: 1.0,
    weakpointType: 'non_head',
    weakpointLabel: 'Synovia Joint (Non-Head, 1.0×)',
    headshotExceptionNote: 'Synovia joints are non-head weak points with 1.0× base multiplier and no 2× critical-headshot bonus or status procs.',
    specialNotes: 'Immune to status procs. Pure raw Radiation critical damage against alloy armor. Prime benchmark for Rubico Prime / Velocitus.',
  },
];

export function getEnemyById(id: string): Enemy | undefined {
  return ENEMIES_DATABASE.find((e) => e.id === id);
}

/**
 * Computes enemy scaled Health, Shields, and Armor at a given level.
 * Uses Warframe's modernized S-curve / simplified scaling approximation + 2,700 armor cap (90% DR).
 */
export function scaleEnemyStats(
  enemy: Enemy,
  level: number,
  steelPath: boolean
): { health: number; armor: number; shields: number; armorDR: number } {
  const delta = Math.max(0, level - enemy.baseLevel);
  const f1Health = 1 + 0.015 * Math.pow(delta, 2);
  const f2Health = 1 + 10.733 * Math.pow(delta, 0.5);
  const blend = delta <= 70 ? 0 : delta >= 80 ? 1 : 3 * Math.pow((delta - 70) / 10, 2) - 2 * Math.pow((delta - 70) / 10, 3);
  const hpMult = (1 - blend) * f1Health + blend * f2Health;

  const armorMult = 1 + 0.005 * Math.pow(delta, 1.75);
  const shieldMult = 1 + 0.0075 * Math.pow(delta, 2);

  // Steel Path adds +150% health/shields/armor after level scaling (armor still capped at 2,700!)
  const spHpMult = steelPath ? 2.5 : 1.0;
  const spShieldMult = steelPath ? 2.5 : 1.0;
  const spArmorMult = steelPath ? 2.5 : 1.0;

  const health = Math.round(enemy.baseHealth * hpMult * spHpMult);
  const shields = Math.round(enemy.baseShields * shieldMult * spShieldMult);
  const rawArmor = enemy.baseArmor > 0 ? Math.round(enemy.baseArmor * armorMult * spArmorMult) : 0;
  // Warframe Jade Shadows update capped enemy armor at 2,700 (90% max DR)
  const armor = Math.min(2700, rawArmor);
  const armorDR = armor > 0 ? armor / (armor + 300) : 0;

  return { health, armor, shields, armorDR };
}
