import { getCompatibleMods, getModDrainAtRank } from '../data/mods';
import { RIVEN_STAT_META } from '../data/rivenPools';
import { calculateWeaponDamage } from './damageEngine';
import type {
  Enemy,
  EquippedSlot,
  Mod,
  OptimizationObjective,
  OptimizedBuild,
  Polarity,
  Riven,
  SimulationConfig,
  Weapon,
} from '../types/warframe';

const MAX_SLOTS = 8;
const BASE_CAPACITY = 60; // Orokin Catalyst installed

const OPTIMIZER_CACHE = new Map<string, OptimizedBuild[]>();
const MAX_CACHE_ENTRIES = 120;

export function clearOptimizerCache(): void {
  OPTIMIZER_CACHE.clear();
}

function buildOptimizerCacheKey(
  weapon: Weapon,
  riven: Riven | null,
  enemy: Enemy,
  sim: SimulationConfig,
  objective: OptimizationObjective,
  fastMode: boolean
): string {
  const rivenSig = riven
    ? `${riven.id}:${riven.weaponId}:${riven.rank}/${riven.maxRank}:${riven.polarity}:${riven.drain}:${riven.statsAreBaseRank ? 'b' : 'a'}:${riven.positives
        .map((p) => `${p.stat}=${p.value}`)
        .join(',')}|${riven.negative ? `${riven.negative.stat}=${riven.negative.value}` : 'none'}`
    : 'noriven';
  const simSig = JSON.stringify({
    e: sim.enemyId,
    l: sim.enemyLevel,
    sp: sim.steelPath,
    c: sim.includeConditionals,
    ar: sim.arcaneMode,
    cm: sim.comboMultiplier,
    vs: sim.viralStacks,
    as: sim.armorStripPercent,
    hr: sim.headshotRate,
    wr: sim.weakpointRate,
    hl: sim.hitLocation,
    hs: sim.heatStripEnabled,
    hm: sim.heatStripMode,
    ht: sim.heatProcTimeSeconds,
    cd: sim.combatDurationSeconds,
    st: sim.expectedActiveStatuses,
    at: sim.attenuationEnabled,
    ad: sim.attenuationMaxDpiOverride,
    ap: sim.attenuationMaxDpsOverride,
    rf: sim.radialFalloffEnabled,
    rd: sim.radialDistanceMeters,
    pt: sim.punchThroughEnabled,
    pn: sim.punchThroughTargets,
    sc: sim.statusCloudEnabled,
    ct: sim.cloudTargetsCount,
    cs: sim.cloudTargetSpacingMeters,
    bs: sim.blastStacks,
    inc: sim.activeIncarnonEvolutions,
  });
  return `${weapon.id}|${weapon.variant}|${weapon.disposition}|${weapon.totalBaseDamage}|${rivenSig}|${enemy.id}|${simSig}|${objective}|${fastMode ? 1 : 0}`;
}

/**
 * Computes effective mod capacity drain and optimal Forma count.
 * Standard Warframe rule: matching polarity halves drain (rounded up).
 */
