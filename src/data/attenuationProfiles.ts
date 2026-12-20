export interface AttenuationProfile {
  enemyId: string;
  label: string;
  /** Fraction of scaled max HP allowed per single damage instance (estimate — DE does not publish exact constants). */
  maxDpiFractionOfMaxHp: number;
  /** Fraction of scaled max HP allowed per second (estimate — DE does not publish exact constants). */
  maxDpsFractionOfMaxHp: number;
  /** True when the enemy is officially documented to use boss damage attenuation (Update 40 standardization). */
  usesAttenuation: boolean;
  verified: boolean;
  notes: string;
  sourceUrl: string;
}

/**
 * Data-driven registry of enemies documented to use Boss Damage Attenuation.
 * Updated for Update 40: The Vallis Undermind standardization (MDPI/MDPS scale with Max HP per player).
 * Note: Digital Extremes does not publish exact per-boss MDPI/MDPS ratios, so values are clearly
 * labeled adjustable estimates — NOT official internal game constants.
 *
 * Verified 2026-12-20 against official Warframe Update 40 / Hotfix 40.0.2 patch notes & wiki.
 */
export const ATTENUATION_PROFILES: Record<string, AttenuationProfile> = {
  'boss-archon-boreal': {
    enemyId: 'boss-archon-boreal',
    label: 'Archon Boreal (Boss Attenuation)',
    maxDpiFractionOfMaxHp: 0.04,
    maxDpsFractionOfMaxHp: 0.09,
    usesAttenuation: true,
    verified: false,
    notes: 'Officially attenuated true boss. Exact MDPI/MDPS ratios are unpublished; adjustable estimate proportional to scaled Max HP.',
    sourceUrl: 'https://wiki.warframe.com/w/Damage_Reduction',
  },
  'boss-acolyte': {
    enemyId: 'boss-acolyte',
    label: 'Steel Path Acolyte (Boss Attenuation)',
    maxDpiFractionOfMaxHp: 0.12,
    maxDpsFractionOfMaxHp: 0.28,
    usesAttenuation: true,
    verified: false,
    notes: 'Acolytes use adaptive DR/attenuation plus 4-stack status caps. Ratios are adjustable estimates proportional to scaled Max HP.',
    sourceUrl: 'https://wiki.warframe.com/w/Damage_Reduction',
  },
};

export function getAttenuationProfileForEnemy(enemyId: string): AttenuationProfile | null {
  return ATTENUATION_PROFILES[enemyId] ?? null;
}

/** Fallback adjustable estimate when a user toggles Boss Attenuation on a non-registered enemy. */
export const DEFAULT_CUSTOM_ATTENUATION_PROFILE: AttenuationProfile = {
  enemyId: 'custom',
  label: 'Custom Boss Attenuation Estimate',
  maxDpiFractionOfMaxHp: 0.08,
  maxDpsFractionOfMaxHp: 0.18,
  usesAttenuation: true,
  verified: false,
  notes: 'Custom user-enabled estimate (Update 40 style: MDPI/MDPS proportional to Max HP per player). Not an official enemy constant.',
  sourceUrl: 'https://wiki.warframe.com/w/Damage_Reduction',
};
