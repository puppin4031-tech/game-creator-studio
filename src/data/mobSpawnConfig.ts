import type { CreatureDef, CreatureType } from '@/lib/survival/entities';

/**
 * Trophic tiers for the Prehistoric Food-Chain Pyramid.
 *
 * Core Ecosystem (Tiers 1–5) = 93% of all natural spawns, tapering naturally by trophic level:
 *   Tier 1 (Abundant Prey)      : 34% — Rabbit, Dodo (allows small 2–3 packs)
 *   Tier 2 (Common Omnivore)    : 24% — Boar
 *   Tier 3 (Mid Predator)       : 16% — Prehistoric Wolf, Giant Eagle
 *   Tier 4 (Agile Predator)     : 11% — Raptor
 *   Tier 5 (Heavy Anchor Fauna) :  8% — Mammoth (>= 60m separation)
 *
 * Rare / Apex & Bosses (Tier 6–7) = 7% total (strictly density-capped):
 *   Tier 6 (Rare Apex)          :  5% — Sabertooth, Cave Bear, Ancient Crocodile, Triceratops
 *   Tier 7 (Apex / Alpha Boss)  :  2% — T-Rex, Skull Dragon, Alpha Direwolf, Alpha Mammoth
 */
export type MobTrophicTier = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface TierMobEntry {
  type: CreatureType;
  /** Relative share within this tier before biome & day/night modulation. */
  subWeight: number;
}

export interface MobTierConfig {
  tier: MobTrophicTier;
  label: string;
  /** Base probability share (sums to 1.00 across tiers 1..7). */
  probability: number;
  /** Minimum separation (meters) enforced between two spawns of this tier (or tier group). */
  minSpacingM: number;
  /** Optional pack clustering config (only Tier 1 prey clusters in small herds of 2–3). */
  packCluster?: {
    chance: number;
    minExtra: number;
    maxExtra: number;
    minOffsetM: number;
    maxOffsetM: number;
  };
  members: TierMobEntry[];
}

/** Radius (m) around the player/query center within which Tier 6+ apex & boss spawns are capped. */
export const APEX_CAP_RADIUS_M = 500;
/** Hard cap: at most 2 Tier 6+ / Boss mobs simultaneously within APEX_CAP_RADIUS_M. */
export const MAX_APEX_MOBS_IN_RADIUS = 2;
/** Minimum territory separation (m) between any two Tier 6+ / Boss spawns. */
export const APEX_MIN_SEPARATION_M = 180;
/** Minimum spacing (m) between any two Tier 5 heavy anchor fauna spawns (e.g. Mammoth). */
export const TIER5_MIN_SEPARATION_M = 60;
/** Minimum spacing (m) between Tier 1 packmates so sprites never stack on top of each other. */
export const PACKMATE_MIN_SEPARATION_M = 11;