export function assignPolaritiesAndForma(
  slots: EquippedSlot[],
  existingPolarities: Polarity[] = []
): {
  updatedSlots: EquippedSlot[];
  totalCapacityUsed: number;
  formaRequired: number;
  umbraFormaRequired: number;
  polarityPlan: Polarity[];
} {
  const pool = [...existingPolarities];
  const updated: EquippedSlot[] = slots.map((s) => ({ ...s, assignedPolarity: undefined }));

  // First pass: match existing polarities greedily by highest drain
  const sortedIndices = updated
    .map((s, idx) => ({ idx, baseDrain: s.isRiven && s.riven ? s.riven.drain : s.mod ? getModDrainAtRank(s.mod, s.rank ?? s.mod.maxRank) : 0 }))
    .sort((a, b) => b.baseDrain - a.baseDrain);

  for (const item of sortedIndices) {
    const slot = updated[item.idx];
    const pol = slot.isRiven && slot.riven ? slot.riven.polarity : slot.mod?.polarity;
    if (!pol) continue;
    const matchPos = pool.indexOf(pol);
    if (matchPos !== -1) {
      slot.assignedPolarity = pol;
      slot.effectiveDrain = Math.ceil(item.baseDrain / 2);
      pool.splice(matchPos, 1);
    } else {
      slot.effectiveDrain = item.baseDrain;
    }
  }

  let total = updated.reduce((acc, s) => acc + s.effectiveDrain, 0);
  let formaAdded = 0;
  let umbraFormaAdded = 0;

  // Add Forma to highest unmatched drain slots until capacity <= BASE_CAPACITY
  for (const item of sortedIndices) {
    if (total <= BASE_CAPACITY) break;
    const slot = updated[item.idx];
    if (slot.assignedPolarity) continue;
    const pol = slot.isRiven && slot.riven ? slot.riven.polarity : slot.mod?.polarity;
    if (!pol) continue;
    const halved = Math.ceil(item.baseDrain / 2);
    total -= slot.effectiveDrain - halved;
    slot.assignedPolarity = pol;
    slot.effectiveDrain = halved;
    if (pol === 'Umbra') {
      umbraFormaAdded++;
    } else {
      formaAdded++;
    }
  }

  const polarityPlan = updated
    .map((s) => s.assignedPolarity ?? (s.isRiven && s.riven ? s.riven.polarity : s.mod?.polarity ?? 'Madurai'));

  return {
    updatedSlots: updated,
    totalCapacityUsed: total,
    formaRequired: formaAdded + umbraFormaAdded,
    umbraFormaRequired: umbraFormaAdded,
    polarityPlan,
  };
}

function canAddMod(current: Mod[], candidate: Mod): boolean {
  if (current.some((m) => m.id === candidate.id)) return false;
  if (candidate.exclusiveGroup && current.some((m) => m.exclusiveGroup === candidate.exclusiveGroup)) {
    return false;
  }
  return true;
}

/**
 * Generates high-synergy candidate mod loadouts around the mandatory Riven (always locked in slot 0!)
 * using a greedy-plus-local-swap beam search across compatible mods so optimization finishes fast (<25ms)
 * without freezing the UI, returning the TOP 5 DISTINCT mathematically ranked builds.
 */
