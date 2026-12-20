/**
 * Verified canonical Warframe mod asset references and per-rank stat lines.
 * Matched 95/95 against api.warframestat.us (WFCD) and verified via HTTP HEAD
 * against cdn.warframestat.us/img/ and wiki.warframe.com/images/.
 */
export interface VerifiedModAsset {
  uniqueName: string;
  canonicalName: string;
  imageUrl: string;
  wikiCardUrl: string;
  wikiUrl: string;
  levelStats: string[][];
  modSet?: string;
  modSetStats?: string[];
}

export const VERIFIED_MOD_ASSETS: Record<string, VerifiedModAsset> = {
  "serration": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponDamageAmountMod",
    "canonicalName": "Serration",
    "imageUrl": "https://cdn.warframestat.us/img/RifleDamageAmountMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/SerrationMod.png?0b8ff",
    "wikiUrl": "https://wiki.warframe.com/w/Serration",
    "levelStats": [
      [
        "+15% Damage"
      ],
      [
        "+30% Damage"
      ],
      [
        "+45% Damage"
      ],
      [
        "+60% Damage"
      ],
      [
        "+75% Damage"
      ],
      [
        "+90% Damage"
      ],
      [
        "+105% Damage"
      ],
      [
        "+120% Damage"
      ],
      [
        "+135% Damage"
      ],
      [
        "+150% Damage"
      ],
      [
        "+165% Damage"
      ]
    ]
  },
  "heavy-caliber": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/CorruptedDamageRecoilRifle",
    "canonicalName": "Heavy Caliber",
    "imageUrl": "https://cdn.warframestat.us/img/CorruptedDmgForRecoilRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HeavyCaliberMod.png?ae97b",
    "wikiUrl": "https://wiki.warframe.com/w/Heavy_Caliber",
    "levelStats": [
      [
        "+15% Damage",
        "-5% Accuracy"
      ],
      [
        "+30% Damage",
        "-10% Accuracy"
      ],
      [
        "+45% Damage",
        "-15% Accuracy"
      ],
      [
        "+60% Damage",
        "-20% Accuracy"
      ],
      [
        "+75% Damage",
        "-25% Accuracy"
      ],
      [
        "+90% Damage",
        "-30% Accuracy"
      ],
      [
        "+105% Damage",
        "-35% Accuracy"
      ],
      [
        "+120% Damage",
        "-40% Accuracy"
      ],
      [
        "+135% Damage",
        "-45% Accuracy"
      ],
      [
        "+150% Damage",
        "-50% Accuracy"
      ],
      [
        "+165% Damage",
        "-55% Accuracy"
      ]
    ]
  },
  "split-chamber": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponFireIterationsMod",
    "canonicalName": "Split Chamber",
    "imageUrl": "https://cdn.warframestat.us/img/RifleFireIterationsMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/SplitChamberMod.png?32e76",
    "wikiUrl": "https://wiki.warframe.com/w/Split_Chamber",
    "levelStats": [
      [
        "+15% Multishot"
      ],
      [
        "+30% Multishot"
      ],
      [
        "+45% Multishot"
      ],
      [
        "+60% Multishot"
      ],
      [
        "+75% Multishot"
      ],
      [
        "+90% Multishot"
      ]
    ]
  },
  "galvanized-chamber": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponFireIterationsSPMod",
    "canonicalName": "Galvanized Chamber",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponFireIterationsSPModMods.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedChamberMod.png?fc493",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Chamber",
    "levelStats": [
      [
        "+7.3% Multishot",
        "On Kill:\ +2.7% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+14.5% Multishot",
        "On Kill:\ +5.5% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+21.8% Multishot",
        "On Kill:\ +8.2% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+29.1% Multishot",
        "On Kill:\ +10.9% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+36.4% Multishot",
        "On Kill:\ +13.6% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+43.6% Multishot",
        "On Kill:\ +16.4% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+50.9% Multishot",
        "On Kill:\ +19.1% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+58.2% Multishot",
        "On Kill:\ +21.8% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+65.5% Multishot",
        "On Kill:\ +24.5% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+72.7% Multishot",
        "On Kill:\ +27.3% Multishot for 20s. Stacks up to 5x."
      ],
      [
        "+80% Multishot",
        "On Kill:\ +30% Multishot for 20s. Stacks up to 5x."
      ]
    ]
  },
  "galvanized-aptitude": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponStatusChanceSPMod",
    "canonicalName": "Galvanized Aptitude",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponStatusChanceSPModMods.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedAptitudeMod.png?27a65",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Aptitude",
    "levelStats": [
      [
        "+7.3% Status Chance",
        "On Kill:\ +3.6% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+14.5% Status Chance",
        "On Kill:\ +7.3% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+21.8% Status Chance",
        "On Kill:\ +10.9% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+29.1% Status Chance",
        "On Kill:\ +14.5% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+36.4% Status Chance",
        "On Kill:\ +18.2% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+43.6% Status Chance",
        "On Kill:\ +21.8% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+50.9% Status Chance",
        "On Kill:\ +25.5% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+58.2% Status Chance",
        "On Kill:\ +29.1% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+65.5% Status Chance",
        "On Kill:\ +32.7% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+72.7% Status Chance",
        "On Kill:\ +36.4% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+80% Status Chance",
        "On Kill:\ +40% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ]
    ]
  },
  "point-strike": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponCritChanceMod",
    "canonicalName": "Point Strike",
    "imageUrl": "https://cdn.warframestat.us/img/RifleCritChanceMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PointStrikeMod.png?a7647",
    "wikiUrl": "https://wiki.warframe.com/w/Point_Strike",
    "levelStats": [
      [
        "+25% Critical Chance"
      ],
      [
        "+50% Critical Chance"
      ],
      [
        "+75% Critical Chance"
      ],
      [
        "+100% Critical Chance"
      ],
      [
        "+125% Critical Chance"
      ],
      [
        "+150% Critical Chance"
      ]
    ]
  },
  "critical-delay": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/CorruptedCritRateFireRateRifle",
    "canonicalName": "Critical Delay",
    "imageUrl": "https://cdn.warframestat.us/img/CorruptedCriticalRateForFireRateMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/CriticalDelayMod.png?9cbe2",
    "wikiUrl": "https://wiki.warframe.com/w/Critical_Delay",
    "levelStats": [
      [
        "+33.3% Critical Chance",
        "-3.3% Fire Rate (x2 for Bows)"
      ],
      [
        "+66.7% Critical Chance",
        "-6.7% Fire Rate (x2 for Bows)"
      ],
      [
        "+100% Critical Chance",
        "-10% Fire Rate (x2 for Bows)"
      ],
      [
        "+133.3% Critical Chance",
        "-13.3% Fire Rate (x2 for Bows)"
      ],
      [
        "+166.7% Critical Chance",
        "-16.6% Fire Rate (x2 for Bows)"
      ],
      [
        "+200% Critical Chance",
        "-20% Fire Rate (x2 for Bows)"
      ]
    ]
  },
  "galvanized-scope": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Event/CritChanceWhileAimingRifleSPMod",
    "canonicalName": "Galvanized Scope",
    "imageUrl": "https://cdn.warframestat.us/img/CritChanceWhileAimingRifleSPMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedScopeMod.png?c0465",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Scope",
    "levelStats": [
      [
        "On Weak Point Hit:\ +10.9% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +3.6% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +21.8% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +7.3% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +32.7% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +10.9% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +43.6% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +14.5% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +54.6% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +18.2% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +65.5% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +21.8% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +76.4% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +25.5% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +87.3% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +29.1% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +98.2% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +32.7% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +109.1% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +36.4% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ],
      [
        "On Weak Point Hit:\ +120% Critical Chance when Aiming for 12s\ On Weak Point Kill:\ +40% Critical Chance when Aiming for 12s. Stacks up to 5x."
      ]
    ]
  },
  "vital-sense": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponCritDamageMod",
    "canonicalName": "Vital Sense",
    "imageUrl": "https://cdn.warframestat.us/img/RifleCritDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VitalSenseMod.png?b8493",
    "wikiUrl": "https://wiki.warframe.com/w/Vital_Sense",
    "levelStats": [
      [
        "+20% Critical Damage"
      ],
      [
        "+40% Critical Damage"
      ],
      [
        "+60% Critical Damage"
      ],
      [
        "+80% Critical Damage"
      ],
      [
        "+100% Critical Damage"
      ],
      [
        "+120% Critical Damage"
      ]
    ]
  },
  "hammer-shot": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/HammerShotMod",
    "canonicalName": "Hammer Shot",
    "imageUrl": "https://cdn.warframestat.us/img/RifleHammerSHotMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HammerShotMod.png?cdab0",
    "wikiUrl": "https://wiki.warframe.com/w/Hammer_Shot",
    "levelStats": [
      [
        "+15% Critical Damage",
        "+20% Status Chance"
      ],
      [
        "+30% Critical Damage",
        "+40% Status Chance"
      ],
      [
        "+45% Critical Damage",
        "+60% Status Chance"
      ],
      [
        "+60% Critical Damage",
        "+80% Status Chance"
      ]
    ]
  },
  "hunter-munitions": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sets/Hunter/PrimaryHunterMunitionsMod",
    "canonicalName": "Hunter Munitions",
    "imageUrl": "https://cdn.warframestat.us/img/HunterMunitions.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HunterMunitionsMod.png?2790e",
    "wikiUrl": "https://wiki.warframe.com/w/Hunter_Munitions",
    "levelStats": [
      [
        "+5% chance to apply  on Critical"
      ],
      [
        "+10% chance to apply  on Critical"
      ],
      [
        "+15% chance to apply  on Critical"
      ],
      [
        "+20% chance to apply  on Critical"
      ],
      [
        "+25% chance to apply  on Critical"
      ],
      [
        "+30% chance to apply  on Critical"
      ]
    ],
    "modSet": "Hunter Set",
    "modSetStats": [
      "Companions deal +25% extra damage against enemies affected by Slash status (up to +150% with 6 set mods)."
    ]
  },
  "vile-acceleration": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/CorruptedFireRateDamageRifle",
    "canonicalName": "Vile Acceleration",
    "imageUrl": "https://cdn.warframestat.us/img/CorruptedFireRateDamageRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VileAccelerationMod.png?5a1d2",
    "wikiUrl": "https://wiki.warframe.com/w/Vile_Acceleration",
    "levelStats": [
      [
        "+15% Fire Rate (x2 for Bows)",
        "-2.5% Damage"
      ],
      [
        "+30% Fire Rate (x2 for Bows)",
        "-5% Damage"
      ],
      [
        "+45% Fire Rate (x2 for Bows)",
        "-7.5% Damage"
      ],
      [
        "+60% Fire Rate (x2 for Bows)",
        "-10% Damage"
      ],
      [
        "+75% Fire Rate (x2 for Bows)",
        "-12.5% Damage"
      ],
      [
        "+90% Fire Rate (x2 for Bows)",
        "-15% Damage"
      ]
    ]
  },
  "primed-shred": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/PrimedShredMod",
    "canonicalName": "Primed Shred",
    "imageUrl": "https://cdn.warframestat.us/img/Shred.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedShredMod.png?90d2a",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Shred",
    "levelStats": [
      [
        "+5% Fire Rate (x2 for Bows)",
        "+0.2 Punch Through"
      ],
      [
        "+10% Fire Rate (x2 for Bows)",
        "+0.4 Punch Through"
      ],
      [
        "+15% Fire Rate (x2 for Bows)",
        "+0.6 Punch Through"
      ],
      [
        "+20% Fire Rate (x2 for Bows)",
        "+0.8 Punch Through"
      ],
      [
        "+25% Fire Rate (x2 for Bows)",
        "+1 Punch Through"
      ],
      [
        "+30% Fire Rate (x2 for Bows)",
        "+1.2 Punch Through"
      ],
      [
        "+35% Fire Rate (x2 for Bows)",
        "+1.4 Punch Through"
      ],
      [
        "+40% Fire Rate (x2 for Bows)",
        "+1.6 Punch Through"
      ],
      [
        "+45% Fire Rate (x2 for Bows)",
        "+1.8 Punch Through"
      ],
      [
        "+50% Fire Rate (x2 for Bows)",
        "+2 Punch Through"
      ],
      [
        "+55% Fire Rate (x2 for Bows)",
        "+2.2 Punch Through"
      ]
    ]
  },
  "vigilante-armaments": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sets/Vigilante/PrimaryVigilanteArmamentsMod",
    "canonicalName": "Vigilante Armaments",
    "imageUrl": "https://cdn.warframestat.us/img/VigilanteArmaments.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VigilanteArmamentsMod.png?999d6",
    "wikiUrl": "https://wiki.warframe.com/w/Vigilante_Armaments",
    "levelStats": [
      [
        "+10% Multishot"
      ],
      [
        "+20% Multishot"
      ],
      [
        "+30% Multishot"
      ],
      [
        "+40% Multishot"
      ],
      [
        "+50% Multishot"
      ],
      [
        "+60% Multishot"
      ]
    ],
    "modSet": "Vigilante Set",
    "modSetStats": [
      "5% chance to enhance Critical Hits from Primary weapons (up to 30% with 6 set mods)."
    ]
  },
  "primed-cryo-rounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Expert/WeaponFreezeDamageModExpert",
    "canonicalName": "Primed Cryo Rounds",
    "imageUrl": "https://cdn.warframestat.us/img/RifleFreezeDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedCryoRoundsMod.png?26fea",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Cryo_Rounds",
    "levelStats": [
      [
        "+15% Cold"
      ],
      [
        "+30% Cold"
      ],
      [
        "+45% Cold"
      ],
      [
        "+60% Cold"
      ],
      [
        "+75% Cold"
      ],
      [
        "+90% Cold"
      ],
      [
        "+105% Cold"
      ],
      [
        "+120% Cold"
      ],
      [
        "+135% Cold"
      ],
      [
        "+150% Cold"
      ],
      [
        "+165% Cold"
      ]
    ]
  },
  "primed-firestorm": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Expert/WeaponIncreaseRadialExplosionModExpert",
    "canonicalName": "Primed Firestorm",
    "imageUrl": "https://cdn.warframestat.us/img/FirestormMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedFirestormMod.png?b7dd8",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Firestorm",
    "levelStats": [
      [
        "+4% Blast Range"
      ],
      [
        "+8% Blast Range"
      ],
      [
        "+12% Blast Range"
      ],
      [
        "+16% Blast Range"
      ],
      [
        "+20% Blast Range"
      ],
      [
        "+24% Blast Range"
      ],
      [
        "+28% Blast Range"
      ],
      [
        "+32% Blast Range"
      ],
      [
        "+36% Blast Range"
      ],
      [
        "+40% Blast Range"
      ],
      [
        "+44% Blast Range"
      ]
    ]
  },
  "malignant-force": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/PoisonEventRifleMod",
    "canonicalName": "Malignant Force",
    "imageUrl": "https://cdn.warframestat.us/img/PoisonEventRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/MalignantForceMod.png?c50e6",
    "wikiUrl": "https://wiki.warframe.com/w/Malignant_Force",
    "levelStats": [
      [
        "+15% Toxin",
        "+15% Status Chance"
      ],
      [
        "+30% Toxin",
        "+30% Status Chance"
      ],
      [
        "+45% Toxin",
        "+45% Status Chance"
      ],
      [
        "+60% Toxin",
        "+60% Status Chance"
      ]
    ]
  },
  "rime-rounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/IceEventRifleMod",
    "canonicalName": "Rime Rounds",
    "imageUrl": "https://cdn.warframestat.us/img/IceEventRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/RimeRoundsMod.png?cf7ed",
    "wikiUrl": "https://wiki.warframe.com/w/Rime_Rounds",
    "levelStats": [
      [
        "+15% Cold",
        "+15% Status Chance"
      ],
      [
        "+30% Cold",
        "+30% Status Chance"
      ],
      [
        "+45% Cold",
        "+45% Status Chance"
      ],
      [
        "+60% Cold",
        "+60% Status Chance"
      ]
    ]
  },
  "thermite-rounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/FireEventRifleMod",
    "canonicalName": "Thermite Rounds",
    "imageUrl": "https://cdn.warframestat.us/img/DualStatFireProcRifle.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ThermiteRoundsMod.png?6bc25",
    "wikiUrl": "https://wiki.warframe.com/w/Thermite_Rounds",
    "levelStats": [
      [
        "+15% Heat",
        "+15% Status Chance"
      ],
      [
        "+30% Heat",
        "+30% Status Chance"
      ],
      [
        "+45% Heat",
        "+45% Status Chance"
      ],
      [
        "+60% Heat",
        "+60% Status Chance"
      ]
    ]
  },
  "high-voltage": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/DualStat/ElectEventRifleMod",
    "canonicalName": "High Voltage",
    "imageUrl": "https://cdn.warframestat.us/img/ElectEventRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HighVoltageMod.png?6e178",
    "wikiUrl": "https://wiki.warframe.com/w/High_Voltage",
    "levelStats": [
      [
        "+15% Electricity",
        "+15% Status Chance"
      ],
      [
        "+30% Electricity",
        "+30% Status Chance"
      ],
      [
        "+45% Electricity",
        "+45% Status Chance"
      ],
      [
        "+60% Electricity",
        "+60% Status Chance"
      ]
    ]
  },
  "hellfire": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponFireDamageMod",
    "canonicalName": "Hellfire",
    "imageUrl": "https://cdn.warframestat.us/img/RifleFireDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HellfireMod.png?fdeac",
    "wikiUrl": "https://wiki.warframe.com/w/Hellfire",
    "levelStats": [
      [
        "+15% Heat"
      ],
      [
        "+30% Heat"
      ],
      [
        "+45% Heat"
      ],
      [
        "+60% Heat"
      ],
      [
        "+75% Heat"
      ],
      [
        "+90% Heat"
      ]
    ]
  },
  "infected-clip": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponToxinDamageMod",
    "canonicalName": "Infected Clip",
    "imageUrl": "https://cdn.warframestat.us/img/PoisonDamageRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/InfectedClipMod.png?60a48",
    "wikiUrl": "https://wiki.warframe.com/w/Infected_Clip",
    "levelStats": [
      [
        "+15% Toxin"
      ],
      [
        "+30% Toxin"
      ],
      [
        "+45% Toxin"
      ],
      [
        "+60% Toxin"
      ],
      [
        "+75% Toxin"
      ],
      [
        "+90% Toxin"
      ]
    ]
  },
  "stormbringer": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponElectricityDamageMod",
    "canonicalName": "Stormbringer",
    "imageUrl": "https://cdn.warframestat.us/img/RifleElectricityDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/StormbringerMod.png?7215d",
    "wikiUrl": "https://wiki.warframe.com/w/Stormbringer",
    "levelStats": [
      [
        "+15% Electricity"
      ],
      [
        "+30% Electricity"
      ],
      [
        "+45% Electricity"
      ],
      [
        "+60% Electricity"
      ],
      [
        "+75% Electricity"
      ],
      [
        "+90% Electricity"
      ]
    ]
  },
  "primed-bane-grineer": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Expert/PrimedWeaponFactionDamageGrineer",
    "canonicalName": "Primed Bane Of Grineer",
    "imageUrl": "https://cdn.warframestat.us/img/RifleDamageGrineer.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedBaneofGrineerMod.png?0218c",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Bane_of_Grineer",
    "levelStats": [
      [
        "x1.05 Damage to Grineer"
      ],
      [
        "x1.1 Damage to Grineer"
      ],
      [
        "x1.15 Damage to Grineer"
      ],
      [
        "x1.2 Damage to Grineer"
      ],
      [
        "x1.25 Damage to Grineer"
      ],
      [
        "x1.3 Damage to Grineer"
      ],
      [
        "x1.35 Damage to Grineer"
      ],
      [
        "x1.4 Damage to Grineer"
      ],
      [
        "x1.45 Damage to Grineer"
      ],
      [
        "x1.5 Damage to Grineer"
      ],
      [
        "x1.55 Damage to Grineer"
      ]
    ]
  },
  "primed-bane-corpus": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Expert/PrimedWeaponFactionDamageCorpus",
    "canonicalName": "Primed Bane Of Corpus",
    "imageUrl": "https://cdn.warframestat.us/img/RifleDamageCorpus.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedBaneofCorpusMod.png?71160",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Bane_of_Corpus",
    "levelStats": [
      [
        "x1.05 Damage to Corpus"
      ],
      [
        "x1.1 Damage to Corpus"
      ],
      [
        "x1.15 Damage to Corpus"
      ],
      [
        "x1.2 Damage to Corpus"
      ],
      [
        "x1.25 Damage to Corpus"
      ],
      [
        "x1.3 Damage to Corpus"
      ],
      [
        "x1.35 Damage to Corpus"
      ],
      [
        "x1.4 Damage to Corpus"
      ],
      [
        "x1.45 Damage to Corpus"
      ],
      [
        "x1.5 Damage to Corpus"
      ],
      [
        "x1.55 Damage to Corpus"
      ]
    ]
  },
  "primed-bane-corrupted": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Expert/PrimedWeaponFactionDamageCorrupted",
    "canonicalName": "Primed Bane Of Orokin",
    "imageUrl": "https://cdn.warframestat.us/img/RifleDamageCorrupted.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedBaneofOrokinMod.png?c71bd",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Bane_of_Orokin",
    "levelStats": [
      [
        "x1.05 Damage to Orokin"
      ],
      [
        "x1.1 Damage to Orokin"
      ],
      [
        "x1.15 Damage to Orokin"
      ],
      [
        "x1.2 Damage to Orokin"
      ],
      [
        "x1.25 Damage to Orokin"
      ],
      [
        "x1.3 Damage to Orokin"
      ],
      [
        "x1.35 Damage to Orokin"
      ],
      [
        "x1.4 Damage to Orokin"
      ],
      [
        "x1.45 Damage to Orokin"
      ],
      [
        "x1.5 Damage to Orokin"
      ],
      [
        "x1.55 Damage to Orokin"
      ]
    ]
  },
  "primed-fast-hands": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/Expert/WeaponReloadSpeedModExpert",
    "canonicalName": "Primed Fast Hands",
    "imageUrl": "https://cdn.warframestat.us/img/RifleReloadSpeedMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedFastHandsMod.png?11d5d",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Fast_Hands",
    "levelStats": [
      [
        "+5% Reload Speed"
      ],
      [
        "+10% Reload Speed"
      ],
      [
        "+15% Reload Speed"
      ],
      [
        "+20% Reload Speed"
      ],
      [
        "+25% Reload Speed"
      ],
      [
        "+30% Reload Speed"
      ],
      [
        "+35% Reload Speed"
      ],
      [
        "+40% Reload Speed"
      ],
      [
        "+45% Reload Speed"
      ],
      [
        "+50% Reload Speed"
      ],
      [
        "+55% Reload Speed"
      ]
    ]
  },
  "vigilante-supplies": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sets/Vigilante/PrimaryVigilanteSuppliesMod",
    "canonicalName": "Vigilante Supplies",
    "imageUrl": "https://cdn.warframestat.us/img/VigilanteSupplies.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VigilanteSuppliesMod.png?869dd",
    "wikiUrl": "https://wiki.warframe.com/w/Vigilante_Supplies",
    "levelStats": [
      [
        "Converts Secondary ammo pickups to 5% of Ammo Pick Up."
      ],
      [
        "Converts Secondary ammo pickups to 10% of Ammo Pick Up."
      ],
      [
        "Converts Secondary ammo pickups to 15% of Ammo Pick Up."
      ],
      [
        "Converts Secondary ammo pickups to 20% of Ammo Pick Up."
      ],
      [
        "Converts Secondary ammo pickups to 25% of Ammo Pick Up."
      ],
      [
        "Converts Secondary ammo pickups to 30% of Ammo Pick Up."
      ]
    ],
    "modSet": "Vigilante Set",
    "modSetStats": [
      "5% chance to enhance Critical Hits from Primary weapons (up to 30% with 6 set mods)."
    ]
  },
  "rifle-elementalist": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/RifleStatusDamageDuoMod",
    "canonicalName": "Rifle Elementalist",
    "imageUrl": "https://cdn.warframestat.us/img/RifleStatusDamageDuoMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/RifleElementalistMod.png?b1b1c",
    "wikiUrl": "https://wiki.warframe.com/w/Rifle_Elementalist",
    "levelStats": [
      [
        "+15% Status Damage",
        "+0.1 Punch Through"
      ],
      [
        "+30% Status Damage",
        "+0.2 Punch Through"
      ],
      [
        "+45% Status Damage",
        "+0.3 Punch Through"
      ],
      [
        "+60% Status Damage",
        "+0.4 Punch Through"
      ],
      [
        "+75% Status Damage",
        "+0.5 Punch Through"
      ],
      [
        "+90% Status Damage",
        "+0.6 Punch Through"
      ]
    ]
  },
  "internal-bleeding": {
    "uniqueName": "/Lotus/Upgrades/Mods/Rifle/WeaponBleedOnImpactProcRifleMod",
    "canonicalName": "Internal Bleeding",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponBleedOnImpactProcRifleMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/InternalBleedingMod.png?08923",
    "wikiUrl": "https://wiki.warframe.com/w/Internal_Bleeding",
    "levelStats": [
      [
        "Impact Status Effects have 10% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 15% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 20% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 25% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 30% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 35% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ]
    ]
  },
  "primed-point-blank": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/Expert/WeaponDamageAmountModExpert",
    "canonicalName": "Primed Point Blank",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunDamageAmountMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedPointBlankMod.png?1e405",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Point_Blank",
    "levelStats": [
      [
        "+15% Damage"
      ],
      [
        "+30% Damage"
      ],
      [
        "+45% Damage"
      ],
      [
        "+60% Damage"
      ],
      [
        "+75% Damage"
      ],
      [
        "+90% Damage"
      ],
      [
        "+105% Damage"
      ],
      [
        "+120% Damage"
      ],
      [
        "+135% Damage"
      ],
      [
        "+150% Damage"
      ],
      [
        "+165% Damage"
      ]
    ]
  },
  "galvanized-hell": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/WeaponFireIterationsSPMod",
    "canonicalName": "Galvanized Hell",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponFireIterationsSPMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedHellMod.png?2ff97",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Hell",
    "levelStats": [
      [
        "+10% Multishot",
        "On Kill:\ +2.7% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+20% Multishot",
        "On Kill:\ +5.5% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+30% Multishot",
        "On Kill:\ +8.2% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+40% Multishot",
        "On Kill:\ +10.9% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+50% Multishot",
        "On Kill:\ +13.6% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+60% Multishot",
        "On Kill:\ +16.4% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+70% Multishot",
        "On Kill:\ +19.1% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+80% Multishot",
        "On Kill:\ +21.8% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+90% Multishot",
        "On Kill:\ +24.5% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+100% Multishot",
        "On Kill:\ +27.3% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+110% Multishot",
        "On Kill:\ +30% Multishot for 20s. Stacks up to 4x."
      ]
    ]
  },
  "galvanized-savvy": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/WeaponStatusChanceSPMod",
    "canonicalName": "Galvanized Savvy",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponStatusChanceSPMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedSavvyMod.png?a2fb8",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Savvy",
    "levelStats": [
      [
        "+7.3% Status Chance",
        "On Kill:\ +3.6% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+14.5% Status Chance",
        "On Kill:\ +7.3% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+21.8% Status Chance",
        "On Kill:\ +10.9% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+29.1% Status Chance",
        "On Kill:\ +14.5% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+36.4% Status Chance",
        "On Kill:\ +18.2% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+43.6% Status Chance",
        "On Kill:\ +21.8% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+50.9% Status Chance",
        "On Kill:\ +25.5% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+58.2% Status Chance",
        "On Kill:\ +29.1% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+65.5% Status Chance",
        "On Kill:\ +32.7% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+72.7% Status Chance",
        "On Kill:\ +36.4% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ],
      [
        "+80% Status Chance",
        "On Kill:\ +40% Direct Damage per Status Type affecting the target for 20s. Stacks up to 2x."
      ]
    ]
  },
  "critical-deceleration": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/DualStat/CorruptedCritChanceFireRateShotgun",
    "canonicalName": "Critical Deceleration",
    "imageUrl": "https://cdn.warframestat.us/img/CorruptedCritChanceFireRateShotgunMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/CriticalDecelerationMod.png?f7885",
    "wikiUrl": "https://wiki.warframe.com/w/Critical_Deceleration",
    "levelStats": [
      [
        "+33.3% Critical Chance",
        "-3.3% Fire Rate"
      ],
      [
        "+66.7% Critical Chance",
        "-6.7% Fire Rate"
      ],
      [
        "+100% Critical Chance",
        "-10% Fire Rate"
      ],
      [
        "+133.3% Critical Chance",
        "-13.3% Fire Rate"
      ],
      [
        "+166.7% Critical Chance",
        "-16.6% Fire Rate"
      ],
      [
        "+200% Critical Chance",
        "-20% Fire Rate"
      ]
    ]
  },
  "primed-ravage": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/Expert/WeaponCritDamageModExpert",
    "canonicalName": "Primed Ravage",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunCritDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedRavageMod.png?450ba",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Ravage",
    "levelStats": [
      [
        "+10% Critical Damage"
      ],
      [
        "+20% Critical Damage"
      ],
      [
        "+30% Critical Damage"
      ],
      [
        "+40% Critical Damage"
      ],
      [
        "+50% Critical Damage"
      ],
      [
        "+60% Critical Damage"
      ],
      [
        "+70% Critical Damage"
      ],
      [
        "+80% Critical Damage"
      ],
      [
        "+90% Critical Damage"
      ],
      [
        "+100% Critical Damage"
      ],
      [
        "+110% Critical Damage"
      ]
    ]
  },
  "shotgun-barrage": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/WeaponFireRateMod",
    "canonicalName": "Shotgun Barrage",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunFireRateMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ShotgunBarrageMod.png?0d69e",
    "wikiUrl": "https://wiki.warframe.com/w/Shotgun_Barrage",
    "levelStats": [
      [
        "+15% Fire Rate"
      ],
      [
        "+30% Fire Rate"
      ],
      [
        "+45% Fire Rate"
      ],
      [
        "+60% Fire Rate"
      ],
      [
        "+75% Fire Rate"
      ],
      [
        "+90% Fire Rate"
      ]
    ]
  },
  "vigilante-shell": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/DualStat/BlazeMod",
    "canonicalName": "Blaze",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunBlazeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/BlazeMod.png?6b0f6",
    "wikiUrl": "https://wiki.warframe.com/w/Blaze",
    "levelStats": [
      [
        "+15% Damage",
        "+15% Heat"
      ],
      [
        "+30% Damage",
        "+30% Heat"
      ],
      [
        "+45% Damage",
        "+45% Heat"
      ],
      [
        "+60% Damage",
        "+60% Heat"
      ]
    ]
  },
  "primed-charged-shell": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/Expert/WeaponElectricityDamageModExpert",
    "canonicalName": "Primed Charged Shell",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunElectricityDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedChargedShellMod.png?3f969",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Charged_Shell",
    "levelStats": [
      [
        "+15% Electricity"
      ],
      [
        "+30% Electricity"
      ],
      [
        "+45% Electricity"
      ],
      [
        "+60% Electricity"
      ],
      [
        "+75% Electricity"
      ],
      [
        "+90% Electricity"
      ],
      [
        "+105% Electricity"
      ],
      [
        "+120% Electricity"
      ],
      [
        "+135% Electricity"
      ],
      [
        "+150% Electricity"
      ],
      [
        "+165% Electricity"
      ]
    ]
  },
  "toxic-barrage": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/DualStat/PoisonEventShotgunMod",
    "canonicalName": "Toxic Barrage",
    "imageUrl": "https://cdn.warframestat.us/img/PoisonEventShotgunMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ToxicBarrageMod.png?7ff97",
    "wikiUrl": "https://wiki.warframe.com/w/Toxic_Barrage",
    "levelStats": [
      [
        "+15% Toxin",
        "+15% Status Chance"
      ],
      [
        "+30% Toxin",
        "+30% Status Chance"
      ],
      [
        "+45% Toxin",
        "+45% Status Chance"
      ],
      [
        "+60% Toxin",
        "+60% Status Chance"
      ]
    ]
  },
  "frigid-blast": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/DualStat/IceEventShotgunMod",
    "canonicalName": "Frigid Blast",
    "imageUrl": "https://cdn.warframestat.us/img/IceEventShotgunMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/FrigidBlastMod.png?42bdc",
    "wikiUrl": "https://wiki.warframe.com/w/Frigid_Blast",
    "levelStats": [
      [
        "+15% Cold",
        "+15% Status Chance"
      ],
      [
        "+30% Cold",
        "+30% Status Chance"
      ],
      [
        "+45% Cold",
        "+45% Status Chance"
      ],
      [
        "+60% Cold",
        "+60% Status Chance"
      ]
    ]
  },
  "scattering-inferno": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/DualStat/FireEventShotgunMod",
    "canonicalName": "Scattering Inferno",
    "imageUrl": "https://cdn.warframestat.us/img/DualStatFireProcShotgun.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ScatteringInfernoMod.png?e2175",
    "wikiUrl": "https://wiki.warframe.com/w/Scattering_Inferno",
    "levelStats": [
      [
        "+15% Heat",
        "+15% Status Chance"
      ],
      [
        "+30% Heat",
        "+30% Status Chance"
      ],
      [
        "+45% Heat",
        "+45% Status Chance"
      ],
      [
        "+60% Heat",
        "+60% Status Chance"
      ]
    ]
  },
  "shell-shock": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/DualStat/ElectEventShotgunMod",
    "canonicalName": "Shell Shock",
    "imageUrl": "https://cdn.warframestat.us/img/ElectEventShotgunMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ShellShockMod.png?85cab",
    "wikiUrl": "https://wiki.warframe.com/w/Shell_Shock",
    "levelStats": [
      [
        "+15% Electricity",
        "+15% Status Chance"
      ],
      [
        "+30% Electricity",
        "+30% Status Chance"
      ],
      [
        "+45% Electricity",
        "+45% Status Chance"
      ],
      [
        "+60% Electricity",
        "+60% Status Chance"
      ]
    ]
  },
  "primed-cleanse-grineer": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/Expert/WeaponShotgunFactionDamageGrineerExpert",
    "canonicalName": "Primed Cleanse Grineer",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunDamageGrineer.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedCleanseGrineerMod.png?5d576",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Cleanse_Grineer",
    "levelStats": [
      [
        "x1.05 Damage to Grineer"
      ],
      [
        "x1.1 Damage to Grineer"
      ],
      [
        "x1.15 Damage to Grineer"
      ],
      [
        "x1.2 Damage to Grineer"
      ],
      [
        "x1.25 Damage to Grineer"
      ],
      [
        "x1.3 Damage to Grineer"
      ],
      [
        "x1.35 Damage to Grineer"
      ],
      [
        "x1.4 Damage to Grineer"
      ],
      [
        "x1.45 Damage to Grineer"
      ],
      [
        "x1.5 Damage to Grineer"
      ],
      [
        "x1.55 Damage to Grineer"
      ]
    ]
  },
  "primed-chilling-grasp": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/Expert/WeaponFreezeDamageModExpert",
    "canonicalName": "Primed Chilling Grasp",
    "imageUrl": "https://cdn.warframestat.us/img/ShotgunFreezeDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedChillingGraspMod.png?8bffd",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Chilling_Grasp",
    "levelStats": [
      [
        "+15% Cold"
      ],
      [
        "+30% Cold"
      ],
      [
        "+45% Cold"
      ],
      [
        "+60% Cold"
      ],
      [
        "+75% Cold"
      ],
      [
        "+90% Cold"
      ],
      [
        "+105% Cold"
      ],
      [
        "+120% Cold"
      ],
      [
        "+135% Cold"
      ],
      [
        "+150% Cold"
      ],
      [
        "+165% Cold"
      ]
    ]
  },
  "fatal-acceleration": {
    "uniqueName": "/Lotus/Upgrades/Mods/Shotgun/WeaponProjectileSpeedMod",
    "canonicalName": "Fatal Acceleration",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponProjectileSpeedShotgunMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/FatalAccelerationMod.png?650d2",
    "wikiUrl": "https://wiki.warframe.com/w/Fatal_Acceleration",
    "levelStats": [
      [
        "+10% Projectile Speed"
      ],
      [
        "+20% Projectile Speed"
      ],
      [
        "+30% Projectile Speed"
      ],
      [
        "+40% Projectile Speed"
      ]
    ]
  },
  "hornet-strike": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/WeaponDamageAmountMod",
    "canonicalName": "Hornet Strike",
    "imageUrl": "https://cdn.warframestat.us/img/PistolDamageAmountMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HornetStrikeMod.png?37dcd",
    "wikiUrl": "https://wiki.warframe.com/w/Hornet_Strike",
    "levelStats": [
      [
        "+20% Damage"
      ],
      [
        "+40% Damage"
      ],
      [
        "+60% Damage"
      ],
      [
        "+80% Damage"
      ],
      [
        "+100% Damage"
      ],
      [
        "+120% Damage"
      ],
      [
        "+140% Damage"
      ],
      [
        "+160% Damage"
      ],
      [
        "+180% Damage"
      ],
      [
        "+200% Damage"
      ],
      [
        "+220% Damage"
      ]
    ]
  },
  "galvanized-diffusion": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/WeaponFireIterationsSPMod",
    "canonicalName": "Galvanized Diffusion",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponFireIterationsSPModMods.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedDiffusionMod.png?9fd08",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Diffusion",
    "levelStats": [
      [
        "+10% Multishot",
        "On Kill:\ +2.7% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+20% Multishot",
        "On Kill:\ +5.5% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+30% Multishot",
        "On Kill:\ +8.2% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+40% Multishot",
        "On Kill:\ +10.9% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+50% Multishot",
        "On Kill:\ +13.6% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+60% Multishot",
        "On Kill:\ +16.4% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+70% Multishot",
        "On Kill:\ +19.1% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+80% Multishot",
        "On Kill:\ +21.8% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+90% Multishot",
        "On Kill:\ +24.5% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+100% Multishot",
        "On Kill:\ +27.3% Multishot for 20s. Stacks up to 4x."
      ],
      [
        "+110% Multishot",
        "On Kill:\ +30% Multishot for 20s. Stacks up to 4x."
      ]
    ]
  },
  "galvanized-shot": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/WeaponStatusChanceSPMod",
    "canonicalName": "Galvanized Shot",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponStatusChanceSPModMods.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedShotMod.png?cb675",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Shot",
    "levelStats": [
      [
        "+7.3% Status Chance",
        "On Kill:\ +3.6% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+14.5% Status Chance",
        "On Kill:\ +7.3% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+21.8% Status Chance",
        "On Kill:\ +10.9% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+29.1% Status Chance",
        "On Kill:\ +14.5% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+36.4% Status Chance",
        "On Kill:\ +18.2% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+43.6% Status Chance",
        "On Kill:\ +21.8% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+50.9% Status Chance",
        "On Kill:\ +25.5% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+58.2% Status Chance",
        "On Kill:\ +29.1% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+65.5% Status Chance",
        "On Kill:\ +32.7% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+72.7% Status Chance",
        "On Kill:\ +36.4% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ],
      [
        "+80% Status Chance",
        "On Kill:\ +40% Direct Damage per Status Type affecting the target for 14s. Stacks up to 3x."
      ]
    ]
  },
  "creeping-bullseye": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/CorruptedCritChanceFireRatePistol",
    "canonicalName": "Creeping Bullseye",
    "imageUrl": "https://cdn.warframestat.us/img/CorruptedCritChanceFireRatePistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/CreepingBullseyeMod.png?283ee",
    "wikiUrl": "https://wiki.warframe.com/w/Creeping_Bullseye",
    "levelStats": [
      [
        "+33.3% Critical Chance",
        "-3.3% Fire Rate"
      ],
      [
        "+66.7% Critical Chance",
        "-6.7% Fire Rate"
      ],
      [
        "+100% Critical Chance",
        "-10% Fire Rate"
      ],
      [
        "+133.3% Critical Chance",
        "-13.3% Fire Rate"
      ],
      [
        "+166.7% Critical Chance",
        "-16.7% Fire Rate"
      ],
      [
        "+200% Critical Chance",
        "-20% Fire Rate"
      ]
    ]
  },
  "primed-pistol-gambit": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/Expert/WeaponCritChanceModBeginnerExpert",
    "canonicalName": "Primed Pistol Gambit",
    "imageUrl": "https://cdn.warframestat.us/img/PistolCritChanceMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedPistolGambitMod.png?3ede1",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Pistol_Gambit",
    "levelStats": [
      [
        "+17% Critical Chance"
      ],
      [
        "+34% Critical Chance"
      ],
      [
        "+51% Critical Chance"
      ],
      [
        "+68% Critical Chance"
      ],
      [
        "+85% Critical Chance"
      ],
      [
        "+102% Critical Chance"
      ],
      [
        "+119% Critical Chance"
      ],
      [
        "+136% Critical Chance"
      ],
      [
        "+153% Critical Chance"
      ],
      [
        "+170% Critical Chance"
      ],
      [
        "+187% Critical Chance"
      ]
    ]
  },
  "primed-target-cracker": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/Expert/PrimedWeaponCritDamageMod",
    "canonicalName": "Primed Target Cracker",
    "imageUrl": "https://cdn.warframestat.us/img/PistolCritDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedTargetCrackerMod.png?008ba",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Target_Cracker",
    "levelStats": [
      [
        "+10% Critical Damage"
      ],
      [
        "+20% Critical Damage"
      ],
      [
        "+30% Critical Damage"
      ],
      [
        "+40% Critical Damage"
      ],
      [
        "+50% Critical Damage"
      ],
      [
        "+60% Critical Damage"
      ],
      [
        "+70% Critical Damage"
      ],
      [
        "+80% Critical Damage"
      ],
      [
        "+90% Critical Damage"
      ],
      [
        "+100% Critical Damage"
      ],
      [
        "+110% Critical Damage"
      ]
    ]
  },
  "lethal-torrent": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/GrinderMod",
    "canonicalName": "Lethal Torrent",
    "imageUrl": "https://cdn.warframestat.us/img/Grinder.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/LethalTorrentMod.png?20d25",
    "wikiUrl": "https://wiki.warframe.com/w/Lethal_Torrent",
    "levelStats": [
      [
        "+10% Fire Rate",
        "+10% Multishot"
      ],
      [
        "+20% Fire Rate",
        "+20% Multishot"
      ],
      [
        "+30% Fire Rate",
        "+30% Multishot"
      ],
      [
        "+40% Fire Rate",
        "+40% Multishot"
      ],
      [
        "+50% Fire Rate",
        "+50% Multishot"
      ],
      [
        "+60% Fire Rate",
        "+60% Multishot"
      ]
    ]
  },
  "anemic-agility": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/CorruptedFireRateDamagePistol",
    "canonicalName": "Anemic Agility",
    "imageUrl": "https://cdn.warframestat.us/img/CorruptedFireRateDamagePistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/AnemicAgilityMod.png?f9ba1",
    "wikiUrl": "https://wiki.warframe.com/w/Anemic_Agility",
    "levelStats": [
      [
        "+15% Fire Rate",
        "-2.5% Damage"
      ],
      [
        "+30% Fire Rate",
        "-5% Damage"
      ],
      [
        "+45% Fire Rate",
        "-7.5% Damage"
      ],
      [
        "+60% Fire Rate",
        "-10% Damage"
      ],
      [
        "+75% Fire Rate",
        "-12.5% Damage"
      ],
      [
        "+90% Fire Rate",
        "-15% Damage"
      ]
    ]
  },
  "primed-heated-charge": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/Expert/WeaponFireDamageModExpert",
    "canonicalName": "Primed Heated Charge",
    "imageUrl": "https://cdn.warframestat.us/img/PistolFireDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedHeatedChargeMod.png?ca023",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Heated_Charge",
    "levelStats": [
      [
        "+15% Heat"
      ],
      [
        "+30% Heat"
      ],
      [
        "+45% Heat"
      ],
      [
        "+60% Heat"
      ],
      [
        "+75% Heat"
      ],
      [
        "+90% Heat"
      ],
      [
        "+105% Heat"
      ],
      [
        "+120% Heat"
      ],
      [
        "+135% Heat"
      ],
      [
        "+150% Heat"
      ],
      [
        "+165% Heat"
      ]
    ]
  },
  "primed-convulsion": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/Expert/PrimedWeaponElectricityDamageMod",
    "canonicalName": "Primed Convulsion",
    "imageUrl": "https://cdn.warframestat.us/img/PistolElectricityDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedConvulsionMod.png?72f2e",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Convulsion",
    "levelStats": [
      [
        "+15% Electricity"
      ],
      [
        "+30% Electricity"
      ],
      [
        "+45% Electricity"
      ],
      [
        "+60% Electricity"
      ],
      [
        "+75% Electricity"
      ],
      [
        "+90% Electricity"
      ],
      [
        "+105% Electricity"
      ],
      [
        "+120% Electricity"
      ],
      [
        "+135% Electricity"
      ],
      [
        "+150% Electricity"
      ],
      [
        "+165% Electricity"
      ]
    ]
  },
  "pestilence": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/PoisonEventPistolMod",
    "canonicalName": "Pistol Pestilence",
    "imageUrl": "https://cdn.warframestat.us/img/PoisonEventPistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PistolPestilenceMod.png?f876f",
    "wikiUrl": "https://wiki.warframe.com/w/Pistol_Pestilence",
    "levelStats": [
      [
        "+15% Toxin",
        "+15% Status Chance"
      ],
      [
        "+30% Toxin",
        "+30% Status Chance"
      ],
      [
        "+45% Toxin",
        "+45% Status Chance"
      ],
      [
        "+60% Toxin",
        "+60% Status Chance"
      ]
    ]
  },
  "frostbite": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/IceEventPistolMod",
    "canonicalName": "Frostbite",
    "imageUrl": "https://cdn.warframestat.us/img/IceEventPistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/FrostbiteMod.png?818eb",
    "wikiUrl": "https://wiki.warframe.com/w/Frostbite",
    "levelStats": [
      [
        "+15% Cold",
        "+15% Status Chance"
      ],
      [
        "+30% Cold",
        "+30% Status Chance"
      ],
      [
        "+45% Cold",
        "+45% Status Chance"
      ],
      [
        "+60% Cold",
        "+60% Status Chance"
      ]
    ]
  },
  "scorch": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/FireEventPistolMod",
    "canonicalName": "Scorch",
    "imageUrl": "https://cdn.warframestat.us/img/DualStatFireProcPistol.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ScorchMod.png?d189b",
    "wikiUrl": "https://wiki.warframe.com/w/Scorch",
    "levelStats": [
      [
        "+15% Heat",
        "+15% Status Chance"
      ],
      [
        "+30% Heat",
        "+30% Status Chance"
      ],
      [
        "+45% Heat",
        "+45% Status Chance"
      ],
      [
        "+60% Heat",
        "+60% Status Chance"
      ]
    ]
  },
  "jolt": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/DualStat/ElectEventPistolMod",
    "canonicalName": "Jolt",
    "imageUrl": "https://cdn.warframestat.us/img/ElectEventPistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/JoltMod.png?728db",
    "wikiUrl": "https://wiki.warframe.com/w/Jolt",
    "levelStats": [
      [
        "+15% Electricity",
        "+15% Status Chance"
      ],
      [
        "+30% Electricity",
        "+30% Status Chance"
      ],
      [
        "+45% Electricity",
        "+45% Status Chance"
      ],
      [
        "+60% Electricity",
        "+60% Status Chance"
      ]
    ]
  },
  "primed-expel-grineer": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/Expert/WeaponPistolFactionDamageGrineerExpert",
    "canonicalName": "Primed Expel Grineer",
    "imageUrl": "https://cdn.warframestat.us/img/PistolDamageGrineer.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedExpelGrineerMod.png?51ca9",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Expel_Grineer",
    "levelStats": [
      [
        "x1.05 Damage to Grineer"
      ],
      [
        "x1.1 Damage to Grineer"
      ],
      [
        "x1.15 Damage to Grineer"
      ],
      [
        "x1.2 Damage to Grineer"
      ],
      [
        "x1.25 Damage to Grineer"
      ],
      [
        "x1.3 Damage to Grineer"
      ],
      [
        "x1.35 Damage to Grineer"
      ],
      [
        "x1.4 Damage to Grineer"
      ],
      [
        "x1.45 Damage to Grineer"
      ],
      [
        "x1.5 Damage to Grineer"
      ],
      [
        "x1.55 Damage to Grineer"
      ]
    ]
  },
  "lethal-momentum": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/WeaponProjectileSpeedMod",
    "canonicalName": "Lethal Momentum",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponProjectileSpeedPistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/LethalMomentumMod.png?7f488",
    "wikiUrl": "https://wiki.warframe.com/w/Lethal_Momentum",
    "levelStats": [
      [
        "+10% Projectile Speed"
      ],
      [
        "+20% Projectile Speed"
      ],
      [
        "+30% Projectile Speed"
      ],
      [
        "+40% Projectile Speed"
      ]
    ]
  },
  "hemorrhage": {
    "uniqueName": "/Lotus/Upgrades/Mods/Pistol/WeaponBleedOnImpactPistolMod",
    "canonicalName": "Hemorrhage",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponBleedOnImpactPistolMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HemorrhageMod.png?191b6",
    "wikiUrl": "https://wiki.warframe.com/w/Hemorrhage",
    "levelStats": [
      [
        "Impact Status Effects have 10% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 15% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 20% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 25% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 30% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ],
      [
        "Impact Status Effects have 35% chance to apply a Slash Status Effect (x2 when Fire Rate is below 2.5)"
      ]
    ]
  },
  "condition-overload": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/WeaponDamageIfVictimProcActive",
    "canonicalName": "Condition Overload",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponDamageIfVictimProcActive.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ConditionOverloadMod.png?44763",
    "wikiUrl": "https://wiki.warframe.com/w/Condition_Overload",
    "levelStats": [
      [
        "+13.3% Melee Damage per Status Type affecting the target"
      ],
      [
        "+26.7% Melee Damage per Status Type affecting the target"
      ],
      [
        "+40% Melee Damage per Status Type affecting the target"
      ],
      [
        "+53.3% Melee Damage per Status Type affecting the target"
      ],
      [
        "+66.7% Melee Damage per Status Type affecting the target"
      ],
      [
        "+80% Melee Damage per Status Type affecting the target"
      ]
    ]
  },
  "primed-pressure-point": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Expert/WeaponMeleeDamageModExpert",
    "canonicalName": "Primed Pressure Point",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedPressurePointMod.png?d530f",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Pressure_Point",
    "levelStats": [
      [
        "+15% Melee Damage"
      ],
      [
        "+30% Melee Damage"
      ],
      [
        "+45% Melee Damage"
      ],
      [
        "+60% Melee Damage"
      ],
      [
        "+75% Melee Damage"
      ],
      [
        "+90% Melee Damage"
      ],
      [
        "+105% Melee Damage"
      ],
      [
        "+120% Melee Damage"
      ],
      [
        "+135% Melee Damage"
      ],
      [
        "+150% Melee Damage"
      ],
      [
        "+165% Melee Damage"
      ]
    ]
  },
  "blood-rush": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Event/ComboCritChanceMod",
    "canonicalName": "Blood Rush",
    "imageUrl": "https://cdn.warframestat.us/img/ComboCritChanceMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/BloodRushMod.png?17470",
    "wikiUrl": "https://wiki.warframe.com/w/Blood_Rush",
    "levelStats": [
      [
        "+3.6% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+7.3% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+10.9% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+14.6% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+18.2% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+21.8% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+25.5% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+29.1% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+32.8% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+36.4% Critical Chance stacks with Combo Multiplier"
      ],
      [
        "+40% Critical Chance stacks with Combo Multiplier"
      ]
    ]
  },
  "weeping-wounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Event/ComboStatusChanceMod",
    "canonicalName": "Weeping Wounds",
    "imageUrl": "https://cdn.warframestat.us/img/ComboStatusChanceMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/WeepingWoundsMod.png?96b8d",
    "wikiUrl": "https://wiki.warframe.com/w/Weeping_Wounds",
    "levelStats": [
      [
        "+6.7% Status Chance per Combo Multiplier"
      ],
      [
        "+13.3% Status Chance per Combo Multiplier"
      ],
      [
        "+20% Status Chance per Combo Multiplier"
      ],
      [
        "+26.7% Status Chance per Combo Multiplier"
      ],
      [
        "+33.3% Status Chance per Combo Multiplier"
      ],
      [
        "+40% Status Chance per Combo Multiplier"
      ]
    ]
  },
  "organ-shatter": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/WeaponCritDamageMod",
    "canonicalName": "Organ Shatter",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeCritDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/OrganShatterMod.png?ffc15",
    "wikiUrl": "https://wiki.warframe.com/w/Organ_Shatter",
    "levelStats": [
      [
        "+15% Critical Damage"
      ],
      [
        "+30% Critical Damage"
      ],
      [
        "+45% Critical Damage"
      ],
      [
        "+60% Critical Damage"
      ],
      [
        "+75% Critical Damage"
      ],
      [
        "+90% Critical Damage"
      ]
    ]
  },
  "amalgam-organ-shatter": {
    "uniqueName": "/Lotus/Upgrades/Mods/DualSource/Melee/CritDamageChargeSpeedMod",
    "canonicalName": "Amalgam Organ Shatter",
    "imageUrl": "https://cdn.warframestat.us/img/SwiftShatter.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/AmalgamOrganShatterMod.png?89717",
    "wikiUrl": "https://wiki.warframe.com/w/Amalgam_Organ_Shatter",
    "levelStats": [
      [
        "+14% Critical Damage",
        "+10% Heavy Attack Wind Up Speed"
      ],
      [
        "+28% Critical Damage",
        "+20% Heavy Attack Wind Up Speed"
      ],
      [
        "+42% Critical Damage",
        "+30% Heavy Attack Wind Up Speed"
      ],
      [
        "+56% Critical Damage",
        "+40% Heavy Attack Wind Up Speed"
      ],
      [
        "+71% Critical Damage",
        "+50% Heavy Attack Wind Up Speed"
      ],
      [
        "+85% Critical Damage",
        "+60% Heavy Attack Wind Up Speed"
      ]
    ]
  },
  "sacrificial-steel": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sets/Sacrifice/MeleeSacrificeModB",
    "canonicalName": "Sacrificial Steel",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeSacrificeModB.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/SacrificialSteelMod.png?43352",
    "wikiUrl": "https://wiki.warframe.com/w/Sacrificial_Steel",
    "levelStats": [
      [
        "+20% Critical Chance (x2 for Heavy Attacks)",
        "x1.03 Damage to Sentients"
      ],
      [
        "+40% Critical Chance (x2 for Heavy Attacks)",
        "x1.06 Damage to Sentients"
      ],
      [
        "+60% Critical Chance (x2 for Heavy Attacks)",
        "x1.09 Damage to Sentients"
      ],
      [
        "+80% Critical Chance (x2 for Heavy Attacks)",
        "x1.12 Damage to Sentients"
      ],
      [
        "+100% Critical Chance (x2 for Heavy Attacks)",
        "x1.15 Damage to Sentients"
      ],
      [
        "+120% Critical Chance (x2 for Heavy Attacks)",
        "x1.18 Damage to Sentients"
      ],
      [
        "+140% Critical Chance (x2 for Heavy Attacks)",
        "x1.21 Damage to Sentients"
      ],
      [
        "+160% Critical Chance (x2 for Heavy Attacks)",
        "x1.24 Damage to Sentients"
      ],
      [
        "+180% Critical Chance (x2 for Heavy Attacks)",
        "x1.27 Damage to Sentients"
      ],
      [
        "+200% Critical Chance (x2 for Heavy Attacks)",
        "x1.3 Damage to Sentients"
      ],
      [
        "+220% Critical Chance (x2 for Heavy Attacks)",
        "x1.33 Damage to Sentients"
      ]
    ],
    "modSet": "Sacrificial Set",
    "modSetStats": [
      "Enhances mods in this set (+25% bonus to set mod stats when both Sacrificial mods are equipped)."
    ]
  },
  "primed-reach": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Expert/WeaponMeleeRangeIncModExpert",
    "canonicalName": "Primed Reach",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeRangeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedReachMod.png?58fbb",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Reach",
    "levelStats": [
      [
        "+0.3 Range"
      ],
      [
        "+0.5 Range"
      ],
      [
        "+0.8 Range"
      ],
      [
        "+1.1 Range"
      ],
      [
        "+1.4 Range"
      ],
      [
        "+1.6 Range"
      ],
      [
        "+1.9 Range"
      ],
      [
        "+2.2 Range"
      ],
      [
        "+2.5 Range"
      ],
      [
        "+2.7 Range"
      ],
      [
        "+3 Range"
      ]
    ]
  },
  "berserker-fury": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/WeaponCritFireRateBonusMod",
    "canonicalName": "Berserker Fury",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeBerserkerMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/BerserkerFuryMod.png?9d9cb",
    "wikiUrl": "https://wiki.warframe.com/w/Berserker_Fury",
    "levelStats": [
      [
        "On Melee Kill:\ +5.8% Attack Speed for 10s. Stacks up to 2x."
      ],
      [
        "On Melee Kill:\ +11.7% Attack Speed for 10s. Stacks up to 2x."
      ],
      [
        "On Melee Kill:\ +17.5% Attack Speed for 10s. Stacks up to 2x."
      ],
      [
        "On Melee Kill:\ +23.3% Attack Speed for 10s. Stacks up to 2x."
      ],
      [
        "On Melee Kill:\ +29.2% Attack Speed for 10s. Stacks up to 2x."
      ],
      [
        "On Melee Kill:\ +35% Attack Speed for 10s. Stacks up to 2x."
      ]
    ]
  },
  "primed-fury": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Expert/WeaponFireRateModExpert",
    "canonicalName": "Primed Fury",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeFireRateMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedFuryMod.png?1dafc",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Fury",
    "levelStats": [
      [
        "+5% Attack Speed"
      ],
      [
        "+10% Attack Speed"
      ],
      [
        "+15% Attack Speed"
      ],
      [
        "+20% Attack Speed"
      ],
      [
        "+25% Attack Speed"
      ],
      [
        "+30% Attack Speed"
      ],
      [
        "+35% Attack Speed"
      ],
      [
        "+40% Attack Speed"
      ],
      [
        "+45% Attack Speed"
      ],
      [
        "+50% Attack Speed"
      ],
      [
        "+55% Attack Speed"
      ]
    ]
  },
  "corrupt-charge": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/DualStat/CorruptedHeavyDamageChargeSpeedMod",
    "canonicalName": "Corrupt Charge",
    "imageUrl": "https://cdn.warframestat.us/img/ChannelingCorruptChargeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/CorruptChargeMod.png?fa83f",
    "wikiUrl": "https://wiki.warframe.com/w/Corrupt_Charge",
    "levelStats": [
      [
        "+7.5 Initial Combo",
        "-12.5% Combo Duration"
      ],
      [
        "+15 Initial Combo",
        "-25% Combo Duration"
      ],
      [
        "+22.5 Initial Combo",
        "-37.5% Combo Duration"
      ],
      [
        "+30 Initial Combo",
        "-50% Combo Duration"
      ]
    ]
  },
  "primed-fever-strike": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Expert/WeaponToxinDamageModExpert",
    "canonicalName": "Primed Fever Strike",
    "imageUrl": "https://cdn.warframestat.us/img/PoisonDamageMeleeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedFeverStrikeMod.png?3d976",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Fever_Strike",
    "levelStats": [
      [
        "+15% Toxin"
      ],
      [
        "+30% Toxin"
      ],
      [
        "+45% Toxin"
      ],
      [
        "+60% Toxin"
      ],
      [
        "+75% Toxin"
      ],
      [
        "+90% Toxin"
      ],
      [
        "+105% Toxin"
      ],
      [
        "+120% Toxin"
      ],
      [
        "+135% Toxin"
      ],
      [
        "+150% Toxin"
      ],
      [
        "+165% Toxin"
      ]
    ]
  },
  "vicious-frost": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/DualStat/IceEventMeleeMod",
    "canonicalName": "Vicious Frost",
    "imageUrl": "https://cdn.warframestat.us/img/IceEventMeleeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ViciousFrostMod.png?b7409",
    "wikiUrl": "https://wiki.warframe.com/w/Vicious_Frost",
    "levelStats": [
      [
        "+15% Cold",
        "+15% Status Chance"
      ],
      [
        "+30% Cold",
        "+30% Status Chance"
      ],
      [
        "+45% Cold",
        "+45% Status Chance"
      ],
      [
        "+60% Cold",
        "+60% Status Chance"
      ]
    ]
  },
  "virulent-scourge": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/DualStat/PoisonEventMeleeMod",
    "canonicalName": "Virulent Scourge",
    "imageUrl": "https://cdn.warframestat.us/img/PoisonEventMeleeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VirulentScourgeMod.png?b9a99",
    "wikiUrl": "https://wiki.warframe.com/w/Virulent_Scourge",
    "levelStats": [
      [
        "+15% Toxin",
        "+15% Status Chance"
      ],
      [
        "+30% Toxin",
        "+30% Status Chance"
      ],
      [
        "+45% Toxin",
        "+45% Status Chance"
      ],
      [
        "+60% Toxin",
        "+60% Status Chance"
      ]
    ]
  },
  "voltaic-strike": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/DualStat/ElectEventMeleeMod",
    "canonicalName": "Voltaic Strike",
    "imageUrl": "https://cdn.warframestat.us/img/ElectEventMeleeMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VoltaicStrikeMod.png?8d877",
    "wikiUrl": "https://wiki.warframe.com/w/Voltaic_Strike",
    "levelStats": [
      [
        "+15% Electricity",
        "+15% Status Chance"
      ],
      [
        "+30% Electricity",
        "+30% Status Chance"
      ],
      [
        "+45% Electricity",
        "+45% Status Chance"
      ],
      [
        "+60% Electricity",
        "+60% Status Chance"
      ]
    ]
  },
  "primed-smite-grineer": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Expert/WeaponMeleeFactionDamageGrineerExpert",
    "canonicalName": "Primed Smite Grineer",
    "imageUrl": "https://cdn.warframestat.us/img/MeleeDamageGrineer.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedSmiteGrineerMod.png?de706",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Smite_Grineer",
    "levelStats": [
      [
        "x1.05 Damage to Grineer"
      ],
      [
        "x1.1 Damage to Grineer"
      ],
      [
        "x1.15 Damage to Grineer"
      ],
      [
        "x1.2 Damage to Grineer"
      ],
      [
        "x1.25 Damage to Grineer"
      ],
      [
        "x1.3 Damage to Grineer"
      ],
      [
        "x1.35 Damage to Grineer"
      ],
      [
        "x1.4 Damage to Grineer"
      ],
      [
        "x1.45 Damage to Grineer"
      ],
      [
        "x1.5 Damage to Grineer"
      ],
      [
        "x1.55 Damage to Grineer"
      ]
    ]
  },
  "galvanized-steel": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/Expert/WeaponCritChanceSPMod",
    "canonicalName": "Galvanized Steel",
    "imageUrl": "https://cdn.warframestat.us/img/WeaponCritChanceSPMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/GalvanizedSteelMod.png?297dd",
    "wikiUrl": "https://wiki.warframe.com/w/Galvanized_Steel",
    "levelStats": [
      [
        "+10% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +2.7% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+20% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +5.5% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+30% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +8.2% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+40% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +10.9% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+50% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +13.6% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+60% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +16.4% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+70% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +19.1% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+80% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +21.8% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+90% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +24.5% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+100% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +27.3% Critical Damage for 20s. Stacks up to 4x."
      ],
      [
        "+110% Critical Chance (x2 for Heavy Attacks)",
        "On Melee Kill:\ +30% Critical Damage for 20s. Stacks up to 4x."
      ]
    ]
  },
  "volatile-quick-return": {
    "uniqueName": "/Lotus/Upgrades/Mods/Melee/WeaponGlaiveExplodingReflectionDecreaseMod",
    "canonicalName": "Volatile Quick Return",
    "imageUrl": "https://cdn.warframestat.us/img/VolatileQuickReturnMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VolatileQuickReturnMod.png?f45b9",
    "wikiUrl": "https://wiki.warframe.com/w/Volatile_Quick_Return",
    "levelStats": [
      [
        "-1 Bounce",
        "+0.8 Blast Radius",
        "+25% Chance to explode on Bounce (Disables Punch Through)"
      ],
      [
        "-2 Bounce",
        "+1.5 Blast Radius",
        "+50% Chance to explode on Bounce (Disables Punch Through)"
      ],
      [
        "-3 Bounce",
        "+2.3 Blast Radius",
        "+75% Chance to explode on Bounce (Disables Punch Through)"
      ],
      [
        "-4 Bounce",
        "+3 Blast Radius",
        "+100% Chance to explode on Bounce (Disables Punch Through)"
      ]
    ]
  },
  "rubedo-lined-barrel": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRifleDamageAmountMod",
    "canonicalName": "Rubedo-Lined Barrel",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleDamageAmountMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/Rubedo-LinedBarrelMod.png?28030",
    "wikiUrl": "https://wiki.warframe.com/w/Rubedo-Lined_Barrel",
    "levelStats": [
      [
        "+16.7% Damage"
      ],
      [
        "+33.3% Damage"
      ],
      [
        "+50% Damage"
      ],
      [
        "+66.6% Damage"
      ],
      [
        "+83.3% Damage"
      ],
      [
        "+100% Damage"
      ]
    ]
  },
  "primed-rubedo-lined-barrel": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/Expert/ArchwingRifleDamageAmountModExpert",
    "canonicalName": "Primed Rubedo-Lined Barrel",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleDamageAmountMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrimedRubedo-LinedBarrelMod.png?35a11",
    "wikiUrl": "https://wiki.warframe.com/w/Primed_Rubedo-Lined_Barrel",
    "levelStats": [
      [
        "+17% Damage"
      ],
      [
        "+34% Damage"
      ],
      [
        "+51% Damage"
      ],
      [
        "+68% Damage"
      ],
      [
        "+85% Damage"
      ],
      [
        "+102% Damage"
      ],
      [
        "+119% Damage"
      ],
      [
        "+136% Damage"
      ],
      [
        "+153% Damage"
      ],
      [
        "+170% Damage"
      ],
      [
        "+187% Damage"
      ]
    ]
  },
  "dual-rounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRifleFireIterationsMod",
    "canonicalName": "Dual Rounds",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleFireIterationsMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/DualRoundsMod.png?11f56",
    "wikiUrl": "https://wiki.warframe.com/w/Dual_Rounds",
    "levelStats": [
      [
        "+10% Multishot"
      ],
      [
        "+20% Multishot"
      ],
      [
        "+30% Multishot"
      ],
      [
        "+40% Multishot"
      ],
      [
        "+50% Multishot"
      ],
      [
        "+60% Multishot"
      ]
    ]
  },
  "parallax-scope": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRifleCritChanceMod",
    "canonicalName": "Parallax Scope",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleCritChanceMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ParallaxScopeMod.png?ba859",
    "wikiUrl": "https://wiki.warframe.com/w/Parallax_Scope",
    "levelStats": [
      [
        "+25% Critical Chance"
      ],
      [
        "+50% Critical Chance"
      ],
      [
        "+75% Critical Chance"
      ],
      [
        "+100% Critical Chance"
      ]
    ]
  },
  "critical-focus": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRifleCritChanceDamageAimingMod",
    "canonicalName": "Critical Focus",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleCritChanceDamageAimingMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/CriticalFocusMod.png?6edd1",
    "wikiUrl": "https://wiki.warframe.com/w/Critical_Focus",
    "levelStats": [
      [
        "+10% Critical Chance and Damage when Aiming"
      ],
      [
        "+20% Critical Chance and Damage when Aiming"
      ],
      [
        "+30% Critical Chance and Damage when Aiming"
      ],
      [
        "+40% Critical Chance and Damage when Aiming"
      ],
      [
        "+50% Critical Chance and Damage when Aiming"
      ],
      [
        "+60% Critical Chance and Damage when Aiming"
      ]
    ]
  },
  "hollowed-bullets": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRifleCritDamageMod",
    "canonicalName": "Hollowed Bullets",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleCritDamageMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/HollowedBulletsMod.png?d15bb",
    "wikiUrl": "https://wiki.warframe.com/w/Hollowed_Bullets",
    "levelStats": [
      [
        "+20% Critical Damage"
      ],
      [
        "+40% Critical Damage"
      ],
      [
        "+60% Critical Damage"
      ],
      [
        "+80% Critical Damage"
      ]
    ]
  },
  "automatic-trigger": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRifleFireRateMod",
    "canonicalName": "Automatic Trigger",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRifleFireRateMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/AutomaticTriggerMod.png?7a62a",
    "wikiUrl": "https://wiki.warframe.com/w/Automatic_Trigger",
    "levelStats": [
      [
        "+10% Fire Rate"
      ],
      [
        "+20% Fire Rate"
      ],
      [
        "+30% Fire Rate"
      ],
      [
        "+40% Fire Rate"
      ],
      [
        "+50% Fire Rate"
      ],
      [
        "+60% Fire Rate"
      ]
    ]
  },
  "venomous-clip": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingWeaponToxinDamageMod",
    "canonicalName": "Venomous Clip",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingWeaponToxinDamageModRifle.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/VenomousClipMod.png?8c213",
    "wikiUrl": "https://wiki.warframe.com/w/Venomous_Clip",
    "levelStats": [
      [
        "+20% Toxin"
      ],
      [
        "+40% Toxin"
      ],
      [
        "+60% Toxin"
      ],
      [
        "+80% Toxin"
      ],
      [
        "+100% Toxin"
      ],
      [
        "+120% Toxin"
      ]
    ]
  },
  "polar-magazine": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingWeaponFreezeDamageMod",
    "canonicalName": "Polar Magazine",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingWeaponFreezeDamageModRifle.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PolarMagazineMod.png?249d9",
    "wikiUrl": "https://wiki.warframe.com/w/Polar_Magazine",
    "levelStats": [
      [
        "+20% Cold"
      ],
      [
        "+40% Cold"
      ],
      [
        "+60% Cold"
      ],
      [
        "+80% Cold"
      ],
      [
        "+100% Cold"
      ],
      [
        "+120% Cold"
      ]
    ]
  },
  "electrified-barrel": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingWeaponElectricityDamageMod",
    "canonicalName": "Electrified Barrel",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingWeaponElectricityDamageModRifle.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/ElectrifiedBarrelMod.png?518a1",
    "wikiUrl": "https://wiki.warframe.com/w/Electrified_Barrel",
    "levelStats": [
      [
        "+20% Electricity"
      ],
      [
        "+40% Electricity"
      ],
      [
        "+60% Electricity"
      ],
      [
        "+80% Electricity"
      ],
      [
        "+100% Electricity"
      ],
      [
        "+120% Electricity"
      ]
    ]
  },
  "combustion-rounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingWeaponFireDamageMod",
    "canonicalName": "Combustion Rounds",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingWeaponFireDamageModRifle.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/CombustionRoundsMod.png?6f49e",
    "wikiUrl": "https://wiki.warframe.com/w/Combustion_Rounds",
    "levelStats": [
      [
        "+20% Heat"
      ],
      [
        "+40% Heat"
      ],
      [
        "+60% Heat"
      ],
      [
        "+80% Heat"
      ],
      [
        "+100% Heat"
      ],
      [
        "+120% Heat"
      ]
    ]
  },
  "sabot-rounds": {
    "uniqueName": "/Lotus/Upgrades/Mods/Archwing/Rifle/ArchwingRiflePunchthroughMod",
    "canonicalName": "Sabot Rounds",
    "imageUrl": "https://cdn.warframestat.us/img/ArchwingRiflePunchthroughMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/SabotRoundsMod.png?d16d9",
    "wikiUrl": "https://wiki.warframe.com/w/Sabot_Rounds",
    "levelStats": [
      [
        "+10% Damage",
        "+0.5 Punch Through"
      ],
      [
        "+20% Damage",
        "+1 Punch Through"
      ],
      [
        "+30% Damage",
        "+1.5 Punch Through"
      ],
      [
        "+40% Damage",
        "+2 Punch Through"
      ],
      [
        "+50% Damage",
        "+2.5 Punch Through"
      ],
      [
        "+60% Damage",
        "+3 Punch Through"
      ]
    ]
  },
  "brute-conditioning": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sentinel/Kubrow/BeastWeapon/BeastBruteConditioningMod",
    "canonicalName": "Brute Conditioning",
    "imageUrl": "https://cdn.warframestat.us/img/BeastBruteConditioningMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/BruteConditioningMod.png?47591",
    "wikiUrl": "https://wiki.warframe.com/w/Brute_Conditioning",
    "levelStats": [
      ["+35% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+70% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+105% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+140% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+175% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+210% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+245% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+280% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+315% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+350% Melee Damage", "Convert all base Physical Damage to Impact Damage"],
      ["+385% Melee Damage", "Convert all base Physical Damage to Impact Damage"]
    ]
  },
  "disabling-conditioning": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sentinel/Kubrow/BeastWeapon/BeastDisablingConditioningMod",
    "canonicalName": "Disabling Conditioning",
    "imageUrl": "https://cdn.warframestat.us/img/BeastDisablingConditionMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/DisablingConditioningMod.png?61a14",
    "wikiUrl": "https://wiki.warframe.com/w/Disabling_Conditioning",
    "levelStats": [
      ["+35% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+70% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+105% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+140% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+175% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+210% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+245% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+280% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+315% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+350% Melee Damage", "Convert all base Physical Damage to Puncture Damage"],
      ["+385% Melee Damage", "Convert all base Physical Damage to Puncture Damage"]
    ]
  },
  "precision-conditioning": {
    "uniqueName": "/Lotus/Upgrades/Mods/Sentinel/Kubrow/BeastWeapon/BeastPrecisionConditioningMod",
    "canonicalName": "Precision Conditioning",
    "imageUrl": "https://cdn.warframestat.us/img/BeastPrecisionConditionMod.jpg",
    "wikiCardUrl": "https://wiki.warframe.com/images/PrecisionConditioningMod.png?1f510",
    "wikiUrl": "https://wiki.warframe.com/w/Precision_Conditioning",
    "levelStats": [
      ["+35% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+70% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+105% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+140% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+175% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+210% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+245% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+280% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+315% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+350% Melee Damage", "Convert all base Physical Damage to Slash Damage"],
      ["+385% Melee Damage", "Convert all base Physical Damage to Slash Damage"]
    ]
  }
};