export const MOB_SPAWN_TIERS: readonly MobTierConfig[] = [
  {
    tier: 1,
    label: 'Abundant Prey',
    probability: 0.34,
    minSpacingM: 20,
    packCluster: {
      chance: 0.32,
      minExtra: 1,
      maxExtra: 2,
      minOffsetM: 12,
      maxOffsetM: 18,
    },
    members: [
      { type: 'rabbit', subWeight: 0.58 },
      { type: 'dodo', subWeight: 0.42 },
    ],
  },
  {
    tier: 2,
    label: 'Common Omnivore',
    probability: 0.24,
    minSpacingM: 22,
    members: [
      { type: 'boar', subWeight: 1.0 },
    ],
  },
  {
    tier: 3,
    label: 'Mid Predator',
    probability: 0.16,
    minSpacingM: 24,
    members: [
      { type: 'wolf', subWeight: 0.72 },
      { type: 'eagle', subWeight: 0.28 },
    ],
  },
  {
    tier: 4,
    label: 'Agile Predator',
    probability: 0.11,
    minSpacingM: 28,
    members: [
      { type: 'raptor', subWeight: 1.0 },
    ],
  },
  {
    tier: 5,
    label: 'Heavy Anchor Fauna',
    probability: 0.08,
    minSpacingM: TIER5_MIN_SEPARATION_M,
    members: [
      { type: 'mammoth', subWeight: 1.0 },
    ],
  },
  {
    tier: 6,
    label: 'Rare Apex',
    probability: 0.05,
    minSpacingM: APEX_MIN_SEPARATION_M,
    members: [
      { type: 'sabertooth', subWeight: 0.30 },
      { type: 'bear', subWeight: 0.25 },
      { type: 'crocodile', subWeight: 0.25 },
      { type: 'triceratops', subWeight: 0.20 },
    ],
  },
  {
    tier: 7,
    label: 'Apex & Alpha Boss',
    probability: 0.02,
    minSpacingM: APEX_MIN_SEPARATION_M,
    members: [
      { type: 'boss_direwolf', subWeight: 0.34 },
      { type: 'boss_mammoth', subWeight: 0.28 },
      { type: 'trex', subWeight: 0.24 },
      { type: 'skull_dragon', subWeight: 0.14 },
    ],
  },
] as const;

const TIER_BY_MOB: Partial<Record<CreatureType, MobTrophicTier>> = {};
for (const cfg of MOB_SPAWN_TIERS) {
  for (const m of cfg.members) {
    TIER_BY_MOB[m.type] = cfg.tier;
  }
}

/**
 * Returns the trophic tier (1–7) for any built-in or admin-created custom creature.
 */
export function getMobTrophicTier(type: CreatureType, def?: CreatureDef): MobTrophicTier {
  const mapped = TIER_BY_MOB[type];
  if (mapped) return mapped;
  if (def?.boss) return 7;
  const hp = def?.hp ?? 24;
  if (hp <= 16) return 1;
  if (hp <= 26) return 2;
  if (hp <= 34) return 3;
  if (hp <= 46) return 4;
  if (hp <= 95) return 5;
  return 6;
}

/** True for Tier 6+ rare apex predators and all Boss / Alpha creatures. */
export function isApexOrBossTier(type: CreatureType, def?: CreatureDef): boolean {
  return getMobTrophicTier(type, def) >= 6;
}

/**
 * True for mobs forbidden from spawning inside a 50m Base/Outpost Safe Zone:
 * any hostile/aggressive mob, night-aggressive predator, Tier 5 heavy fauna, or Tier 6+ / Boss.
 */
export function isSafeZoneExcludedMob(type: CreatureType, def?: CreatureDef): boolean {
  if (def?.temper === 'aggressive' || def?.nightAggressive || def?.boss) return true;
  return getMobTrophicTier(type, def) >= 5;
}

/**
 * Computes tier weights adjusted for player level (gentle Lv.1 beginner shield
 * that shifts apex/boss weight into abundant prey & common fauna).
 */
export function getEffectiveTierWeights(playerLevel: number, allowApex: boolean): [MobTrophicTier, number][] {
  const isBeginner = playerLevel <= 1;
  return MOB_SPAWN_TIERS.map((cfg) => {
    let w = cfg.probability;
    if (!allowApex && cfg.tier >= 6) {
      w = 0;
    } else if (isBeginner) {
      if (cfg.tier === 1) w *= 1.35;
      else if (cfg.tier === 2) w *= 1.15;
      else if (cfg.tier === 3) w *= 1.0;
      else if (cfg.tier === 4) w *= 0.45;
      else if (cfg.tier === 5) w *= 0.25;
      else if (cfg.tier >= 6) w *= 0.1;
    }
    return [cfg.tier, w] as [MobTrophicTier, number];
  });
}

export function getTierConfig(tier: MobTrophicTier): MobTierConfig {
  return MOB_SPAWN_TIERS[tier - 1] ?? MOB_SPAWN_TIERS[0];
}