export function optimizeBuilds(
  weapon: Weapon,
  riven: Riven | null,
  enemy: Enemy,
  sim: SimulationConfig,
  objective: OptimizationObjective,
  fastMode = false
): OptimizedBuild[] {
  const cacheKey = buildOptimizerCacheKey(weapon, riven, enemy, sim, objective, fastMode);
  const cached = OPTIMIZER_CACHE.get(cacheKey);
  if (cached) {
    return cached.map((b) => ({ ...b, slots: b.slots.map((s) => ({ ...s })) }));
  }

  const compatible = getCompatibleMods(weapon.modClass, false);
  const targetSlots = riven ? MAX_SLOTS - 1 : MAX_SLOTS;

  // Build slot helper with Riven ALWAYS locked in slot 0 if provided
  const toEquippedSlots = (mods: Mod[]): EquippedSlot[] => {
    const out: EquippedSlot[] = [];
    if (riven) {
      out.push({
        slotIndex: 0,
        isRiven: true,
        riven,
        effectiveDrain: riven.drain,
      });
    }
    const offset = riven ? 1 : 0;
    mods.slice(0, targetSlots).forEach((m, i) => {
      out.push({
        slotIndex: i + offset,
        mod: m,
        rank: m.maxRank,
        effectiveDrain: getModDrainAtRank(m, m.maxRank),
      });
    });
    return out;
  };

  const evaluateMods = (mods: Mod[]) => {
    const slots = toEquippedSlots(mods);
    return calculateWeaponDamage(weapon, slots, enemy, sim, objective);
  };

  // Seed diverse strategic archetypes (so top 5 represent genuinely distinct optimal builds!)
  const find = (id: string) => compatible.find((m) => m.id === id);
  const seeds: Array<{ label: string; ids: string[] }> = [];

  if (weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee') {
    seeds.push(
      {
        label: 'Hybrid Combo (CO + Viral + Crit)',
        ids: ['condition-overload', 'blood-rush', 'weeping-wounds', 'organ-shatter', 'primed-reach', 'berserker-fury', 'vicious-frost', 'virulent-scourge'],
      },
      {
        label: 'Heavy Detonation (Crit + Initial Combo)',
        ids: ['primed-pressure-point', 'sacrificial-steel', 'amalgam-organ-shatter', 'corrupt-charge', 'primed-smite-grineer', 'volatile-quick-return', 'primed-fever-strike', 'vicious-frost'],
      },
      {
        label: 'Faction Double-Dip Bleed',
        ids: ['condition-overload', 'blood-rush', 'weeping-wounds', 'organ-shatter', 'primed-smite-grineer', 'berserker-fury', 'primed-reach', 'galvanized-steel'],
      },
      {
        label: 'Pure Raw / Influence Electric',
        ids: ['condition-overload', 'blood-rush', 'weeping-wounds', 'galvanized-steel', 'voltaic-strike', 'primed-reach', 'berserker-fury', 'organ-shatter'],
      },
      {
        label: 'High-Status Primer DPS',
        ids: ['condition-overload', 'weeping-wounds', 'virulent-scourge', 'vicious-frost', 'voltaic-strike', 'berserker-fury', 'primed-reach', 'blood-rush'],
      }
    );
  } else if (weapon.modClass === 'Shotgun') {
    seeds.push(
      {
        label: 'Galvanized Viral + Heat',
        ids: ['galvanized-hell', 'galvanized-savvy', 'critical-deceleration', 'primed-ravage', 'toxic-barrage', 'frigid-blast', 'scattering-inferno', 'shotgun-barrage'],
      },
      {
        label: 'Corrosive + Crit Burst',
        ids: ['galvanized-hell', 'critical-deceleration', 'primed-ravage', 'primed-charged-shell', 'toxic-barrage', 'shotgun-barrage', 'primed-point-blank', 'vigilante-shell'],
      },
      {
        label: 'Hunter Munitions Slash',
        ids: ['galvanized-hell', 'galvanized-savvy', 'critical-deceleration', 'primed-ravage', 'hunter-munitions', 'toxic-barrage', 'primed-chilling-grasp', 'shotgun-barrage'],
      },
      {
        label: 'Faction Cleanse DPS',
        ids: ['galvanized-hell', 'galvanized-savvy', 'critical-deceleration', 'primed-ravage', 'primed-cleanse-grineer', 'shotgun-barrage', 'toxic-barrage', 'frigid-blast'],
      },
      {
        label: 'Pure Raw Elemental Burst',
        ids: ['galvanized-hell', 'primed-point-blank', 'primed-charged-shell', 'primed-chilling-grasp', 'vigilante-shell', 'shotgun-barrage', 'critical-deceleration', 'primed-ravage'],
      },
      {
        label: 'Tau Caustic Weakpoint',
        ids: ['galvanized-hell', 'galvanized-savvy', 'critical-deceleration', 'primed-ravage', 'caustic-ruinate', 'overkill', 'frigid-blast', 'shotgun-barrage'],
      }
    );
  } else if (weapon.modClass === 'Pistol') {
    seeds.push(
      {
        label: 'Galvanized Viral + Heat',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'creeping-bullseye', 'primed-target-cracker', 'primed-heated-charge', 'pestilence', 'frostbite'],
      },
      {
        label: 'Non-Crit Attrition Burst',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'anemic-agility', 'hornet-strike', 'primed-heated-charge', 'pestilence', 'frostbite'],
      },
      {
        label: 'Corrosive + Fire Rate Melt',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'primed-pistol-gambit', 'primed-target-cracker', 'primed-convulsion', 'pestilence', 'anemic-agility'],
      },
      {
        label: 'Faction Expel Double-Dip',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'creeping-bullseye', 'primed-target-cracker', 'primed-expel-grineer', 'primed-heated-charge', 'pestilence'],
      },
      {
        label: 'Pure Heat Inherit Beam',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'creeping-bullseye', 'primed-target-cracker', 'primed-heated-charge', 'scorch', 'anemic-agility'],
      },
      {
        label: 'Tau Umbral Caustic Weakpoint',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'kinbound-gunslinger', 'caustic-fortuity', 'crack-shot', 'primed-target-cracker', 'creeping-bullseye', 'pestilence'],
      }
    );
  } else if (weapon.modClass === 'Archgun') {
    seeds.push(
      {
        label: 'Critical Heavy DPS',
        ids: ['primed-rubedo-lined-barrel', 'dual-rounds', 'parallax-scope', 'critical-focus', 'hollowed-bullets', 'automatic-trigger', 'venomous-clip', 'polar-magazine'],
      },
      {
        label: 'Radiation Boss Buster',
        ids: ['primed-rubedo-lined-barrel', 'dual-rounds', 'parallax-scope', 'hollowed-bullets', 'automatic-trigger', 'electrified-barrel', 'combustion-rounds', 'critical-focus'],
      },
      {
        label: 'Corrosive Punch Through',
        ids: ['primed-rubedo-lined-barrel', 'dual-rounds', 'sabot-rounds', 'automatic-trigger', 'venomous-clip', 'electrified-barrel', 'parallax-scope', 'hollowed-bullets'],
      }
    );
  } else {
    // Rifle / Bow / Sniper
    seeds.push(
      {
        label: 'Galvanized Viral + HM',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'critical-delay', 'vital-sense', 'hunter-munitions', 'primed-cryo-rounds', 'malignant-force', 'vile-acceleration'],
      },
      {
        label: 'Corrosive + Heat Armor Shred',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'critical-delay', 'vital-sense', 'stormbringer', 'malignant-force', 'hellfire', 'vile-acceleration'],
      },
      {
        label: 'Faction Bane Double-Dip',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'critical-delay', 'vital-sense', 'hunter-munitions', 'primed-bane-grineer', 'primed-cryo-rounds', 'vile-acceleration'],
      },
      {
        label: 'Raw Critical Headshot',
        ids: ['galvanized-chamber', 'serration', 'critical-delay', 'vital-sense', 'galvanized-scope', 'primed-shred', 'primed-cryo-rounds', 'infected-clip'],
      },
      {
        label: 'Status + DoT Overload',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'malignant-force', 'rime-rounds', 'thermite-rounds', 'rifle-elementalist', 'vile-acceleration', 'hammer-shot'],
      },
      {
        label: 'Tau Caustic Weakpoint',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'critical-delay', 'vital-sense', 'caustic-induction', 'focus-fire', 'malignant-force', 'primed-cryo-rounds'],
      }
    );
  }

  // Scenario-specific seeds added only when the selected objective needs them (keeps default path fast)
  if (objective === 'gas_area') {
    if (weapon.modClass === 'Pistol') {
      seeds.push({
        label: 'Gas Cloud Area',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'primed-heated-charge', 'pestilence', 'creeping-bullseye', 'primed-target-cracker', 'anemic-agility'],
      });
    } else if (weapon.modClass === 'Shotgun') {
      seeds.push({
        label: 'Gas Cloud Area',
        ids: ['galvanized-hell', 'galvanized-savvy', 'scattering-inferno', 'toxic-barrage', 'critical-deceleration', 'primed-ravage', 'shotgun-barrage', 'primed-point-blank'],
      });
    } else if (weapon.modClass !== 'Melee' && weapon.modClass !== 'HeavyMelee') {
      seeds.push({
        label: 'Gas Cloud Area',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'thermite-rounds', 'malignant-force', 'rifle-elementalist', 'critical-delay', 'vital-sense', 'vile-acceleration'],
      });
    }
  } else if (objective === 'blast_area') {
    if (weapon.modClass === 'Pistol') {
      seeds.push({
        label: 'Blast AoE Detonation',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'lethal-torrent', 'primed-heated-charge', 'frostbite', 'creeping-bullseye', 'primed-target-cracker', 'anemic-agility'],
      });
    } else if (weapon.modClass === 'Shotgun') {
      seeds.push({
        label: 'Blast AoE Detonation',
        ids: ['galvanized-hell', 'galvanized-savvy', 'scattering-inferno', 'frigid-blast', 'critical-deceleration', 'primed-ravage', 'shotgun-barrage', 'primed-point-blank'],
      });
    } else if (weapon.modClass !== 'Melee' && weapon.modClass !== 'HeavyMelee') {
      seeds.push({
        label: 'Blast AoE Detonation',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'thermite-rounds', 'rime-rounds', 'rifle-elementalist', 'critical-delay', 'vital-sense', 'vile-acceleration'],
      });
    }
  } else if (objective === 'heat_armor_strip' && weapon.modClass !== 'Melee' && weapon.modClass !== 'HeavyMelee') {
    if (weapon.modClass === 'Pistol') {
      seeds.push({
        label: 'Heat Armor-Strip Melt',
        ids: ['galvanized-diffusion', 'galvanized-shot', 'primed-heated-charge', 'scorch', 'lethal-torrent', 'anemic-agility', 'creeping-bullseye', 'primed-target-cracker'],
      });
    } else if (weapon.modClass === 'Shotgun') {
      seeds.push({
        label: 'Heat Armor-Strip Melt',
        ids: ['galvanized-hell', 'galvanized-savvy', 'scattering-inferno', 'incendiary-coat', 'critical-deceleration', 'primed-ravage', 'shotgun-barrage', 'primed-point-blank'],
      });
    } else {
      seeds.push({
        label: 'Heat Armor-Strip Melt',
        ids: ['galvanized-chamber', 'galvanized-aptitude', 'hellfire', 'thermite-rounds', 'rifle-elementalist', 'critical-delay', 'vital-sense', 'vile-acceleration'],
      });
    }
  } else if (objective === 'headshot_damage' || objective === 'weakpoint_damage') {
    if (weapon.modClass === 'Pistol') {
      seeds.push({
        label: 'Weak-Point Precision',
        ids: ['galvanized-diffusion', 'crack-shot', 'final-mercy', 'creeping-bullseye', 'primed-target-cracker', 'lethal-torrent', 'primed-heated-charge', 'pestilence'],
      });
    } else if (weapon.modClass !== 'Melee' && weapon.modClass !== 'HeavyMelee' && weapon.modClass !== 'Shotgun') {
      seeds.push({
        label: 'Headshot Precision',
        ids: ['galvanized-chamber', 'galvanized-scope', 'critical-delay', 'vital-sense', 'focus-fire', 'serration', 'primed-cryo-rounds', 'malignant-force'],
      });
    }
  } else if (objective === 'radial_multi_target' && weapon.modClass !== 'Melee' && weapon.modClass !== 'HeavyMelee') {
    if (weapon.modClass === 'Archgun') {
      seeds.push({
        label: 'Line Punch-Through',
        ids: ['primed-rubedo-lined-barrel', 'dual-rounds', 'sabot-rounds', 'parallax-scope', 'hollowed-bullets', 'automatic-trigger', 'venomous-clip', 'polar-magazine'],
      });
    } else if (weapon.modClass !== 'Pistol' && weapon.modClass !== 'Shotgun') {
      seeds.push({
        label: 'Radial / Punch-Through',
        ids: ['galvanized-chamber', 'serration', 'primed-shred', 'critical-delay', 'vital-sense', 'hunter-munitions', 'primed-cryo-rounds', 'malignant-force'],
      });
    }
  }

  // Filter compatible mods for each seed, pad greedily if needed, then run 1-swap hill climb
  const candidates: Array<{ label: string; mods: Mod[]; score: number; signature: string }> = [];
  const seenSignatures = new Set<string>();

  const pushCandidate = (label: string, mods: Mod[]) => {
    const trimmed = mods.slice(0, targetSlots);
    const sig = trimmed
      .map((m) => m.id)
      .sort()
      .join('|');
    if (seenSignatures.has(sig)) return;
    seenSignatures.add(sig);
    const bd = evaluateMods(trimmed);
    candidates.push({ label, mods: trimmed, score: bd.objectiveScore, signature: sig });
  };

  for (const seed of seeds) {
    const start: Mod[] = [];
    for (const id of seed.ids) {
      if (start.length >= targetSlots) break;
      const m = find(id);
      if (m && canAddMod(start, m)) start.push(m);
    }
    // Fill remaining slots greedily by best objective score
    while (start.length < targetSlots) {
      let bestMod: Mod | null = null;
      let bestScore = -1;
      for (const m of compatible) {
        if (!canAddMod(start, m)) continue;
        const sc = evaluateMods([...start, m]).objectiveScore;
        if (sc > bestScore) {
          bestScore = sc;
          bestMod = m;
        }
      }
      if (!bestMod) break;
      start.push(bestMod);
    }

    pushCandidate(seed.label, start);

    if (fastMode) continue;

    // Local 1-swap refinement to find the true optimal variant around this archetype
    let current = [...start];
    let currentScore = evaluateMods(current).objectiveScore;
    let improved = true;
    let passes = 0;
    while (improved && passes < 2) {
      improved = false;
      passes++;
      for (let i = 0; i < current.length; i++) {
        const without = current.filter((_, idx) => idx !== i);
        let bestSwap: Mod | null = null;
        let bestSwapScore = currentScore;
        for (const cand of compatible) {
          if (!canAddMod(without, cand)) continue;
          const next = [...without];
          next.splice(i, 0, cand);
          const sc = evaluateMods(next).objectiveScore;
          if (sc > bestSwapScore * 1.002) {
            bestSwapScore = sc;
            bestSwap = cand;
          }
        }
        if (bestSwap) {
          current = [...without];
          current.splice(i, 0, bestSwap);
          currentScore = bestSwapScore;
          improved = true;
        }
      }
    }
    pushCandidate(`${seed.label} (Optimized)`, current);
  }

  // Sort strictly by mathematical objective score
  candidates.sort((a, b) => b.score - a.score);

  const top5 = candidates.slice(0, 5);
  const results = top5.map((cand, idx) => {
    const rawSlots = toEquippedSlots(cand.mods);
    const { updatedSlots, totalCapacityUsed, formaRequired, umbraFormaRequired, polarityPlan } = assignPolaritiesAndForma(
      rawSlots,
      weapon.polaritySlots ?? []
    );
    const breakdown = calculateWeaponDamage(weapon, updatedSlots, enemy, sim, objective);
    const synergies = detectSynergies(weapon, updatedSlots, riven);
    const explanation = buildExplanation(
      weapon,
      riven,
      updatedSlots,
      objective,
      idx + 1,
      breakdown.elementalDistribution.map((e) => e.element),
      breakdown.gunCoMode,
      breakdown.directDamageShare,
      fastMode
    );

    const label = deriveBuildLabel(weapon, updatedSlots, breakdown.elementalDistribution.map((e) => e.element), riven);

    return {
      id: `opt-${weapon.id}-${objective}-${idx}-${cand.signature.slice(0, 12)}`,
      rank: idx + 1,
      name: idx === 0 ? `Top Build — ${label}` : label,
      objective,
      weaponId: weapon.id,
      slots: updatedSlots,
      totalCapacityUsed,
      capacityLimit: BASE_CAPACITY,
      formaRequired,
      umbraFormaRequired,
      polarityPlan,
      breakdown,
      synergies,
      explanation,
      createdAt: Date.now(),
    };
  });

  if (OPTIMIZER_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = OPTIMIZER_CACHE.keys().next().value;
    if (firstKey) OPTIMIZER_CACHE.delete(firstKey);
  }
  OPTIMIZER_CACHE.set(cacheKey, results);
  return results.map((b) => ({ ...b, slots: b.slots.map((s) => ({ ...s })) }));
}

function deriveBuildLabel(
  weapon: Weapon,
  slots: EquippedSlot[],
  topElements: string[],
  riven: Riven | null
): string {
  const modIds = new Set(slots.map((s) => s.mod?.id).filter(Boolean) as string[]);
  const combinedEls = topElements.filter((el) =>
    ['Viral', 'Corrosive', 'Heat', 'Toxin', 'Cold', 'Electricity', 'Gas', 'Radiation', 'Magnetic', 'Blast'].includes(el)
  );
  const elLabel = combinedEls.slice(0, 2).join(' + ') || 'Physical';

  const hasFaction = slots.some((s) => s.mod?.category === 'Faction');
  const hasHM = modIds.has('hunter-munitions');
  const hasHeavy = modIds.has('corrupt-charge') || modIds.has('amalgam-organ-shatter');
  const hasCombo = modIds.has('blood-rush') && modIds.has('weeping-wounds');
  const isAttritionWeapon = weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx';
  const hasNegCC = riven?.negative?.stat === 'critChance';
  const hasGunCO = modIds.has('galvanized-aptitude') || modIds.has('galvanized-savvy') || modIds.has('galvanized-shot') || modIds.has('condition-overload');
  const hasCrit = modIds.has('vital-sense') || modIds.has('primed-target-cracker') || modIds.has('primed-ravage') || modIds.has('organ-shatter') || modIds.has('hollowed-bullets');

  if (isAttritionWeapon && hasNegCC) return `${elLabel} · Attrition Non-Crit`;
  if (hasHeavy && (weapon.modClass === 'Melee' || weapon.modClass === 'HeavyMelee')) {
    return hasFaction ? `${elLabel} · Heavy Faction` : `${elLabel} · Heavy Detonation`;
  }
  if (hasCombo) {
    return hasFaction ? `${elLabel} · Combo Faction` : `${elLabel} · Combo Crit`;
  }
  if (hasHM) {
    return hasFaction ? `${elLabel} · HM Slash Faction` : `${elLabel} · HM Slash`;
  }
  if (hasFaction && hasCrit) return `${elLabel} · Faction Crit`;
  if (hasFaction) return `${elLabel} · Faction DPS`;
  if (hasGunCO && hasCrit) return `${elLabel} · GunCO Crit`;
  if (hasCrit) return `${elLabel} · Raw Crit`;
  return `${elLabel} · Status DoT`;
}

function detectSynergies(weapon: Weapon, slots: EquippedSlot[], riven: Riven | null): string[] {
  const names = new Set(slots.map((s) => s.mod?.id).filter(Boolean) as string[]);
  const out: string[] = [];

  if (riven) {
    out.push(`Mandatory Riven locked in Slot 1 (${riven.positives.map((p) => RIVEN_STAT_META[p.stat].shortLabel).join(' / ')}${riven.negative ? ` -${RIVEN_STAT_META[riven.negative.stat].shortLabel}` : ''})`);
  }
  if (names.has('hunter-munitions') && (names.has('primed-cryo-rounds') || names.has('malignant-force'))) {
    out.push('Viral + Hunter Munitions armor-ignoring Slash synergy');
  }
  if (weapon.mechanics.includes('galvanizedAptitudeMultiplicative') && (names.has('galvanized-aptitude') || names.has('galvanized-savvy') || names.has('galvanized-shot'))) {
    out.push('Multiplicative GunCO scaling verified for this weapon projectile');
  }
  if (names.has('blood-rush') && names.has('weeping-wounds')) {
    out.push('Combo-scaling crit & status loop (Blood Rush + Weeping Wounds)');
  }
  if (names.has('corrupt-charge') && weapon.mechanics.includes('heavyAttackFocused')) {
    out.push('Instant 2x Heavy Attack combo multiplier on throw/detonation');
  }
  if (names.has('primed-bane-grineer') || names.has('primed-expel-grineer') || names.has('primed-cleanse-grineer') || names.has('primed-smite-grineer')) {
    out.push('Faction multiplier double-dips on DoT status procs');
  }
  if (weapon.id === 'laetum' || weapon.id === 'phenmor' || weapon.id === 'felarx') {
    if (riven?.negative?.stat === 'critChance') {
      out.push('Negative Crit Chance supercharges Devouring Attrition 21× non-crit proc rate');
    }
  }
  return out;
}

function buildExplanation(
  weapon: Weapon,
  riven: Riven | null,
  slots: EquippedSlot[],
  objective: OptimizationObjective,
  rank: number,
  topElements: string[],
  gunCoMode?: string,
  directDamageShare?: number,
  fastMode?: boolean
): string {
  const elSummary = topElements.slice(0, 2).join(' + ') || 'Physical';
  const modList = slots.filter((s) => !s.isRiven && s.mod).map((s) => s.mod!);
  const modIds = new Set(modList.map((m) => m.id));
  const coreNames = modList
    .slice(0, 3)
    .map((m) => m.name)
    .join(', ');

  const reasons: string[] = [];
  if (topElements.includes('Viral') && topElements.includes('Heat')) {
    reasons.push('Viral amplifies health damage while Heat strips armor and stacks DoT');
  } else if (topElements.includes('Corrosive')) {
    reasons.push('Corrosive cuts through armor consistently on direct hits');
  } else if (topElements.includes('Viral') && modIds.has('hunter-munitions')) {
    reasons.push('Viral boosts armor-bypassing Slash bleeds from Hunter Munitions');
  } else if (topElements.includes('Gas') || topElements.includes('Blast')) {
    reasons.push(`${elSummary} focuses on grouped multi-target area damage`);
  } else {
    reasons.push(
      `weighted around ${elSummary} damage for ${
        objective === 'balanced_dps' ? 'Balanced Practical DPS' : objective.replace(/_/g, ' ')
      }`
    );
  }

  if (
    modIds.has('galvanized-aptitude') ||
    modIds.has('galvanized-savvy') ||
    modIds.has('galvanized-shot')
  ) {
    if (directDamageShare !== undefined && directDamageShare < 0.99) {
      reasons.push(`Galvanized status scaling boosts the ${Math.round(directDamageShare * 100)}% direct-hit share (${gunCoMode ?? 'direct_only'})`);
    } else if (weapon.mechanics.includes('galvanizedAptitudeMultiplicative')) {
      reasons.push('Galvanized status scaling multiplies directly with base damage on this weapon');
    } else {
      reasons.push('Galvanized status scaling turns active status effects into extra damage');
    }
  }

  const rivenNote = riven
    ? `Locked around your ${riven.positives.map((p) => RIVEN_STAT_META[p.stat].shortLabel).join(' / ')}${riven.negative ? ` (−${RIVEN_STAT_META[riven.negative.stat].shortLabel})` : ''} Riven in Slot 1, letting the other 7 mods avoid redundant stats.`
    : `Uses all 8 standard mod slots with no Riven equipped.`;

  const lead = rank === 1 ? `Best practical build for ${weapon.name}` : `Alternative #${rank} for ${weapon.name}`;
  const tail = fastMode ? ' (Quick screen — click Find My Best Build for full refinement.)' : '';
  return `${lead}: anchored by ${coreNames || 'core multipliers'}, ${reasons.join('; ')}. ${rivenNote}${tail}`;
}
