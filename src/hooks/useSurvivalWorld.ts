import { HISTORICAL_ERAS } from '@/data/eraTechTree';
import { migrateEraProgress, eraBenefits, developEraArtifact, buildEraBuilding, settleEraYields, scaledEraLoot, canStoreEraStack, type EraProgress } from '@/lib/survival/eraProgression';
import { acceptJourneyQuest, claimJourneyQuest, journeyEvidence, type JourneyEvidence, type ShamanQuestRecord } from '@/lib/survival/shamanHiddenQuests';
import { levelStat, awakeningCritical, addPermanentStats, type PermanentStats } from '@/lib/survival/levelGrowth';
import { preferSnapshot } from '@/lib/survival/saveSelection';
import { isWeaponSkill, prepareWeaponSkill } from '@/lib/survival/rangedSkills';
// @refresh reset
import { armorySuccessChance, armoryUpgradeCost, gearMult, upgradeCost, weaponAtkWithPlus, weaponAuraForPlus } from '@/lib/survival/upgrade';
import { isWalkingPace } from '@/lib/survival/walkPace';
import { advanceExpedition, steerExpedition, pickManualTarget, MANUAL_PICK_M, expeditionLoot, isPocketMovement, startObservedExpedition, EXPEDITION_RADIUS_M, FOCUS_LABEL, CREW_HEAL_FOODS, crewHealGain, DAILY_EXPEDITION_AUTO_LIMIT_SEC, DAILY_EXPEDITION_AUTO_RUNS_LIMIT, TRIBE_XP_RATIO, getTodayKey, type ExpeditionFocus, type ObservedExpedition, type ExpeditionLog } from '@/lib/survival/expedition';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { detectInitialLanguage, translateWorld } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Json } from '@/integrations/supabase/types';
import { ITEMS, isGearItem, requiredRangedAmmo, findAvailableAmmo, computeRangedReach, type ItemId } from '@/lib/survival/items';
import { CREATURES, NODES, creatureDef, nodeDef, type LootRoll } from '@/lib/survival/entities';
import { activePetAbilities, bleedDamage, walkLimitKmh, regenHp, REGEN_INTERVAL_MS } from '@/lib/survival/petAbilities';
import { MAX_WALK_KMH } from '@/lib/survival/walkPace';
import { SUB_ENERGY_HIDDEN_QUESTS, unlockedHiddenQuestIds } from '@/data/subEnergyHiddenQuests';
import { ALTAR_MACHINERY_REQUIRED, CRANK_CHARGE, CRANK_COOLDOWN_MS, MAX_ELECTRIC_CHARGE, DETECTOR_RADIUS_M, MUSKET_DAMAGE, SEARCHLIGHT_COST_PER_MIN, SHIELD_COST, SHOCK_COST, SHOCK_STUN_MS, clampCharge, fragmentCount, fragmentDropChance, isHeavyHit, pouchCapacity, shieldAbsorb, shockBonus, shouldUnlockAltar, spendCharge, walkCharge, type ElectricState } from '@/lib/survival/mysteriousAltar';
import { MYSTERIOUS_ALTAR_COST, MYSTERIOUS_RECIPES, type ElectricGadgetId } from '@/data/mysteriousTechItems';
import { CREATURE_ATTACK_INTERVAL_MS, resolveCreatureHit, rollLoot } from '@/lib/survival/combat';
import { RECIPES, type Recipe } from '@/lib/survival/recipes';
import { BASE_LEVELS, CAMP_COST } from '@/lib/survival/bases';
import { getSafeZoneCircles, isInsideSafeZone } from '@/utils/safeZone';
import { useLanguage } from '@/i18n/LanguageContext';
import type { CustomGearSnapshot, MarketListing } from '@/lib/survival/tradingPost';
import { SURVIVAL_CONFIG as C } from '@/lib/survival/config';
import { visionBonus, reachRadius, eggReachRadius, pocketBonusKg } from '@/lib/survival/utilitySkills';
import {
  ALL_CLASS_SKILL_NODES,
  checkSkillUnlockRequirements,
  getPlayerSpeedLimitKmh,
  getPlayerReachBonusM,
} from '@/data/classSkillTrees';
import { BASE_UPGRADE_MS, EXPEDITION_FOOD_COUNT, EXPEDITION_MS, expeditionRewards, mapFragments, payExpeditionFood, scoutReport, type Expedition, type ScoutTarget, type TimedJob } from '@/lib/survival/homeActivities';
import { EGG_PICK_RADIUS_M, EGG_RESPAWN_MS, eggNeedM, eggWalkedM, advanceEggs, babyFor, eggReady, newEgg, petById, type BabyDinoId, type CarriedEgg, type EggSpawn } from '@/lib/survival/dinoEggs';
import { ACTIVE_SKILLS, claimResearch, startResearch, atMainBase, atWorkshop, buildStructure, relocateOutpost, collectCompanionWork, prepareSkill, recruitCompanion, tameWolf, type ActiveSkill, type Companion } from '@/lib/survival/abilities';
import { advanceSurvivalVitals } from '@/lib/survival/metabolism';
import { distanceM } from '@/lib/survival/geo';
import { generateWorld, isNodeAvailable } from '@/lib/survival/world';
import { getCustomMobVersion } from '@/lib/survival/customMobs';
import { hireMercenary, mercActive, tribeHireCost, tribeTrainCost, tribeRatio, tribeInjured, settleUpkeep, upkeepDemand, hasEdibleFoodInStorage, escortReady, escortAmbushDamage, ESCORT_GATHER_MULT, TRIBE_INJURY_MS, TRIBE_TREAT_COST, UPKEEP_MS, type MercenaryContract, type TribeState } from '@/lib/survival/mercenaries';
import { applyTribeWallDefense, DEFAULT_TRIBE_CLASS, getTribeClass, tribeCarryBonusKg, type TribeClassId } from '@/data/tribeClasses';
import { blueprintResearchCost, canPlaceVillageBuilding, computeBuildingHarvestBubble, computeVillageBonuses, ensureVillageState, isFacilityUnlocked, isArtisanUnlocked, isBlueprintResearched, moveVillageBuilding, placeVillageBuilding, placeCustomVillageBuilding, removeVillageBuilding, SHAMAN_SKILL_DEFS, shamanSkillLevel, VILLAGE_BUILDINGS, type ShamanSkillId, type VillageBuildingId, type VillageState } from '@/lib/survival/village';
import type { BuildingMechanicTag, GearMechanicTag, PhysicalAttributes } from '@/lib/survival/intentCrafting';
import {
  SHAMAN_CLASSES,
  SHAMAN_QUEST_STAGES,
  checkShamanQuestStageProgress,
  normalizeShamanClassId,
  type ShamanClassId,
  type ShamanLevel,
} from '@/lib/survival/shamanEvolution';
import { CIV_TECHS, checkCivTechStatus, getCivilizationEraBadge, type CivTechDef } from '@/lib/survival/civilizationTech';
import {
  type AffinityId,
  type SubEnergyId,
  type AffinityState,
  SKILL_FUSION_ENERGY_COST,
  defaultAffinityState,
  normalizeAffinityState,
  getSpendableEnergy,
  consumeSpendableEnergy,
  computeAffinityTotals,
  computeDominantAffinity,
  mapAffinityToShamanClass,
  applyEnergyGain,
  getAffinityPerks,
  SUB_ENERGIES,
} from '@/data/affinitySystem';
import {
  type ModularSkillsSaveState,
  type PlayerModularSkill,
  type BaseActionId,
  BASE_ACTIONS,
  FUSED_SKILLS,
  FUSED_SKILLS_MAP,
  getFusionRecipe,
  expRequiredForMasteryLevel,
  defaultModularSkillsState,
  defaultPlayerSkill,
  getSkillDisplayName,
  getSkillDisplayIcon,
  getSkillCooldownMs,
  getSkillVfxMeta,
  computeSkillCombatStats,
  type UnifiedSkillVfxKind,
} from '@/data/modularSkills';
import { settleFoodSpoilage, SMOKE_CURING_MS, TAVERN_RECIPES, SHAMAN_CUISINE_RECIPES, type SmokehouseBatch, type ActiveFoodBuff, type CookingJob, type ShamanDishDef } from '@/lib/survival/culinary';
import { computeExpeditionLevel, detectExpeditionPins, type RadarPin } from '@/lib/survival/radar';
import { addStacks, countOf, hasAll, removeStacks, splitDeathDrop, splitByCapacity, stackWeight, transferStack, validStackCount } from '@/lib/survival/inventory';
import { addExperience, dayPhase, xpToNext } from '@/lib/survival/progression';
import { claimWorldQuest, freshProgress, type WorldProgress } from '@/lib/survival/worldProgress';
import { currentQuest, LANGUAGE_QUEST, languageQuestProgress, QUESTS, questReady, restoreQuestSkills, type QuestState } from '@/lib/survival/quests';
import { checkInspiration, isRecipeUnlocked, prerequisitesMet, readSkillBook, techById, type TechDef } from '@/lib/survival/tech';
import { giantHeartHpBonus, ironSkinDef, primalStrikeMult, longReachBonus, techLevel, wildVitalityRegenBonus } from '@/lib/survival/techLevels';
import { SANCTUARY_RADIUS_M, SANCTUARY_REGEN_PER_TICK, LANDMARK_INFO, SHAMAN_BLESS_XP, SHAMAN_RUMORS, SHAMAN_TIPS, TRADER_STOCK, canClaimLandmark, landmarkReward, recordLandmarkClaim, sellPrice, type Landmark, type LandmarkClaims } from '@/lib/survival/landmarks';
import type { TerrainZone } from '@/lib/survival/terrainZone';
import { MELCHIZEDEK_FIRST, MELCHIZEDEK_LINK, RITES, blessingGift, canBless, discoverShrine, emptyShrineState, performRite, recordBlessing, type Shrine, type ShrineState } from '@/lib/survival/sanctuaries';
import { skillCooldownMs, skillDamage, skillLevel, skillUpgradeCost } from '@/lib/survival/skillLevels';
import { ALTAR_COST, INVENTED_DURABILITY, inventionId, registerInventions, gearCategory, gearBasePower, type InventedItem } from '@/lib/survival/inventedItems';
import { checkFacility, reforgePower, REFORGE_SLOTS, type InventionInput, type ReforgeGrade } from '@/lib/survival/invention';
import { equipInSlot, resolveLoadout, type Equipped, type GearSlot } from '@/lib/survival/equipment';
import { type InventionCredits } from '@/lib/survival/inventionCredits';
import { payAccessible, payStored } from '@/lib/survival/abilities';
import {
  type CodexState,
  type CodexAiInvention,
  defaultCodexState,
  computeCodexProgress,
  normalizeCodexPetId,
  syncCodexStateWithSave,
  CODEX_RESOURCES,
  CODEX_PETS,
  CODEX_BOSSES,
} from '@/lib/survival/codex';
import type { GearInstance, LatLng, Stack, WorldEntity, Quality } from '@/lib/survival/types';

import { advancePetDefense, deployPet, setPetRole, settlePetHunts, petRole, PET_GUARD_SLOTS, maxGuardSlotsFor, PET_FOLLOW_SLOTS, PET_FOLLOW_ATK, PET_DAILY_AUTO_HUNT_LIMIT, petStats, type PetRole, fusePets, hatchPet, migratePets, type OwnedPet, type PetDefense, type PetHit } from '@/lib/survival/pets';

const SAVE_KEY = 'survival-world-v1';
export const CURRENT_SAVE_VERSION = 3;
const EXPLORE_STEP_M = 20;
const MAX_EXPLORED = 3000;

export interface WorldSave extends WorldProgress, EraProgress, ElectricState {
  shamanHiddenQuests?: ShamanQuestRecord;
  personalHunts?: Record<string, number>;
  journeyBaselines?: Record<string, JourneyEvidence>;
  hiddenOmensSeen?: string[];
  saveVersion?: number;
  lastActiveAt?: number;
  pos: LatLng;
  hp: number;
  hunger: number;
  backpack: Stack[];
  storage: Stack[];
  gear: GearInstance[];
  storedGear?: GearInstance[];
  base: (LatLng & { level: 1 | 2 | 3; placedAt: number }) | null;
  depleted: Record<string, number>;
  damage: Record<string, number>;
  gathered: Partial<Record<ItemId, number>>;
  techs: string[];
  /** Re-research levels per tech (absent = Lv.1). */
  techLevels?: Record<string, number>;
  explored: LatLng[];
  /** Real-world terrain zone per coarse cell, sampled once from the map. */
  terrainZones: Record<string, TerrainZone>;
  /** Zone cells sampled inside real parks (first sample wins). */
  parkCells: Record<string, boolean>;
  landmarkClaims?: LandmarkClaims;
  packedItems?: ItemId[];
  outpost?: LatLng | null;
  palisade?: boolean;
  cooldowns?: Record<string, number>;
  calmUntil?: Record<string, number>;
  companions?: Companion[];
  rescueTokens?: number;
  skillLevels?: Record<string, number>;
  /** Worn gear per slot (see equipment.ts). */
  equipped?: Equipped;
  altar?: boolean;
  inventions?: InventedItem[];
  inventionCredits?: InventionCredits;
  inventionWalkMark?: number;
  /** New explored steps taken at walking pace (<= 13 km/h); fuels walk rewards. */
  walkSteps?: number;
  /** Carried dino eggs with the walk step count at pickup. */
  dinoEggs?: CarriedEgg[];
  babyDinos?: BabyDinoId[];
  pets?: OwnedPet[];
  petDefense?: PetDefense;
  petAutoHuntDay?: string;
  petAutoHuntCount?: number;
  shrines?: ShrineState;
  researching?: TimedJob | null;
  researchJobs?: TimedJob[];
  baseUpgrade?: TimedJob | null;
  expedition?: Expedition | null;
  observedExpedition?: ObservedExpedition | null;
  expeditionAuto?: boolean;
  expeditionAutoDay?: string;
  expeditionAutoSecToday?: number;
  expeditionAutoRunsToday?: number;
  mercenary?: MercenaryContract | null;
  ambachoDailyExpeditionDate?: string;
  lastOfflineReportDate?: string;
  shamanMet?: boolean;
  tutorialCompleted?: boolean;
  tutorialStep?: string | null;
  tribe?: TribeState;
  village?: VillageState;
  expeditionCount?: number;
  expeditionDistanceM?: number;
  discoveredPins?: RadarPin[];
  languageQuestAccepted?: boolean;
  languageLearned?: boolean;
  shamanQuestAcceptedIndex?: number;
  shamanLevel?: 1 | 2 | 3 | 4 | 5;
  shamanClass?: ShamanClassId | null;
  classResource?: number;
  classSkills?: string[];
  civilizationTechs?: string[];
  smokeBatches?: SmokehouseBatch[];
  lastFreshnessCheckAt?: number;
  shamanTourDone?: boolean;
  expeditionLogs?: ExpeditionLog[];
  /** Placeholder camps may be anchored once to the first accepted actual GPS fix. */
  starterCampPending?: boolean;
  expeditionMark?: number;
  /** Lifetime explored steps; explored[] itself is capped. */
  exploredTotal?: number;
  scoutReport?: ScoutTarget[];
  lastAteAt?: number;
  /** Active food timed buffs */
  activeBuffs?: ActiveFoodBuff[];
  /** Permanent stat increases gained from consuming health tonics/건강식 (+0.5 ~ +1) */
  permanentStats?: PermanentStats;
  /** Cooking cauldron ongoing jobs */
  cookingJobs?: CookingJob[];
  codex?: CodexState;
  affinityState?: AffinityState;
  /** True once the player accepted the Lv.5 Wandering Merchant Brothers intro event. */
  marketMerchantIntroduced?: boolean;
  /** Tracks per-epoch NPC shop purchase counts (`<epoch>:<itemId>`). */
  marketShopPurchases?: Record<string, number>;
  modularSkills?: ModularSkillsSaveState;
  lastTickAt: number;
}

const fresh = (start: LatLng): WorldSave => ({
  ...freshProgress(),
  ...migrateEraProgress(null),
  saveVersion: CURRENT_SAVE_VERSION,
  pos: start, hp: C.baseMaxHp, hunger: 100, backpack: [], storage: [], gear: [], base: null,
  depleted: {}, damage: {}, gathered: {}, techs: [], explored: [start], terrainZones: {}, parkCells: {}, shamanLevel: 1, shamanClass: 'NONE', classResource: 100, classSkills: [], civilizationTechs: ['tech_fire_gathering'],
  shamanMet: false, tutorialCompleted: false, tutorialStep: 'phase1_meet', starterCampPending: false,
  codex: defaultCodexState(),
  affinityState: defaultAffinityState(),
  modularSkills: defaultModularSkillsState(),
  lastTickAt: Date.now(),
  lastActiveAt: Date.now(),
});

function migrateTribeState(saved: Partial<WorldSave>): Partial<WorldSave> {
  const count = saved.tribe?.count ?? 0;
  if (count > 0) {
    const hasAmbacho = (saved.tribe?.classCounts?.gatherer ?? 0) > 0 || saved.mercenary?.name === '암바초';
    const tankCount = hasAmbacho ? Math.max(0, count - 1) : count;
    const classCounts: Partial<Record<TribeClassId, number>> = {
      ...(hasAmbacho ? { gatherer: 1 } : {}),
      tank: tankCount,
    };
    // Ambacho received at game start MUST strictly remain as 'gatherer' (파밍 부족)
    const effectiveClassId: TribeClassId = hasAmbacho ? 'gatherer' : (saved.tribe?.classId ?? 'tank');
    return {
      ...saved,
      tribe: {
        trainLevel: 0,
        ...saved.tribe,
        count,
        classId: effectiveClassId,
        classCounts,
      },
      mercenary: saved.mercenary ? {
        ...saved.mercenary,
        classId: saved.mercenary.name === '암바초' ? 'gatherer' : (saved.mercenary.classId ?? 'tank'),
      } : saved.mercenary,
    };
  }
  return saved;
}

function isFreshOrEmptySave(w?: Partial<WorldSave> | null): boolean {
  if (!w) return true;
  const level = w.level ?? 1;
  const xp = w.xp ?? 0;
  const petsCount = w.pets?.length ?? 0;
  const backpackCount = w.backpack?.length ?? 0;
  const storageCount = w.storage?.length ?? 0;
  const techsCount = w.techs?.length ?? 0;
  const hasRealBase = !!w.base && !w.starterCampPending;
  return (
    level <= 1 &&
    xp <= 0 &&
    petsCount === 0 &&
    backpackCount === 0 &&
    storageCount === 0 &&
    techsCount === 0 &&
    !hasRealBase &&
    !w.shamanMet
  );
}

const DEPLETION_RETENTION_MS = 24 * 60 * 60 * 1000;
const MAX_PRUNED_EXPLORED = 400;
const MAX_PRUNED_LOGS = 30;
const MAX_PRUNED_PINS = 120;
const MAX_TERRAIN_CELLS = 500;

/**
 * Garbage-collects unbounded maps/arrays in WorldSave so localStorage & cloud JSON payloads stay small and fast.
 */
function pruneWorldSave(data: WorldSave, now: number = Date.now()): WorldSave {
  // 1. Prune expired depleted entries (> 24h old; all nodes & eggs respawn within 24h)
  let nextDepleted = data.depleted;
  const depKeys = Object.keys(data.depleted ?? {});
  if (depKeys.length > 0) {
    const cutoff = now - DEPLETION_RETENTION_MS;
    let changed = false;
    const kept: Record<string, number> = {};
    for (const k of depKeys) {
      const ts = data.depleted[k];
      if (typeof ts === 'number' && ts >= cutoff) {
        kept[k] = ts;
      } else {
        changed = true;
      }
    }
    if (changed) nextDepleted = kept;
  }

  // 2. Prune damage entries that belong to already-depleted entities or exceed 120 entries
  let nextDamage = data.damage;
  const dmgKeys = Object.keys(data.damage ?? {});
  if (dmgKeys.length > 0) {
    let changed = false;
    const kept: Record<string, number> = {};
    const slice = dmgKeys.length > 120 ? dmgKeys.slice(-100) : dmgKeys;
    if (slice.length !== dmgKeys.length) changed = true;
    for (const k of slice) {
      if (nextDepleted[k] || !data.damage[k] || data.damage[k] <= 0) {
        changed = true;
      } else {
        kept[k] = data.damage[k];
      }
    }
    if (changed) nextDamage = kept;
  }

  // 3. Prune expired calmUntil entries
  let nextCalm = data.calmUntil;
  if (data.calmUntil) {
    const calmKeys = Object.keys(data.calmUntil);
    if (calmKeys.length > 0) {
      let changed = false;
      const kept: Record<string, number> = {};
      for (const k of calmKeys) {
        if (data.calmUntil[k] > now) kept[k] = data.calmUntil[k];
        else changed = true;
      }
      if (changed) nextCalm = kept;
    }
  }

  // 4. Cap explored coordinates & logs & pins & sampled terrain cells
  const nextExplored = Array.isArray(data.explored) && data.explored.length > MAX_PRUNED_EXPLORED
    ? data.explored.slice(-MAX_PRUNED_EXPLORED)
    : data.explored;
  const nextLogs = Array.isArray(data.expeditionLogs) && data.expeditionLogs.length > MAX_PRUNED_LOGS
    ? data.expeditionLogs.slice(-MAX_PRUNED_LOGS)
    : data.expeditionLogs;
  const nextPins = Array.isArray(data.discoveredPins) && data.discoveredPins.length > MAX_PRUNED_PINS
    ? data.discoveredPins.slice(-MAX_PRUNED_PINS)
    : data.discoveredPins;

  let nextZones = data.terrainZones;
  const zoneKeys = Object.keys(data.terrainZones ?? {});
  if (zoneKeys.length > MAX_TERRAIN_CELLS) {
    nextZones = Object.fromEntries(zoneKeys.slice(-MAX_TERRAIN_CELLS).map(k => [k, data.terrainZones[k]]));
  }

  let nextParks = data.parkCells;
  const parkKeys = Object.keys(data.parkCells ?? {});
  if (parkKeys.length > MAX_TERRAIN_CELLS) {
    nextParks = Object.fromEntries(parkKeys.slice(-MAX_TERRAIN_CELLS).map(k => [k, data.parkCells[k]]));
  }

  if (
    nextDepleted === data.depleted &&
    nextDamage === data.damage &&
    nextCalm === data.calmUntil &&
    nextExplored === data.explored &&
    nextLogs === data.expeditionLogs &&
    nextPins === data.discoveredPins &&
    nextZones === data.terrainZones &&
    nextParks === data.parkCells
  ) {
    return data;
  }

  return {
    ...data,
    depleted: nextDepleted,
    damage: nextDamage,
    calmUntil: nextCalm,
    explored: nextExplored,
    expeditionLogs: nextLogs,
    discoveredPins: nextPins,
    terrainZones: nextZones,
    parkCells: nextParks,
  };
}

export function migrateSaveData(raw: unknown, start: LatLng): WorldSave {
  const baseFresh = fresh(start);
  if (!raw || typeof raw !== 'object') {
    return baseFresh;
  }

  const p = raw as Partial<WorldSave> & Record<string, unknown>;

  // Run existing tribe and pet migrations
  const tribeMigrated = migrateTribeState(p);
  const petsMigrated = migratePets(
    {
      ...baseFresh,
      ...tribeMigrated,
      base: tribeMigrated.base ? { ...tribeMigrated.base, placedAt: tribeMigrated.base.placedAt ?? Date.now() } : null,
    },
    id => petById(id)?.name ?? id
  );

  const merged: WorldSave = {
    ...baseFresh,
    ...petsMigrated,
    ...migrateEraProgress(p),
    saveVersion: CURRENT_SAVE_VERSION,
    backpack: Array.isArray(p.backpack) ? p.backpack : [],
    storage: Array.isArray(p.storage) ? p.storage : [],
    gear: Array.isArray(p.gear) ? p.gear : [],
    storedGear: Array.isArray(p.storedGear) ? p.storedGear : [],
    techs: Array.isArray(p.techs) ? p.techs : [],
    techLevels: p.techLevels && typeof p.techLevels === 'object' ? p.techLevels : {},
    civilizationTechs: Array.isArray(p.civilizationTechs) && p.civilizationTechs.length > 0 ? p.civilizationTechs : ['tech_fire_gathering'],
    shamanClass: (p.shamanClass ?? 'NONE') as ShamanClassId,
    classResource: typeof p.classResource === 'number' ? p.classResource : 100,
    classSkills: Array.isArray(p.classSkills) ? p.classSkills : [],
    shamanLevel: (p.shamanLevel ?? 1) as 1 | 2 | 3 | 4 | 5,
    shamanMet: typeof p.shamanMet === 'boolean' ? p.shamanMet : (!!p.shamanMet || (p.level ?? 1) > 1 || (p.expeditionCount ?? 0) > 0),
    tutorialCompleted: typeof p.tutorialCompleted === 'boolean' ? p.tutorialCompleted : (!!p.shamanMet || (p.level ?? 1) > 1 || (p.expeditionCount ?? 0) > 0),
    tutorialStep: typeof p.tutorialStep === 'string' ? p.tutorialStep : (p.shamanMet || (p.level ?? 1) > 1 ? 'completed' : 'phase1_meet'),
    starterCampPending: typeof p.starterCampPending === 'boolean' ? p.starterCampPending : false,
    ambachoDailyExpeditionDate: typeof p.ambachoDailyExpeditionDate === 'string' ? p.ambachoDailyExpeditionDate : undefined,
    lastOfflineReportDate: typeof p.lastOfflineReportDate === 'string' ? p.lastOfflineReportDate : undefined,
    activeBuffs: Array.isArray(p.activeBuffs) ? p.activeBuffs : [],
    permanentStats: p.permanentStats && typeof p.permanentStats === 'object' ? p.permanentStats : {},
    depleted: p.depleted && typeof p.depleted === 'object' ? p.depleted : {},
    damage: p.damage && typeof p.damage === 'object' ? p.damage : {},
    gathered: p.gathered && typeof p.gathered === 'object' ? p.gathered : {},
    terrainZones: p.terrainZones && typeof p.terrainZones === 'object' ? p.terrainZones : {},
    parkCells: p.parkCells && typeof p.parkCells === 'object' ? p.parkCells : {},
    lastTickAt: typeof p.lastTickAt === 'number' ? p.lastTickAt : Date.now(),
    lastActiveAt: typeof p.lastActiveAt === 'number' ? p.lastActiveAt : Date.now(),
    lastFreshnessCheckAt:
      typeof p.lastFreshnessCheckAt === 'number'
        ? p.lastFreshnessCheckAt
        : typeof p.lastTickAt === 'number'
          ? p.lastTickAt
          : Date.now(),
  };

  const defaultAff = defaultAffinityState();
  let affinityState: AffinityState = defaultAff;
  if (p.affinityState && typeof p.affinityState === 'object') {
    affinityState = normalizeAffinityState(p.affinityState as Partial<AffinityState>);
  } else if (p.shamanClass && p.shamanClass !== 'NONE') {
    const classId = normalizeShamanClassId(p.shamanClass);
    const energies = { ...defaultAff.lifetimeEnergies };
    if (classId === 'ENGINEER') {
      energies.tension = 15;
      energies.smelting = 15;
      energies.machinery = 15;
    } else if (classId === 'MAGE') {
      energies.wind = 15;
      energies.water = 15;
      energies.fire = 15;
    } else if (classId === 'NECROMANCER') {
      energies.pain = 15;
      energies.decay = 15;
      energies.soul = 15;
    } else if (classId === 'HONEST') {
      energies.blessing = 15;
      energies.sun = 15;
      energies.bond = 15;
    }
    affinityState = normalizeAffinityState({
      energies,
      lifetimeEnergies: energies,
      spendableEnergies: { ...energies },
    });
  }
  merged.affinityState = affinityState;
  // Lost-tech electric state (safe defaults for older saves)
  merged.mysteriousAltarUnlocked = p.mysteriousAltarUnlocked === true;
  merged.mysteriousAltarBuilt = p.mysteriousAltarBuilt === true;
  merged.hiddenOmensSeen = Array.isArray(p.hiddenOmensSeen) ? p.hiddenOmensSeen.filter((x: unknown) => typeof x === 'string') : [];
  merged.maxElectricCharge = MAX_ELECTRIC_CHARGE;
  merged.electricCharge = clampCharge(Number(p.electricCharge) || 0);
  merged.mysteriousRelics = Array.isArray(p.mysteriousRelics) ? p.mysteriousRelics.filter(x => typeof x === 'string') : [];
  merged.activeElectricGadgets = Array.isArray(p.activeElectricGadgets) ? p.activeElectricGadgets.filter(g => merged.mysteriousRelics!.includes(g)) : [];
  merged.electricWalkAccM = Math.max(0, Number(p.electricWalkAccM) || 0);
  merged.musketArmed = p.musketArmed === true;
  merged.marketMerchantIntroduced = p.marketMerchantIntroduced === true;
  merged.marketShopPurchases =
    p.marketShopPurchases && typeof p.marketShopPurchases === 'object'
      ? (p.marketShopPurchases as Record<string, number>)
      : {};

  const defaultMod = defaultModularSkillsState();
  if (p.modularSkills && typeof p.modularSkills === 'object') {
    const rawMod = p.modularSkills as Partial<ModularSkillsSaveState>;
    const unlocked = restoreQuestSkills(rawMod.unlockedSkills ?? {}, merged.questIndex ?? 0);

    const rawSlots = Array.isArray(rawMod.equippedSkillSlots) && rawMod.equippedSkillSlots.length === 3
      ? rawMod.equippedSkillSlots
      : [
          rawMod.equippedSkillIds?.[0] ?? null,
          rawMod.equippedSkillIds?.[1] ?? null,
          rawMod.equippedSkillIds?.[2] ?? null,
        ];
    const slots: [string | null, string | null, string | null] = [
      rawSlots[0] && unlocked[rawSlots[0]] ? rawSlots[0] : null,
      rawSlots[1] && unlocked[rawSlots[1]] ? rawSlots[1] : null,
      rawSlots[2] && unlocked[rawSlots[2]] ? rawSlots[2] : null,
    ];
    const equipped = slots.filter((id): id is string => Boolean(id));
    merged.modularSkills = {
      unlockedSkills: unlocked,
      equippedSkillIds: equipped,
      equippedSkillSlots: slots,
    };
  } else {
    // Brand-new save: start with 0 skills; earn base actions through quests
    const unlocked = restoreQuestSkills({}, merged.questIndex ?? 0);
    const slots: [string | null, string | null, string | null] = [null, null, null];
    for (const rewardSkill of Object.keys(unlocked)) {
      const emptyIdx = slots.indexOf(null);
      if (emptyIdx !== -1) slots[emptyIdx] = rewardSkill;
    }
    merged.modularSkills = {
      unlockedSkills: unlocked,
      equippedSkillIds: slots.filter((id): id is string => Boolean(id)),
      equippedSkillSlots: slots,
    };
  }

  merged.codex = syncCodexStateWithSave(merged);
  return pruneWorldSave(merged);
}

function load(start: LatLng, saveKey: string): WorldSave {
  try {
    let bestSaved: Partial<WorldSave> | null = null;

    // 1. Primary target key
    const rawTarget = localStorage.getItem(saveKey);
    if (rawTarget) {
      try {
        const parsed = JSON.parse(rawTarget) as Partial<WorldSave>;
        bestSaved = parsed;
      } catch (e) {
        console.warn('[survival] failed to parse target save', e);
      }
    }

    // 2. Cross-key fallback and safety backup scan ONLY for registered member accounts
    // Guest accounts MUST never load legacy member saves!
    if (!saveKey.includes('guest')) {
      const fallbackKeys = [
        `${saveKey}_backup`,
        saveKey !== 'survival-world-v1' ? 'survival-world-v1' : 'survival-gps-world-v1',
        'survival-world-v1_backup',
        'survival-gps-world-v1_backup',
      ];

      for (const fbKey of fallbackKeys) {
        const raw = localStorage.getItem(fbKey);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as Partial<WorldSave>;
          if (preferSnapshot(parsed, bestSaved) && !isFreshOrEmptySave(parsed)) {
            console.info(`[survival] Auto-recovered higher progress save from ${fbKey}`);
            bestSaved = parsed;
          }
        } catch {
          // ignore malformed candidate
        }
      }
    }

    if (bestSaved) {
      return migrateSaveData(bestSaved, start);
    }
  } catch (e) {
    console.error('[survival] failed to load save', e);
  }
  return fresh(start);
}

const fmt = (st: Stack[]) => st.map((s) => `${ITEMS[s.itemId]?.name ?? s.itemId} ×${s.count}`).join(', ');

/** Level growth affects base HP only; research and permanent bonuses remain additive. */
const maxHpOf = (p: {
  level: number;
  techs: string[];
  techLevels?: Record<string, number>;
  permanentStats?: { maxHpBonus?: number };
}) =>
  levelStat(C.baseMaxHp, p.level) +
  (p.techs.includes('giant_heart')
    ? giantHeartHpBonus(techLevel(p.techLevels, 'giant_heart'))
    : 0) +
  (p.permanentStats?.maxHpBonus ?? 0);

export function useSurvivalWorld(start: LatLng, options: { enabled?: boolean; saveKey?: string; cloudSync?: boolean; indoor?: boolean } = {}) {
  const { t, tItem, tFac } = useLanguage();
  const tRef = useRef(t); tRef.current = t;
  const tItemRef = useRef(tItem); tItemRef.current = tItem;
  const tFacRef = useRef(tFac); tFacRef.current = tFac;
  const fmtL = (st: Stack[]) => st.map((x) => `${tItemRef.current(x.itemId, ITEMS[x.itemId]?.name ?? x.itemId)} ×${x.count}`).join(', ');
  const enabled = options.enabled ?? true;
  const saveKey = options.saveKey ?? SAVE_KEY;
  const { user } = useAuth();
  const userId = options.cloudSync ? user?.id ?? null : null;
  const [s, setState] = useState<WorldSave>(() => load(start, saveKey));
  const ref = useRef(s);
  ref.current = s;
  const loadedSaveKeyRef = useRef(saveKey);
  registerInventions(s.inventions);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // CRITICAL: When auth finishes resolving (`guest` saveKey -> `member` saveKey),
  // immediately reload the member's real localStorage snapshot before Cloud Sync runs!
  useEffect(() => {
    if (loadedSaveKeyRef.current === saveKey) return;
    loadedSaveKeyRef.current = saveKey;
    const diskSnapshot = load(ref.current.pos, saveKey);
    ref.current = diskSnapshot;
    setState(diskSnapshot);
  }, [saveKey]);

  const setS = useCallback((next: WorldSave | ((previous: WorldSave) => WorldSave)) => {
    const prev = ref.current;
    const raw = typeof next === 'function' ? next(prev) : next;
    if (raw === prev) return;

    // Only rescan codex when inventory, equipment, pets, buildings, or codex itself actually changed!
    const codexInputsChanged =
      !prev?.codex ||
      raw.codex !== prev.codex ||
      raw.backpack !== prev.backpack ||
      raw.storage !== prev.storage ||
      raw.gathered !== prev.gathered ||
      raw.crafted !== prev.crafted ||
      raw.gear !== prev.gear ||
      raw.storedGear !== prev.storedGear ||
      raw.pets !== prev.pets ||
      raw.village !== prev.village || raw.developedArtifacts !== prev.developedArtifacts;

    let nextCodex = raw.codex ?? prev?.codex ?? defaultCodexState();
    if (codexInputsChanged) {
      const prevCodex = prev?.codex;
      const syncedCodex = syncCodexStateWithSave(raw);
      const hadNewRes = syncedCodex.discoveredResources.length > (prevCodex?.discoveredResources?.length ?? 0);
      const hadNewPet = syncedCodex.discoveredPets.length > (prevCodex?.discoveredPets?.length ?? 0);
      nextCodex = {
        ...syncedCodex,
        hasUnseenNew: raw.codex?.hasUnseenNew ?? ((hadNewRes || hadNewPet) ? true : (prevCodex?.hasUnseenNew ?? false)),
      };
    }

    const value: WorldSave = {
      ...raw,
      codex: nextCodex,
      lastActiveAt: Date.now(),
    };
    ref.current = value;
    setState(value);
  }, []);

  const recordCodexResource = useCallback((itemId: ItemId) => {
    const p = ref.current;
    const curCodex = p.codex ?? defaultCodexState();
    if (curCodex.discoveredResources.includes(itemId)) return;

    const nextResources = [...curCodex.discoveredResources, itemId];
    const itemDef = ITEMS[itemId];
    const nextCodex: CodexState = {
      ...curCodex,
      discoveredResources: nextResources,
      hasUnseenNew: true,
    };

    setS({ ...p, codex: nextCodex, lastTickAt: Date.now() });
    toast.success(`📖 [도감 신규 등록!] 새로운 자원 [${itemDef?.name ?? itemId}]을(를) 도감에 기록했습니다!`);
  }, [setS]);

  const recordCodexPet = useCallback((speciesId: string) => {
    const canonicalId = normalizeCodexPetId(speciesId);
    const p = ref.current;
    const curCodex = p.codex ?? defaultCodexState();
    if (curCodex.discoveredPets.map(normalizeCodexPetId).includes(canonicalId)) return;

    const nextPets = [...curCodex.discoveredPets.map(normalizeCodexPetId), canonicalId];
    const petMeta = CODEX_PETS.find(pet => pet.id === canonicalId) ?? petById(canonicalId) ?? petById(speciesId);
    const nextCodex: CodexState = {
      ...curCodex,
      discoveredPets: nextPets,
      hasUnseenNew: true,
    };

    setS({ ...p, codex: nextCodex, lastTickAt: Date.now() });
    toast.success(`📖 [도감 신규 등록!] 새로운 공룡 펫 [${petMeta?.name ?? canonicalId}]을(를) 도감에 기록했습니다!`);
  }, [setS]);

  const recordCodexBoss = useCallback((bossId: string) => {
    const p = ref.current;
    const curCodex = p.codex ?? defaultCodexState();
    if (curCodex.defeatedBosses.includes(bossId)) return;

    const nextBosses = [...curCodex.defeatedBosses, bossId];
    const bossMeta = CODEX_BOSSES.find(b => b.id === bossId);
    const nextCodex: CodexState = {
      ...curCodex,
      defeatedBosses: nextBosses,
      hasUnseenNew: true,
    };

    setS({ ...p, codex: nextCodex, lastTickAt: Date.now() });
    toast.success(`📖 [도감 신규 등록!] 우두머리 [${bossMeta?.name ?? bossId}] 토벌 기록을 도감에 새겼습니다!`);
  }, [setS]);

  const recordCodexAiInvention = useCallback((entry: CodexAiInvention) => {
    const p = ref.current;
    const curCodex = p.codex ?? defaultCodexState();
    const nextInventions = [entry, ...(curCodex.aiInventions ?? [])];
    const nextCodex: CodexState = {
      ...curCodex,
      aiInventions: nextInventions,
      hasUnseenNew: true,
    };

    setS({ ...p, codex: nextCodex, lastTickAt: Date.now() });
    toast.success(`📖 [도감 신규 등록!] AI 맞춤 발명품 [${entry.name}]이(가) 도감에 영구 소장되었습니다!`);
  }, [setS]);

  const [now, setNow] = useState(Date.now());
  const lastCreatureAttack = useRef(0);
  const [pocketMode, setPocketMode] = useState(false);
  const [movingUntil, setMovingUntil] = useState(0);
  const outdoorMovingRef = useRef(0);
  const [petHits, setPetHits] = useState<PetHit[]>([]);

  const ensureStarterCamp = useCallback(() => {
    setS(p => p.base ? p : { ...p, base: { ...p.pos, level: 1, placedAt: Date.now() }, starterCampPending: true });
  }, [setS]);
  useEffect(() => { if (options.indoor) ensureStarterCamp(); }, [options.indoor, ensureStarterCamp]);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  const [savedIndicator, setSavedIndicator] = useState(false);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const indicatorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedCoreJsonRef = useRef<string>('');
  const lastBackupAtRef = useRef<number>(0);
  const lastIndicatorAtRef = useRef<number>(0);
  const lastCloudCoreJsonRef = useRef<string>('');
  const lastCloudUploadAtRef = useRef<number>(0);

  const performWrite = useCallback((data: WorldSave, forceBackup = false) => {
    try {
      const nowAt = Date.now();
      const pruned = pruneWorldSave(data, nowAt);
      const { lastActiveAt: _ignoredActive, saveVersion: _ignoredVer, ...corePayload } = pruned;
      const coreJson = JSON.stringify(corePayload);
      if (!forceBackup && coreJson === lastSavedCoreJsonRef.current) return;

      const dataToSave = { ...pruned, saveVersion: CURRENT_SAVE_VERSION, lastActiveAt: nowAt };
      const json = JSON.stringify(dataToSave);
      localStorage.setItem(saveKey, json);
      lastSavedCoreJsonRef.current = coreJson;

      // Write heavy backup copies only on explicit flush (tab hide/close) or at most once every 60s
      if (forceBackup || nowAt - lastBackupAtRef.current >= 60_000) {
        lastBackupAtRef.current = nowAt;
        if (!isFreshOrEmptySave(dataToSave) && !saveKey.includes('guest')) {
          localStorage.setItem(`${saveKey}_backup`, json);
          if (saveKey !== 'survival-world-v1') {
            localStorage.setItem('survival-world-v1', json);
          }
        } else if (!isFreshOrEmptySave(dataToSave)) {
          localStorage.setItem(`${saveKey}_backup`, json);
        }
      }

      // Throttle '저장됨 ✓' UI indicator to max once per 30s to prevent constant extra re-renders
      if (nowAt - lastIndicatorAtRef.current >= 30_000) {
        lastIndicatorAtRef.current = nowAt;
        setSavedIndicator(true);
        if (indicatorTimeoutRef.current) clearTimeout(indicatorTimeoutRef.current);
        indicatorTimeoutRef.current = setTimeout(() => {
          setSavedIndicator(false);
        }, 1500);
      }
    } catch {
      console.warn('[survival] failed to persist save to localStorage');
    }
  }, [saveKey]);

  const lastRoutineSaveAtRef = useRef<number>(0);

  const cloudSyncFnRef = useRef<((force?: boolean) => void) | null>(null);

  // Debounced Save (800ms) for routine state updates; also guarantees a throttled checkpoint
  // every 5s during continuous expedition movement without churning localStorage every second.
  useEffect(() => {
    const nowAt = Date.now();
    if (s.observedExpedition && nowAt - lastRoutineSaveAtRef.current >= 5000) {
      lastRoutineSaveAtRef.current = nowAt;
      performWrite(s, false);
    }
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      lastRoutineSaveAtRef.current = Date.now();
      performWrite(s, false);
    }, 800);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [s, performWrite]);

  // Immediate Save (flush) function: writes BOTH localStorage AND Supabase Cloud immediately!
  const flushSave = useCallback(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    performWrite(ref.current, true);
    cloudSyncFnRef.current?.(true);
  }, [performWrite]);

  // Flush on browser tab close / hide / visibilitychange AND React Router SPA unmount!
  useEffect(() => {
    const handleFlush = () => {
      flushSave();
    };

    const handleVisibility = () => {
      if (document.hidden) {
        flushSave();
      }
    };

    window.addEventListener('beforeunload', handleFlush);
    window.addEventListener('pagehide', handleFlush);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('beforeunload', handleFlush);
      window.removeEventListener('pagehide', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (indicatorTimeoutRef.current) clearTimeout(indicatorTimeoutRef.current);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      flushSave();
    };
  }, [flushSave]);

  useEffect(() => {
    const t = ref.current.tribe;
    if (t && t.count > 0) {
      const hasAmbacho = (t.classCounts?.gatherer ?? 0) > 0 || ref.current.mercenary?.name === '암바초';
      const tankCount = hasAmbacho ? Math.max(0, t.count - 1) : t.count;
      const expectedClassId: TribeClassId = hasAmbacho ? 'gatherer' : (t.classId ?? 'tank');
      if (t.classId !== expectedClassId || (hasAmbacho && !t.classCounts?.gatherer)) {
        setS(p => ({
          ...p,
          tribe: {
            ...p.tribe!,
            classId: expectedClassId,
            classCounts: {
              ...p.tribe?.classCounts,
              tank: tankCount,
              ...(hasAmbacho ? { gatherer: Math.max(1, p.tribe?.classCounts?.gatherer ?? 1) } : {}),
            },
          },
        }));
      }
    }
  }, [setS]);

  // Cloud sync: on login, restore the newer save (cloud vs real disk saveKey); then keep uploading changes.
  const cloudReadyRef = useRef(false);
  const [cloudReady, setCloudReady] = useState(false);
  const skipNextUploadRef = useRef(false);
  useEffect(() => {
    if (!userId) { cloudReadyRef.current = false; setCloudReady(false); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from('survival_saves').select('payload').eq('user_id', userId).maybeSingle();
      if (cancelled) return;
      if (error) { console.error('[survival] cloud load failed', error); cloudReadyRef.current = true; setCloudReady(true); return; }
      const remote = data?.payload as Partial<WorldSave> | undefined;

      // Always read the actual member `saveKey` from disk so pre-auth blank memory never tricks `localFresh`!
      const diskLocal = load(ref.current.pos, saveKey);
      const memLocal = loadedSaveKeyRef.current === saveKey ? ref.current : diskLocal;
      const local = !isFreshOrEmptySave(diskLocal) && preferSnapshot(diskLocal, memLocal) ? diskLocal : memLocal;
      if (local !== ref.current && !isFreshOrEmptySave(local)) {
        ref.current = local;
        setState(local);
      }

      const remoteFresh = isFreshOrEmptySave(remote);
      const localFresh = isFreshOrEmptySave(local);

      // Determine which save has actual higher / more recent progress
      let useRemote = false;
      if (remote && !remoteFresh) {
        if (localFresh) {
          useRemote = true;
        } else {
          useRemote = preferSnapshot(remote, local);
        }
      }

      if (remote && useRemote) {
        skipNextUploadRef.current = true;
        const restored = migrateSaveData(remote, local.pos);
        ref.current = restored;
        setState(restored);
        performWrite(restored, true);
        toast.success(tRef.current('toast.cloudRestored'));
      } else if (!localFresh) {
        const payloadToSave = {
          ...pruneWorldSave(local, Date.now()),
          saveVersion: CURRENT_SAVE_VERSION,
          lastActiveAt: local.lastActiveAt ?? Date.now(),
        };
        const { error: upErr } = await supabase
          .from('survival_saves')
          .upsert({ user_id: userId, payload: payloadToSave as unknown as Json, updated_at: new Date().toISOString() });
        if (upErr) console.error('[survival] cloud save failed', upErr);
      }
      cloudReadyRef.current = true;
      setCloudReady(true);
    })();
    return () => { cancelled = true; };
  }, [userId, saveKey, setS, performWrite]);

  const syncToCloud = useCallback((force = false) => {
    if (!userId || !cloudReadyRef.current) return;
    const nowAt = Date.now();
    if (!force && nowAt - lastCloudUploadAtRef.current < 3_000) return;
    const pruned = pruneWorldSave(ref.current, nowAt);
    if (isFreshOrEmptySave(pruned)) return;
    const { lastActiveAt: _a, saveVersion: _v, ...core } = pruned;
    const coreJson = JSON.stringify(core);
    if (!force && coreJson === lastCloudCoreJsonRef.current) return;
    lastCloudCoreJsonRef.current = coreJson;
    lastCloudUploadAtRef.current = nowAt;
    const payloadToSave = {
      ...pruned,
      saveVersion: CURRENT_SAVE_VERSION,
      lastActiveAt: pruned.lastActiveAt ?? nowAt,
    };
    void supabase
      .from('survival_saves')
      .upsert({ user_id: userId, payload: payloadToSave as unknown as Json, updated_at: new Date(nowAt).toISOString() })
      .then(({ error }) => {
        if (error) console.error('[survival] cloud save failed', error);
      });
  }, [userId]);
  cloudSyncFnRef.current = syncToCloud;

  useEffect(() => {
    if (!userId || !cloudReadyRef.current) return;
    if (skipNextUploadRef.current) { skipNextUploadRef.current = false; return; }
    const t = setTimeout(() => {
      syncToCloud(false);
    }, 2_500);
    return () => clearTimeout(t);
  }, [s, userId, syncToCloud]);

  // Push important state changes (expeditions, skills, village buildings, jobs, shell trades) to cloud immediately!
  const importantKey = `${!!s.observedExpedition}|${JSON.stringify(s.skillLevels ?? {})}|${JSON.stringify(s.modularSkills ?? null)}|${(s.village?.buildings ?? []).length}|${(s.researchJobs ?? []).length}|${!!s.baseUpgrade}|${(s.cookingJobs ?? []).length}|${(s.smokeBatches ?? []).length}|${countOf(s.backpack, 'shell') + countOf(s.storage, 'shell')}`;
  const importantKeyRef = useRef(importantKey);
  useEffect(() => {
    if (importantKeyRef.current === importantKey) return;
    importantKeyRef.current = importantKey;
    flushSave();
    if (!userId || !cloudReadyRef.current) return;
    const t = setTimeout(() => syncToCloud(true), 300);
    return () => clearTimeout(t);
  }, [importantKey, userId, syncToCloud, flushSave]);

  // During active 1s expeditions (which reset debounce), checkpoint to cloud at most every 30s if changed.
  useEffect(() => {
    if (!userId || !s.observedExpedition) return;
    const timer = window.setInterval(() => {
      syncToCloud(false);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [userId, !!s.observedExpedition, syncToCloud]);

  const isNight = dayPhase(new Date(now)) === 'night';
  const villageBonuses = useMemo(() => computeVillageBonuses(s.village), [s.village]);
  const freshnessInfo = useMemo(
    () => settleFoodSpoilage(s.backpack, s.storage, s.lastFreshnessCheckAt, now),
    [s.backpack, s.storage, s.lastFreshnessCheckAt, now]
  );
  useEffect(() => {
    if (s.lastFreshnessCheckAt == null) {
      setS(p => (p.lastFreshnessCheckAt != null ? p : { ...p, lastFreshnessCheckAt: p.lastTickAt || Date.now() }));
      return;
    }
    if (freshnessInfo.spoiledCount <= 0) return;
    setS(p => {
      const settled = settleFoodSpoilage(p.backpack, p.storage, p.lastFreshnessCheckAt, Date.now());
      if (settled.spoiledCount <= 0) return p;
      toast.warning(`🤢 보관하지 않은 생식량 ${settled.spoiledCount}개가 초록색 곰팡이가 피며 상했습니다!`, {
        id: 'food-spoiled-notice',
        description: '구운 고기나 말린 고기로 가공하지 않은 날고기·생과일은 빠르게 부패합니다.',
      });
      return {
        ...p,
        backpack: settled.backpack,
        storage: settled.storage,
        lastFreshnessCheckAt: settled.nextCheckAt,
      };
    });
  }, [s.lastFreshnessCheckAt, freshnessInfo.spoiledCount, setS]);
  const expeditionLevelInfo = useMemo(
    () =>
      computeExpeditionLevel(
        s.expeditionCount ?? 0,
        (s.expeditionDistanceM ?? 0) + (s.walkSteps ?? 0) * 20
      ),
    [s.expeditionCount, s.expeditionDistanceM, s.walkSteps]
  );
  const reach = reachRadius(s.techs, s.techLevels) + getPlayerReachBonusM(s.classSkills, s.affinityState?.totals?.nature);
  const baseDef = s.base ? BASE_LEVELS[s.base.level] : null;
  const [sanctuaries, setSanctuaries] = useState<LatLng[]>([]);
  const sanctuariesRef = useRef(sanctuaries);
  sanctuariesRef.current = sanctuaries;
  const inSanctuary = sanctuaries.some((c) => distanceM(s.pos, c) <= SANCTUARY_RADIUS_M);
  const inBase = atWorkshop(s);
  const safeZoneCircles = useMemo(
    () => getSafeZoneCircles(s.base, s.outpost, baseDef?.radiusM),
    [s.base, s.outpost, baseDef?.radiusM]
  );
  const safeZoneStatus = useMemo(
    () => isInsideSafeZone(s.pos.lat, s.pos.lng, s.base, s.outpost, baseDef?.radiusM),
    [s.pos.lat, s.pos.lng, s.base, s.outpost, baseDef?.radiusM]
  );
  const weight = stackWeight(s.backpack);
  const baseCapacity = C.baseCarryKg + (s.level - 1) * C.carryPerLevelKg + ((s.base?.level ?? 0) >= 2 ? 10 : 0) + pocketBonusKg(s.techs) + villageBonuses.carryBonusKg;
  const sledMult = s.classSkills?.includes('wooden_sled') ? 1.2 : 1;
  const capacity = pouchCapacity(Math.round(
    (baseCapacity +
      tribeCarryBonusKg(baseCapacity, s.tribe?.count ?? 0, s.tribe?.classId) +
      (s.permanentStats?.carryBonus ?? 0)) *
      sledMult
  ), !!s.mysteriousRelics?.includes('subspace_pouch'));
  const questState: QuestState = { ...s, storedGear: [], stats: { gathered: s.gathered, crafted: s.crafted, kills: s.kills, deposits: s.deposits } };
  const quest = currentQuest(questState);
  const questProgress = quest?.progress(questState) ?? null;
  const canClaimQuest = questReady(questState);

  const gainXp = (p: WorldSave, amount: number): WorldSave => {
    const progress = addExperience(p, amount);
    let nextState: WorldSave = { ...p, ...progress };
    if (progress.level > p.level) {
      toast.success(tRef.current('toast.levelUp', { lv: progress.level }), {
        description: tRef.current('toast.carryCapacity', { kg: C.baseCarryKg + (progress.level - 1) * C.carryPerLevelKg }),
      });
      if (progress.level >= 5 && p.level < 5 && !p.languageLearned) {
        nextState = { ...nextState, languageQuestAccepted: true };
        toast.info('🧙 떠돌이 주술사의 부름!', {
          description: `"${LANGUAGE_QUEST.shamanQuote}" (생존 목표에 등록되었습니다)`,
          duration: 6000,
        });
      }
    }
    return nextState;
  };

  // Only gear worn in an unlocked slot counts.
  const loadout = useMemo(() => resolveLoadout(s.gear, s.equipped, s.level), [s.gear, s.equipped, s.level]);
  const best = useCallback((pick: (g: GearInstance) => number) =>
    [loadout.tool1, loadout.tool2].reduce<GearInstance | null>((b, g) => (g && pick(g) > (b ? pick(b) : 0) ? g : b), null), [loadout]);
  const weapon = loadout.weapon;
  const armor = loadout.armor;

  const rangedInfo = useMemo(() => computeRangedReach(weapon, s.level), [weapon, s.level]);
  const baseVision = (isNight ? C.visionNightM + villageBonuses.nightVisionBonusM : C.visionDayM) + visionBonus(s.techs);
  const visionRaw = Math.max(baseVision, rangedInfo.rangeM ? rangedInfo.rangeM + 12 : baseVision);
  // Arc searchlight clears darkness out to the detector radius while powered.
  const vision = s.activeElectricGadgets?.includes('arc_searchlight') && (s.electricCharge ?? 0) > 0 ? Math.max(visionRaw, DETECTOR_RADIUS_M) : visionRaw;

  const customMobVer = getCustomMobVersion();
  const entities: WorldEntity[] = useMemo(() => generateWorld({
    center: s.pos, radiusM: vision, now, isNight, depleted: s.depleted, terrainZones: s.terrainZones, parkCells: s.parkCells, sanctuaries,
    safeZone: null, safeZones: safeZoneCircles, playerLevel: s.level,
  }), [s.pos, vision, now, isNight, s.depleted, s.terrainZones, s.parkCells, sanctuaries, safeZoneCircles, customMobVer, s.level]);

  // Beasts are no longer blocked or auto-killed around the base on the world map.
  // Defense will occur inside the base village view during siege / invasion events.

  // Stegoron regen + tribe_shelter 2x recovery bonus for crew & pets.
  const regenPct = activePetAbilities(s.pets ?? []).regen ?? 0;
  const shelterMult = villageBonuses.regenSpeedMult;
  useEffect(() => {
    if (regenPct <= 0 && shelterMult <= 1) return;
    const id = window.setInterval(() => setS((p) => {
      const hp = regenPct > 0 ? regenHp(p.hp, maxHpOf(p), regenPct) : p.hp;
      const crew = p.observedExpedition;
      const crewPct = (regenPct > 0 ? regenPct : 0.02) * shelterMult;
      const crewHp = crew ? regenHp(crew.hp, crew.maxHp ?? 100, crewPct) : 0;
      const codexHpBonus = computeCodexProgress(p.codex).petHpBonusPct ?? 0;
      const pets = shelterMult > 1 && p.pets?.length
        ? p.pets.map(pt => {
            const max = Math.round(petStats(pt.level, eraBenefits(p).petGrowthMult * eraBenefits(p).tribeBuff).maxHp * (1 + codexHpBonus / 100));
            return pt.hp < max ? { ...pt, hp: Math.min(max, pt.hp + 2) } : pt;
          })
        : p.pets;
      if (hp === p.hp && (!crew || crewHp === crew.hp) && pets === p.pets) return p;
      return { ...p, hp, pets, observedExpedition: crew ? { ...crew, hp: crewHp } : crew };
    }), REGEN_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [regenPct, shelterMult]);

  // Survival tick: hunger drain, starvation, base regen (wild_vitality level & tribe_shelter boost rest regen).
  useEffect(() => {
    if (!enabled || now - s.lastTickAt < C.tickMs) return;
    const locationRegen = inBase && baseDef ? baseDef.regenPerTick * villageBonuses.regenSpeedMult * eraBenefits(s).restMult : inSanctuary ? SANCTUARY_REGEN_PER_TICK : 0;
    const regen = locationRegen > 0 && s.techs.includes('wild_vitality') ? locationRegen + wildVitalityRegenBonus(techLevel(s.techLevels, 'wild_vitality')) : locationRegen;
    setS((p) => {
      const settled = settleEraYields(p, now);
      return advanceSurvivalVitals(settled, now, regen, maxHpOf(p));
    });
  }, [now, s.lastTickAt, inBase, inSanctuary, baseDef, enabled, setS, s.techs, s.techLevels, villageBonuses.regenSpeedMult, s.eraBuildings]);

  // Auto deposit on entering base. Shell currency stays in the backpack (and is
  // pulled back out of storage) so it can be spent at traders.
  useEffect(() => {
    if (!enabled || !inBase) return;
    // Manual storage only: nothing auto-deposits; only shells are pulled back out of storage.
    const deposit: Stack[] = [];
    const storedShell = s.storage.find((x) => x.itemId === 'shell');
    if (!deposit.length && !storedShell) return;
    if (deposit.length) toast.success(tRef.current('toast.baseDeposit', { items: fmtL(deposit) }));
    setS((p) => {
      const dep: Stack[] = [];
      const shells = [...p.backpack, ...p.storage].filter((x) => x.itemId === 'shell').reduce((n, x) => n + x.count, 0);
      return {
        ...p,
        storage: addStacks(p.storage.filter((x) => x.itemId !== 'shell'), dep),
        backpack: addStacks(p.backpack.filter(x => x.itemId !== 'shell' && !dep.some(d => d.itemId === x.itemId)), shells ? [{ itemId: 'shell', count: shells }] : []),
        deposits: p.deposits + (dep.length ? 1 : 0),
      };
    });
  }, [inBase, s.backpack, s.storage, enabled, setS]);

  const learn = (p: WorldSave, techs: TechDef[]): WorldSave => {
    techs.forEach((t) => toast.success(`깨달음: ${t.name}`, { description: t.desc }));
    return techs.length ? { ...p, techs: [...p.techs, ...techs.map((t) => t.id)] } : p;
  };

  const lastMoveAt = useRef(0);
  const moveTo = useCallback((pos: LatLng) => {
    const now = Date.now();
    const prevAt = lastMoveAt.current;
    lastMoveAt.current = now;
    setS((p) => {
      const last = p.explored[p.explored.length - 1];
      const explored = !last || distanceM(last, pos) >= EXPLORE_STEP_M ? [...p.explored, pos].slice(-MAX_EXPLORED) : p.explored;
      const grew = explored !== p.explored;
      // Reward walking counts new steps taken within speed limit (unlocked by Engineer vehicles & Engineering Affinity).
      const speedLimit = getPlayerSpeedLimitKmh(p.classSkills, p.affinityState?.totals?.engineering);
      const walkLimit = Math.max(speedLimit, walkLimitKmh(activePetAbilities(p.pets ?? []), MAX_WALK_KMH));
      const stepDistM = distanceM(p.pos, pos);
      const walking = grew && prevAt > 0 && isWalkingPace(stepDistM, now - prevAt, walkLimit);
      const perks = getAffinityPerks(p.affinityState?.totals);
      const eggPerkMult = 1 + (perks.hatchDiscountPct / 100);
      const eggDistMult = (p.classSkills?.includes('straw_sandals') ? 1.25 : 1) * eggPerkMult;

      let nextAff = p.affinityState ?? defaultAffinityState();
      if (walking) {
        let walkAcc = (nextAff.walkAccumulatorM ?? 0) + stepDistM;
        let dayWalkAcc = (nextAff.dayWalkAccumulatorM ?? 0) + (dayPhase(new Date(now)) !== 'night' ? stepDistM : 0);
        let tribeWalkAcc = (nextAff.tribeWalkAccumulatorM ?? 0) + ((p.tribe?.count ?? 0) > 0 ? stepDistM : 0);

        if (walkAcc >= 100) {
          const cycles = Math.floor(walkAcc / 100);
          walkAcc -= cycles * 100;
          nextAff = applyEnergyGain(nextAff, { energy: 'wind', amount: 2 * cycles, reason: 'walk' }, now).next;
        }
        if (dayWalkAcc >= 100) {
          const cycles = Math.floor(dayWalkAcc / 100);
          dayWalkAcc -= cycles * 100;
          nextAff = applyEnergyGain(nextAff, { energy: 'sun', amount: 1 * cycles, reason: 'walk_sun' }, now).next;
        }
        if (tribeWalkAcc >= 100) {
          const cycles = Math.floor(tribeWalkAcc / 100);
          tribeWalkAcc -= cycles * 100;
          nextAff = applyEnergyGain(nextAff, { energy: 'bond', amount: 2 * cycles, reason: 'walk_bond' }, now).next;
        }
        nextAff.walkAccumulatorM = walkAcc;
        nextAff.dayWalkAccumulatorM = dayWalkAcc;
        nextAff.tribeWalkAccumulatorM = tribeWalkAcc;
      }
      let electric: Partial<WorldSave> = {};
      if (walking && p.mysteriousRelics?.includes('dynamo_cell')) {
        const w = walkCharge(p.electricCharge ?? 0, p.electricWalkAccM ?? 0, stepDistM);
        electric = { electricCharge: w.charge, electricWalkAccM: w.accM };
      }

      if (options.indoor && prevAt > 0 && isPocketMovement(stepDistM, now - prevAt)) {
        outdoorMovingRef.current = now + 10_000;
        setMovingUntil(now + 10_000);
      } else if (options.indoor && prevAt > 0) {
        outdoorMovingRef.current = 0;
        setMovingUntil(0);
      }
      const anchor = p.starterCampPending && p.base && !p.observedExpedition;
      return {
        ...p,
        pos,
        base: anchor ? { ...p.base, ...pos } : p.base,
        starterCampPending: anchor ? false : p.starterCampPending,
        explored,
        exploredTotal: (p.exploredTotal ?? p.explored.length) + (grew ? 1 : 0),
        walkSteps: (p.walkSteps ?? 0) + (walking ? 1 : 0),
        affinityState: nextAff,
        ...electric,
        dinoEggs:
          walking && p.dinoEggs?.length
            ? advanceEggs(p.dinoEggs, stepDistM * eggDistMult, now - prevAt, walkLimit)
            : p.dinoEggs,
      };
    });
  }, [setS, options.indoor]);

  const appendLog = (p: WorldSave, text: string, at: number): ExpeditionLog[] => [...(p.expeditionLogs ?? []), { at, text }].slice(-20);

  const gainEnergy = useCallback((energy: SubEnergyId, amount: number, options?: { reason?: string; silent?: boolean }) => {
    setS(p => {
      const { next, granted } = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
        energy,
        amount,
        reason: options?.reason,
        silent: options?.silent,
      }, Date.now());
      if (!granted || next === p.affinityState) return p;
      return {
        ...p,
        affinityState: next,
      };
    });
  }, [setS]);
  const selectTribeClass = useCallback((classId: TribeClassId) => {
    setS(p => ({
      ...p,
      tribe: { count: 0, trainLevel: 0, ...p.tribe, classId },
      observedExpedition: p.observedExpedition?.mercenary ? { ...p.observedExpedition, tribeClass: classId } : p.observedExpedition,
    }));
  }, [setS]);
  const dispatchObserved = useCallback((destination: LatLng, focus: ExpeditionFocus = 'materials', classId?: TribeClassId) => {
    const p = ref.current;
    const now = Date.now();
    const todayKey = getTodayKey(now);
    const hasTribe = (p.tribe?.count ?? 0) > 0 && !tribeInjured(p.tribe, now);
    if (!p.base || p.observedExpedition || (enabledRef.current && !atMainBase(p) && !hasTribe)) return false;
    const raw = startObservedExpedition(p.base, destination, now, focus);
    if (!raw) { toast.warning('거점에서 10~1,500m 이내 목표를 선택하세요'); return false; }
    const tribeReady = (p.tribe?.count ?? 0) > 0 && !tribeInjured(p.tribe, now);
    const merc = tribeReady && mercActive(p.mercenary, now) ? p.mercenary?.name : undefined;
    const hasAmbacho = merc === '암바초' || (p.tribe?.classCounts?.gatherer ?? 0) > 0;

    const chosenClass: TribeClassId = classId ?? (hasAmbacho ? 'gatherer' : (p.tribe?.classId ?? DEFAULT_TRIBE_CLASS));
    const cls = getTribeClass(chosenClass);
    const ratio = tribeRatio(p.tribe) * eraBenefits(p).tribeBuff;
    const members = Math.max(1, p.tribe?.count ?? 1);
    const maxHp = Math.max(1, Math.round(maxHpOf(p) * ratio * members * cls.hpMult));
    const crew = merc ? { ...raw, mercenary: merc, tribeClass: chosenClass, statMult: ratio, members, maxHp, hp: maxHp } : { ...raw, tribeClass: chosenClass };
    setS({
      ...p,
      starterCampPending: false,
      expeditionCount: (p.expeditionCount ?? 0) + 1,
      tribe: p.tribe ? { ...p.tribe, classId: chosenClass } : p.tribe,
      observedExpedition: crew,
      expeditionLogs: appendLog(p, `${merc ? `${cls.icon} ${cls.name}(${merc})` : '원정'} 출발 · 목표: ${FOCUS_LABEL[focus]}`, now),
    });
    return true;
  }, [setS]);
  const toggleExpeditionAuto = useCallback((destination: LatLng, focus: ExpeditionFocus = 'materials') => {
    const p = ref.current;
    if (p.expeditionAuto) { setS({ ...p, expeditionAuto: false }); return; }
    const now = Date.now();
    const todayKey = getTodayKey(now);
    const usedRuns = p.expeditionAutoDay === todayKey ? (p.expeditionAutoRunsToday ?? 0) : 0;
    if (usedRuns >= DAILY_EXPEDITION_AUTO_RUNS_LIMIT) {
      toast.warning(`오늘의 자동 원정 사냥(${DAILY_EXPEDITION_AUTO_RUNS_LIMIT}/${DAILY_EXPEDITION_AUTO_RUNS_LIMIT}회)을 모두 완료했습니다.`, {
        id: 'expedition-auto-limit',
        description: '내일 자정(00:00)에 다시 충전됩니다. (유저가 직접 보내는 수동 원정대 파견은 무제한 가능!)',
      });
      return;
    }
    if (p.observedExpedition) { setS({ ...p, expeditionAuto: true, expeditionAutoDay: todayKey, expeditionAutoRunsToday: usedRuns }); return; }
    if (dispatchObserved(destination, focus)) setS(prev => ({ ...prev, expeditionAuto: true, expeditionAutoDay: todayKey, expeditionAutoRunsToday: usedRuns }));
  }, [dispatchObserved, setS]);
  const payCost = (p: WorldSave, cost: Stack[]) => {
    // Storage first, then storedGear, then backpack, then unequipped gear (mixed sources allowed).
    let storage = p.storage;
    let backpack = p.backpack;
    let gear = p.gear ?? [];
    let storedGear = p.storedGear ?? [];
    const equippedUids = new Set(Object.values(p.equipped ?? {}).filter(Boolean));

    for (const c of cost) {
      let needed = c.count;

      // 1. Storage stack
      const inStore = storage.find(x => x.itemId === c.itemId)?.count ?? 0;
      if (inStore > 0) {
        const take = Math.min(inStore, needed);
        storage = removeStacks(storage, [{ itemId: c.itemId, count: take }]) ?? storage;
        needed -= take;
      }

      // 2. Base storage equipment / tools (storedGear)
      if (needed > 0 && storedGear.length > 0) {
        const matchingStored = storedGear.filter(g => g.itemId === c.itemId);
        const take = Math.min(matchingStored.length, needed);
        if (take > 0) {
          const uidsToRemove = new Set(matchingStored.slice(0, take).map(g => g.uid));
          storedGear = storedGear.filter(g => !uidsToRemove.has(g.uid));
          needed -= take;
        }
      }

      // 3. Backpack stack
      if (needed > 0) {
        const inBag = backpack.find(x => x.itemId === c.itemId)?.count ?? 0;
        if (inBag > 0) {
          const take = Math.min(inBag, needed);
          backpack = removeStacks(backpack, [{ itemId: c.itemId, count: take }]) ?? backpack;
          needed -= take;
        }
      }

      // 4. Unequipped carried equipment / tools in backpack (gear)
      if (needed > 0 && gear.length > 0) {
        const matchingGear = gear.filter(g => g.itemId === c.itemId && !equippedUids.has(g.uid));
        const take = Math.min(matchingGear.length, needed);
        if (take > 0) {
          const uidsToRemove = new Set(matchingGear.slice(0, take).map(g => g.uid));
          gear = gear.filter(g => !uidsToRemove.has(g.uid));
          needed -= take;
        }
      }

      if (needed > 0) return null;
    }

    return { storage, backpack, gear, storedGear };
  };
  const hireMerc = useCallback((classId?: TribeClassId) => {
    const p = ref.current; const now = Date.now();
    if (!p.base) { toast.warning(tRef.current('toast.needBaseForTribe')); return false; }
    const count = p.tribe?.count ?? 0;
    const maxTribe = 10 + eraBenefits(p).tribeBonus;
    const cost = count < maxTribe ? tribeHireCost(Math.min(count, 9)) : null;
    if (!cost) { toast.info(`부족민이 가득 찼어요 (${maxTribe}/${maxTribe})`); return false; }
    const paid = payCost(p, cost);
    if (!paid) { toast.warning(tRef.current('toast.notEnoughMats', { cost: fmtL(cost) })); return false; }
    const chosenClass = classId ?? 'tank';
    const cls = getTribeClass(chosenClass);
    const m = p.mercenary && mercActive(p.mercenary, now) ? p.mercenary : { ...hireMercenary(now), classId: chosenClass, until: now + 3650 * 86400000 };
    const prevCounts = p.tribe?.classCounts ?? {};
    setS({
      ...p,
      ...paid,
      mercenary: m,
      tribe: {
        trainLevel: 0,
        ...p.tribe,
        count: count + 1,
        classId: p.tribe?.classId ?? chosenClass,
        classCounts: { ...prevCounts, [chosenClass]: (prevCounts[chosenClass] ?? 0) + 1 },
        upkeepAt: p.tribe?.upkeepAt ?? now,
      },
      expeditionLogs: appendLog(p, `${cls.icon} ${cls.name} 영입 · ${count + 1}/${maxTribe}명`, now),
    });
    setTimeout(flushSave, 0);
    toast.success(`${cls.icon} ${cls.name} 영입 완료! (총 ${count + 1}명)`);
    return true;
  }, [setS, flushSave]);
  const dismissTribe = useCallback((classId?: TribeClassId) => {
    const p = ref.current;
    // Safety Guard 1: Block dismissal while an expedition is active
    if (p.observedExpedition || p.expedition) {
      toast.warning(tRef.current('merc.dismissExpeditionBlocked'));
      return false;
    }
    const count = p.tribe?.count ?? 0;
    if (count <= 1) {
      toast.warning(tRef.current('merc.dismissMinOne'));
      return false;
    }
    const targetClass = classId ?? p.tribe?.classId ?? 'tank';
    const prevCounts = p.tribe?.classCounts ?? {};
    const curClassCount = prevCounts[targetClass] ?? 0;
    const finalClass = curClassCount > 0 ? targetClass : (Object.keys(prevCounts).find(k => (prevCounts[k as TribeClassId] ?? 0) > 0) as TribeClassId ?? 'tank');
    const nextClassCounts: Partial<Record<TribeClassId, number>> = {
      ...prevCounts,
      [finalClass]: Math.max(0, (prevCounts[finalClass] ?? 1) - 1),
    };
    const nextCount = Math.max(1, count - 1);
    const maxTribe = 10;
    // Refresh active representative classId if the dismissed class dropped to 0
    const nextActiveClass: TribeClassId =
      (nextClassCounts[p.tribe?.classId ?? finalClass] ?? 0) > 0
        ? (p.tribe?.classId ?? finalClass)
        : ((Object.keys(nextClassCounts).find(k => (nextClassCounts[k as TribeClassId] ?? 0) > 0) as TribeClassId) ?? 'gatherer');

    setS({
      ...p,
      tribe: {
        ...p.tribe,
        count: nextCount,
        classId: nextActiveClass,
        classCounts: nextClassCounts,
      },
      mercenary: p.mercenary ? { ...p.mercenary, classId: nextActiveClass } : p.mercenary,
      expeditionLogs: appendLog(p, `${getTribeClass(finalClass).icon} ${getTribeClass(finalClass).name} 방출 · ${nextCount}/${maxTribe}명`, Date.now()),
    });
    setTimeout(flushSave, 0);

    const cls = getTribeClass(finalClass);
    toast.success(tRef.current('merc.dismissSuccess', { name: `${cls.icon} ${cls.name}`, cur: nextCount, max: maxTribe }));
    return true;
  }, [setS, flushSave]);
  const trainTribe = useCallback(() => {
    const p = ref.current; const t = p.tribe;
    if (!t?.count) { toast.warning('먼저 부족민을 영입하세요'); return false; }
    const cost = tribeTrainCost(t.trainLevel);
    if (!cost) { toast.info('훈련이 최고 단계예요'); return false; }
    const paid = payCost(p, cost);
    if (!paid) { toast.warning(tRef.current('toast.notEnoughMats', { cost: fmtL(cost) })); return false; }
    setS({ ...p, ...paid, tribe: { ...t, trainLevel: t.trainLevel + 1 } });
    toast.success(`부족민 훈련 ${t.trainLevel + 1}단계 완료!`);
    return true;
  }, [setS]);
  const treatTribe = useCallback(() => {
    const p = ref.current;
    if (!tribeInjured(p.tribe, Date.now())) return false;
    const paid = payCost(p, TRIBE_TREAT_COST);
    if (!paid) { toast.warning('약초 2개와 샘물 1개가 필요해요'); return false; }
    setS({ ...p, ...paid, tribe: { ...p.tribe!, injuredUntil: undefined } });
    toast.success('응급 치료 완료! 부족민이 다시 일어났어요');
    return true;
  }, [setS]);
  const lastStarveWarnRef = useRef<number>(0);
  // Hourly food upkeep for residents (tribe, dinos, tamed pets).
  // Daily rate: 1~2 items per resident per day.
  // Any edible food in storage (cooked meat, jerky, dried fruit, dishes) satisfies hunger.
  useEffect(() => {
    const p = ref.current;
    const t = p.tribe;
    const now = Date.now();
    const residents = (t?.count ?? 0) + (p.pets?.length ?? 0) + (p.companions?.length ?? 0);
    if (!residents || !p.base) return;

    // Immediately resolve hunger if storage now contains any edible food!
    const hasFood = hasEdibleFoodInStorage(p.storage) || eraBenefits(p).yields.food > 0;
    if (t?.starving && hasFood) {
      setS(q => ({
        ...q,
        tribe: { count: 0, trainLevel: 0, ...q.tribe, starving: false },
      }));
      toast.success('🍖 창고 식량을 섭취하여 부족민과 펫의 굶주림이 해소되었어요! (원기 회복)');
      return;
    }

    const since = t?.upkeepAt ?? now;
    const hours = Math.floor((now - since) / UPKEEP_MS);
    if (hours < 1) {
      if (!t?.upkeepAt) {
        setS(q => ({ ...q, tribe: { count: 0, trainLevel: 0, ...q.tribe, upkeepAt: now } }));
      }
      return;
    }

    const r = settleUpkeep(
      p.storage,
      upkeepDemand(t?.count ?? 0, p.pets?.length ?? 0, p.companions?.length ?? 0),
      hours
    );

    const wasStarving = !!t?.starving;
    const isNowStarving = r.starving;

    setS(q => ({
      ...q,
      storage: r.storage,
      tribe: {
        count: 0,
        trainLevel: 0,
        ...q.tribe,
        upkeepAt: since + hours * UPKEEP_MS,
        starving: isNowStarving,
      },
    }));

    if (wasStarving && !isNowStarving) {
      toast.success('🍖 창고 식량을 섭취하여 부족민과 펫의 굶주림이 해소되었어요! (원기 회복)');
    } else if (isNowStarving && (!wasStarving || now - lastStarveWarnRef.current > 30 * 60 * 1000)) {
      lastStarveWarnRef.current = now;
      toast.warning('⚠️ 창고 식량이 부족해 부족민과 펫이 굶주려요 (회복 중단·효율 감소)');
    }
  }, [now, setS]);
  const [crewNearby, setCrewNearby] = useState<WorldEntity[]>([]);
  const setCrewManual = useCallback((on: boolean) => setS(p => p.observedExpedition ? { ...p, expeditionAuto: on ? false : p.expeditionAuto, observedExpedition: { ...p.observedExpedition, manual: on, target: undefined, damage: 0 } } : p), [setS]);
  const steerCrew = useCallback((x: number, y: number) => setS(p => p.observedExpedition ? { ...p, expeditionAuto: false, observedExpedition: steerExpedition(p.observedExpedition, x, y) } : p), [setS]);
  const commandCrew = useCallback((target: WorldEntity) => {
    const crew = ref.current.observedExpedition;
    if (!crew?.manual) return false;
    if (!pickManualTarget(crew, [target], target.kind === 'creature' ? 'attack' : 'gather')) { toast.warning(target.kind === 'creature' ? '이 상대는 공격할 수 없어요' : '이 자원은 아직 채집할 수 없어요'); return false; }
    setS(p => p.observedExpedition ? { ...p, observedExpedition: { ...p.observedExpedition, target, damage: 0 } } : p);
    return true;
  }, [setS]);
  const crewAct = useCallback((kind: 'attack' | 'gather') => {
    const crew = ref.current.observedExpedition; if (!crew) return;
    const list = crewNearby.filter(c => kind === 'attack' ? c.kind === 'creature' : c.kind === 'node')
      .sort((a, b) => distanceM(crew.pos, a) - distanceM(crew.pos, b));
    const target = list.find(t => pickManualTarget(crew, [t], kind));
    if (!target) { toast.warning(kind === 'attack' ? '근처에 공격할 맹수가 없어요' : '근처에 채집할 자원이 없어요'); return; }
    setS(p => p.observedExpedition ? { ...p, observedExpedition: { ...p.observedExpedition, manual: true, target, damage: 0 } } : p);
  }, [crewNearby, setS]);
  const healCrew = useCallback(() => {
    const p = ref.current; const crew = p.observedExpedition; if (!crew) return;
    const max = crew.maxHp ?? 100;
    if (crew.hp >= max) { toast('체력이 이미 가득해요'); return; }
    const id = CREW_HEAL_FOODS.find(f => (p.storage.find(x => x.itemId === f)?.count ?? 0) > 0);
    if (!id) { toast.warning('창고에 고기나 과일이 없어요'); return; }
    const storage = removeStacks(p.storage, [{ itemId: id, count: 1 }]); if (!storage) return;
    const gain = crewHealGain(id, max);
    setS({ ...p, storage, observedExpedition: { ...crew, hp: Math.min(max, crew.hp + gain) } });
    toast.success(`창고의 ${ITEMS[id]?.name ?? id} 1개로 원정 체력 +${gain}`);
  }, [setS]);
  const toggleEscort = useCallback(() => {
    const p = ref.current;
    if (!p.tribe?.count) { toast.warning('먼저 부족민을 영입하세요'); return; }
    const on = !p.tribe.escort;
    setS({ ...p, tribe: { ...p.tribe, escort: on } });
    toast(on ? '부족민이 함께 걸어요 · 채집 속도 +30%, 맹수 기습 방어' : '동행을 멈추고 거점에 남겨 두었어요');
  }, [setS]);
  const grantTutorialBranches = useCallback(() => {
    const p = ref.current;
    const branchesInPack = countOf(p.backpack, 'branch');
    const branchesInStorage = countOf(p.storage, 'branch');
    if (branchesInPack + branchesInStorage >= 25) return;
    const needed = Math.max(1, 25 - (branchesInPack + branchesInStorage));
    setS({
      ...p,
      backpack: addStacks(p.backpack, [
        { itemId: 'branch', count: needed },
        { itemId: 'log', count: 12 },
        { itemId: 'flint', count: 10 },
      ]),
      lastTickAt: Date.now(),
    });
    toast.success(`🌿 건설 지원: 나뭇가지 ${needed}개와 목재/부싯돌이 보급되었습니다!`);
  }, [setS]);

  const pickTutorialBranch = useCallback(() => {
    setS(p => ({
      ...p,
      backpack: addStacks(p.backpack, [{ itemId: 'branch', count: 1 }]),
      lastTickAt: Date.now(),
    }));
  }, [setS]);

  const recruitAmbacho = useCallback(() => {
    const p = ref.current;
    if (p.tribe?.count && (p.tribe.classCounts?.gatherer ?? 0) > 0) return;
    const now = Date.now();
    const prevCounts = p.tribe?.classCounts ?? {};
    const curCount = p.tribe?.count ?? 0;
    const m = {
      name: '암바초',
      hiredAt: now,
      until: now + 3650 * 86400000,
      classId: 'gatherer' as TribeClassId,
    };
    setS({
      ...p,
      mercenary: m,
      tribe: {
        trainLevel: 0,
        ...p.tribe,
        count: Math.max(1, curCount + 1),
        classId: 'gatherer',
        classCounts: { ...prevCounts, gatherer: (prevCounts.gatherer ?? 0) + 1 },
        upkeepAt: p.tribe?.upkeepAt ?? now,
      },
      lastTickAt: now,
    });
    toast.success('🎒 든든한 파밍 부족민 「암바초」가 부족에 영구 합류했습니다!', {
      description: '거점 주변의 나무·광석을 대신 채집하고 창고로 운반합니다.',
    });
  }, [setS]);

  const updateTutorialState = useCallback((step: string, completed?: boolean) => {
    setS(p => {
      const isReset = step === 'phase1_meet' && !completed;
      let nextMerc = p.mercenary;
      let nextTribe = p.tribe;
      if (isReset) {
        nextMerc = null;
        if (p.tribe) {
          const nextCounts = { ...p.tribe.classCounts };
          delete nextCounts.gatherer;
          const nextCount = Math.max(0, (p.tribe.count ?? 1) - 1);
          nextTribe = nextCount > 0 ? { ...p.tribe, count: nextCount, classCounts: nextCounts } : undefined;
        }
      }
      return {
        ...p,
        mercenary: nextMerc,
        tribe: nextTribe,
        observedExpedition: isReset ? null : p.observedExpedition,
        expeditionAuto: isReset ? false : p.expeditionAuto,
        tutorialStep: step,
        tutorialCompleted: completed ?? p.tutorialCompleted ?? false,
        shamanMet: completed ? true : p.shamanMet,
        lastTickAt: Date.now(),
      };
    });
  }, [setS]);

  const meetShaman = useCallback(() => {
    setS(p => ({
      ...p,
      shamanMet: true,
      tutorialCompleted: true,
      tutorialStep: 'completed',
      lastTickAt: Date.now(),
    }));
    setTimeout(flushSave, 0);
  }, [setS, flushSave]);
  const rallyExpedition = useCallback(() => {
    const p = ref.current; const crew = p.observedExpedition; const at = Date.now();
    if (!crew || at < crew.moraleReadyAt) return;
    setS({ ...p, observedExpedition: { ...crew, moraleUntil: at + 30_000, moraleReadyAt: at + 60_000 }, expeditionLogs: appendLog(p, '사기 진작! 30초 공격력·채집 속도 상승', at) });
  }, [setS]);
  const recallExpedition = useCallback(() => {
    const p = ref.current; if (!p.observedExpedition) return;
    setS({ ...p, expeditionAuto: false, observedExpedition: null, expeditionLogs: appendLog(p, '즉시 귀환 완료 · 원정대 안전 복귀', Date.now()) });
  }, [setS]);

  useEffect(() => {
    if (!s.observedExpedition) return;
    const timer = window.setInterval(() => {
      const p = ref.current; const crew = p.observedExpedition;
      if (!crew) return;
      const at = Date.now();
      const outdoors = enabledRef.current && at < outdoorMovingRef.current && distanceM(p.pos, crew.pos) <= 40;
      const nearby = generateWorld({ center: crew.pos, radiusM: crew.manual ? MANUAL_PICK_M : 30, now: at, isNight: dayPhase(new Date(at)) === 'night', depleted: p.depleted, terrainZones: p.terrainZones, parkCells: p.parkCells, playerLevel: p.level });
      if (crew.manual) {
        setCrewNearby(prev => {
          if (prev.length === nearby.length && prev.every((item, i) => item.id === nearby[i]?.id)) {
            return prev;
          }
          return nearby;
        });
      }
      const todayKey = getTodayKey(at);
      let autoSecToday = p.expeditionAutoDay === todayKey ? (p.expeditionAutoSecToday ?? 0) : 0;
      let autoRunsToday = p.expeditionAutoDay === todayKey ? (p.expeditionAutoRunsToday ?? 0) : 0;
      let nextAuto = !!p.expeditionAuto;
      if (nextAuto) {
        autoSecToday += 1;
        if (autoRunsToday >= DAILY_EXPEDITION_AUTO_RUNS_LIMIT) {
          nextAuto = false;
        }
      }
      const canRepeatAuto = nextAuto && (autoRunsToday + 1 < DAILY_EXPEDITION_AUTO_RUNS_LIMIT);
      const result = advanceExpedition(crew, nearby, at, outdoors, canRepeatAuto, Math.random, p.damage);
      result.rewards = scaledEraLoot(p, result.rewards);
      if (nextAuto && result.autoCycleCompleted) {
        autoRunsToday += 1;
      } else if (nextAuto && result.finished && !result.crew.downed) {
        autoRunsToday += 1;
        nextAuto = false;
        toast.success(`🏕️ 오늘의 자동 원정 사냥(${autoRunsToday}/${DAILY_EXPEDITION_AUTO_RUNS_LIMIT}회)을 모두 마치고 거점에 복귀했습니다!`, {
          id: 'expedition-auto-done',
          description: '직접 목표를 찍어 보내는 수동 원정대 파견은 횟수 제한 없이 계속 가능합니다.',
        });
      }
      const stepDist = Math.round(distanceM(crew.pos, result.crew.pos));
      const nextDistM = (p.expeditionDistanceM ?? 0) + stepDist;
      const expLv = computeExpeditionLevel(p.expeditionCount ?? 0, nextDistM + (p.walkSteps ?? 0) * 20).level;
      const nextPins = detectExpeditionPins(result.crew.pos, nearby, p.depleted, at, expLv, p.discoveredPins ?? []);
      let next: WorldSave = {
        ...p,
        expeditionAuto: nextAuto,
        expeditionAutoDay: todayKey,
        expeditionAutoSecToday: autoSecToday,
        expeditionAutoRunsToday: autoRunsToday,
        expeditionDistanceM: nextDistM,
        discoveredPins: nextPins,
        observedExpedition: result.finished ? null : result.crew,
      };
      if (result.crew.downed && p.tribe) { next.tribe = { ...p.tribe, injuredUntil: at + TRIBE_INJURY_MS }; next.expeditionAuto = false; result.rewards = result.rewards.slice(0, Math.ceil(result.rewards.length / 2)); }
      if (result.crew.target?.kind === 'creature') next.damage = { ...p.damage, [result.crew.target.id]: result.crew.damage };
      if (result.completed) {
        const e = result.completed;
        const gathered = { ...p.gathered };
        for (const item of result.rewards) gathered[item.itemId] = (gathered[item.itemId] ?? 0) + item.count;
        const rawXp = e.kind === 'node' ? nodeDef(e.type).xp : creatureDef(e.type).xp;
        const tribeXp = Math.max(1, Math.round(rawXp * TRIBE_XP_RATIO));
        next = { ...next, storage: addStacks(p.storage, result.rewards), gathered, depleted: { ...p.depleted, [e.id]: at }, kills: p.kills + (e.kind === 'creature' ? 1 : 0), ...addExperience(p, tribeXp) };
        next.damage = { ...next.damage };
        delete next.damage[e.id];
        const learned = checkInspiration(gathered, next.techs);
        next.techs = [...next.techs, ...learned.map(t => t.id)];
      }
      if (result.text) next.expeditionLogs = appendLog(p, result.text + (result.rewards.length ? ` · 창고: ${fmt(result.rewards)}` : ''), at);
      setS(next);
      // Flush save immediately on milestone events (node/mob completion, finish, downed, rewards)
      if (result.completed || result.finished || result.crew.downed || result.rewards.length > 0) {
        setTimeout(flushSave, 0);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [!!s.observedExpedition, setS, flushSave]);

  useEffect(() => {
    if (!pocketMode) return;
    const timer = window.setInterval(() => {
      if (!enabledRef.current || Date.now() >= outdoorMovingRef.current) return;
      const p = ref.current; const at = Date.now();
      const target = generateWorld({ center: p.pos, radiusM: EXPEDITION_RADIUS_M, now: at, isNight: false, depleted: p.depleted, terrainZones: p.terrainZones, playerLevel: p.level }).find(e => e.kind === 'node' && nodeDef(e.type).requires.tier <= 1);
      if (!target) return;
      const cap = C.baseCarryKg + (p.level - 1) * C.carryPerLevelKg + ((p.base?.level ?? 0) >= 2 ? 10 : 0) + pocketBonusKg(p.techs);
      const { fit } = splitByCapacity(expeditionLoot(target, true), cap - stackWeight(p.backpack));
      if (!fit.length) return;
      const gathered = { ...p.gathered };
      for (const item of fit) gathered[item.itemId] = (gathered[item.itemId] ?? 0) + item.count;
      const learned = checkInspiration(gathered, p.techs);
      const rawXp = target.kind === 'node' ? nodeDef(target.type).xp : 0;
      const pocketXp = Math.max(1, Math.round(rawXp * TRIBE_XP_RATIO));
      setS({ ...p, backpack: addStacks(p.backpack, fit), packedItems: [...new Set([...(p.packedItems ?? []), ...fit.map(x => x.itemId)])], gathered, techs: [...p.techs, ...learned.map(t => t.id)], depleted: { ...p.depleted, [target.id]: at }, ...addExperience(p, pocketXp), expeditionLogs: appendLog(p, `포켓 자동채집 · 배낭: ${fmt(fit)}`, at) });
    }, 2000);
    return () => window.clearInterval(timer);
  }, [pocketMode, setS]);

  /** First sample wins so a cell's resource mix never flips after being seen. */
  const recordTerrainZone = useCallback((cell: string, zone: TerrainZone) => {
    setS((p) => (p.terrainZones[cell] ? p : { ...p, terrainZones: { ...p.terrainZones, [cell]: zone } }));
  }, [setS]);

  const recordPark = useCallback((cell: string, park: boolean) => {
    setS((p) => (cell in (p.parkCells ?? {}) ? p : { ...p, parkCells: { ...(p.parkCells ?? {}), [cell]: park } }));
  }, [setS]);

  /** Use a landmark within the interaction radius. Returns the shaman's words, if any. */
  const visitLandmark = useCallback((l: Landmark): string | null => {
    const p = ref.current;
    if (!enabledRef.current) { toast.warning(tRef.current('toast.waitGps')); return null; }
    const r = reachRadius(p.techs, p.techLevels) + getPlayerReachBonusM(p.classSkills);
    if (distanceM(p.pos, l) > r) { toast.warning(tRef.current('toast.moveCloserM', { m: r })); return null; }
    const now = Date.now();
    const check = canClaimLandmark(p.landmarkClaims, l.id, now);
    const info = LANDMARK_INFO[l.kind];
    const tip = SHAMAN_TIPS[Math.floor(Math.random() * SHAMAN_TIPS.length)];
    const rumor = Math.random() < 0.5 ? SHAMAN_RUMORS[Math.floor(Math.random() * SHAMAN_RUMORS.length)] : null;
    if (!check.ok) {
      const fail = check as Extract<typeof check, { ok: false }>;
      const msg = fail.reason === 'cooldown' ? `${Math.ceil((fail.waitMs ?? 0) / 60_000)}분 뒤에 다시 오세요` : fail.reason === 'daily' ? '이곳은 오늘 더 내어줄 것이 없습니다 (하루 3회)' : '오늘의 랜드마크 보상을 모두 받았습니다';
      if (l.kind === 'shaman') return `${tip}\n(${msg})`;
      toast(`${info.name}: ${msg}`);
      return null;
    }
    let next: WorldSave = { ...p, landmarkClaims: recordLandmarkClaim(p.landmarkClaims, l.id, now) };
    if (l.kind === 'shaman') {
      next = gainXp(next, SHAMAN_BLESS_XP);
      setS(next);
      toast.success(`샤먼의 축복 · 경험치 +${SHAMAN_BLESS_XP}`);
      return rumor ? `${tip}\n\n풍문: ${rumor}` : tip;
    }
    const got = landmarkReward(l.kind, Math.random());
    if (stackWeight(got) > capacity - stackWeight(p.backpack)) { toast.warning(tRef.current('toast.bagTooHeavy')); return null; }
    setS({ ...next, backpack: addStacks(p.backpack, got) });
    toast.success(`${info.name}: ${fmt(got)}`);
    return null;
  }, [capacity]);

  /** Shared GPS/range gate for sanctuary actions. */
  const shrineGate = (sh: Shrine): WorldSave | null => {
    const p = ref.current;
    if (!enabledRef.current) { toast.warning(tRef.current('toast.waitGps')); return null; }
    const r = reachRadius(p.techs, p.techLevels) + getPlayerReachBonusM(p.classSkills);
    if (distanceM(p.pos, sh) > r) { toast.warning(tRef.current('toast.moveCloserM', { m: r })); return null; }
    return p;
  };

  /** Awaken a sanctuary into the player's network. Returns Melchizedek's words. */
  const awakenShrine = useCallback((sh: Shrine): string | null => {
    const p = shrineGate(sh); if (!p) return null;
    const res = discoverShrine(p.shrines ?? emptyShrineState(), sh.id);
    if (!res) return null;
    setS({ ...p, shrines: res.state });
    toast.success(`${sh.name} 각성 · 신성력 +${res.gained}`);
    return res.first ? MELCHIZEDEK_FIRST : MELCHIZEDEK_LINK;
  }, []);

  const shrineRite = useCallback((sh: Shrine, riteId: string): boolean => {
    const p = shrineGate(sh); if (!p) return false;
    const st = p.shrines ?? emptyShrineState();
    if (!st.found.includes(sh.id)) { toast.warning('먼저 성소를 깨우세요'); return false; }
    const rite = RITES.find((r) => r.id === riteId); if (!rite) return false;
    const left = removeStacks(p.backpack, rite.cost);
    if (!left) { toast.error('제물이 부족합니다'); return false; }
    const isGoldSilver = rite.cost.some(c => c.itemId === 'gold_ore' || c.itemId === 'silver_ore');
    const aff = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
      energy: isGoldSilver ? 'sun' : 'blessing',
      amount: isGoldSilver ? 10 : 5,
      reason: isGoldSilver ? 'gold_silver_offering' : 'shrine_rite',
    }).next;
    setS({ ...p, backpack: rite.reward ? addStacks(left, rite.reward) : left, shrines: performRite(st, rite), affinityState: aff });
    toast.success(`${rite.name} · 신성력 +${rite.sacred}${rite.reward ? ` · ${fmt(rite.reward)}` : ''}`);
    return true;
  }, []);

  const shrineBless = useCallback((sh: Shrine): boolean => {
    const p = shrineGate(sh); if (!p) return false;
    const st = p.shrines ?? emptyShrineState();
    if (!st.found.includes(sh.id)) { toast.warning('먼저 성소를 깨우세요'); return false; }
    const now = Date.now();
    const check = canBless(st, sh.id, now);
    if (!check.ok) { toast(`제단이 아직 비어 있습니다 · ${Math.ceil((check as { waitMs: number }).waitMs / 3_600_000)}시간 뒤`); return false; }
    const gift = blessingGift(st);
    if (stackWeight(gift) > capacity - stackWeight(p.backpack)) { toast.warning(tRef.current('toast.bagTooHeavy')); return false; }
    const aff = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
      energy: 'blessing',
      amount: 5,
      reason: 'shrine_bless',
    }).next;
    setS({ ...p, backpack: addStacks(p.backpack, gift), shrines: recordBlessing(st, sh.id, now), affinityState: aff });
    toast.success(`제단의 축복: ${fmt(gift)}`);
    return true;
  }, [capacity]);

  const sellItem = useCallback((itemId: ItemId, uid?: string) => {
    const p = ref.current;
    const price = Math.floor(sellPrice(itemId) * eraBenefits(p).tradeMult);
    if (!price) { toast.warning('판매할 수 없는 아이템입니다.'); return; }
    if (uid) {
      const g = p.gear.find(x => x.uid === uid);
      if (!g) return;
      const isEquipped = Object.values(p.equipped ?? {}).includes(uid);
      if (isEquipped) {
        toast.warning('착용 중인 장비는 먼저 해제해야 판매할 수 있습니다.');
        return;
      }
      setS({
        ...p,
        gear: p.gear.filter(x => x.uid !== uid),
        backpack: addStacks(p.backpack, [{ itemId: 'shell', count: price }]),
      });
      setTimeout(flushSave, 0);
      toast.success(`${ITEMS[itemId].name}을(를) 판매하여 조개 ${price}개를 획득했습니다!`);
      return;
    }
    const left = removeStacks(p.backpack, [{ itemId, count: 1 }]);
    if (!left) return;
    setS({ ...p, backpack: addStacks(left, [{ itemId: 'shell', count: price }]) });
    setTimeout(flushSave, 0);
    toast.success(`${ITEMS[itemId].name}을(를) 판매하여 조개 ${price}개를 획득했습니다!`);
  }, [setS, flushSave]);

  // ── Trading Post (`장터`) & Wandering Merchant Brothers Actions ──
  const acceptMerchantIntro = useCallback(() => {
    setS((p) => ({ ...p, marketMerchantIntroduced: true }));
    setTimeout(flushSave, 0);
  }, [setS, flushSave]);

  const buyFromMerchantShop = useCallback((itemId: ItemId, shellCost: number, epochKey: string): boolean => {
    const p = ref.current;
    const paid = payAccessible(p, [{ itemId: 'shell', count: shellCost }]);
    if (!paid) {
      toast.error(tRef.current('market.errNotEnoughShells', { need: shellCost }));
      return false;
    }
    const prevPurchases = p.marketShopPurchases ?? {};
    setS({
      ...paid,
      storage: addStacks(paid.storage, [{ itemId, count: 1 }]),
      marketShopPurchases: {
        ...prevPurchases,
        [epochKey]: (prevPurchases[epochKey] ?? 0) + 1,
      },
    });
    setTimeout(flushSave, 0);
    toast.success(tRef.current('market.shopBoughtToast', { name: tItemRef.current(itemId, ITEMS[itemId]?.name ?? itemId) }));
    return true;
  }, [setS, flushSave]);

  const sellToMerchantShop = useCallback((itemId: ItemId, qty: number, shellEarned: number): boolean => {
    const p = ref.current;
    const paid = payAccessible(p, [{ itemId, count: qty }]);
    if (!paid) {
      toast.error(tRef.current('market.errNotEnoughItem'));
      return false;
    }
    setS({
      ...paid,
      backpack: addStacks(paid.backpack, [{ itemId: 'shell', count: shellEarned }]),
    });
    setTimeout(flushSave, 0);
    toast.success(
      tRef.current('market.shopSoldToast', {
        name: tItemRef.current(itemId, ITEMS[itemId]?.name ?? itemId),
        qty,
        shells: shellEarned,
      }),
    );
    return true;
  }, [setS, flushSave]);

  const escrowMarketItem = useCallback(
    (params: { kind: 'stack' | 'gear'; itemId: ItemId; qty: number; gearUid?: string }): CustomGearSnapshot | boolean => {
      const p = ref.current;
      if (params.kind === 'stack') {
        const paid = payAccessible(p, [{ itemId: params.itemId, count: params.qty }]);
        if (!paid) {
          toast.error(tRef.current('market.errNotEnoughItem'));
          return false;
        }
        setS(paid);
        setTimeout(flushSave, 0);
        return true;
      }
      const equippedSet = new Set(Object.values(p.equipped ?? {}).filter(Boolean));
      if (!params.gearUid || equippedSet.has(params.gearUid)) {
        toast.warning(tRef.current('market.errSelectGear'));
        return false;
      }
      const inBag = p.gear.find((g) => g.uid === params.gearUid);
      const inStore = (p.storedGear ?? []).find((g) => g.uid === params.gearUid);
      const piece = inBag ?? inStore;
      if (!piece) {
        toast.error(tRef.current('market.errNotEnoughItem'));
        return false;
      }
      const inv = (p.inventions ?? []).find((i) => i.id === piece.itemId);
      setS({
        ...p,
        gear: p.gear.filter((g) => g.uid !== piece.uid),
        storedGear: (p.storedGear ?? []).filter((g) => g.uid !== piece.uid),
      });
      setTimeout(flushSave, 0);
      return { gear: piece, ...(inv ? { invention: inv } : {}) };
    },
    [setS, flushSave],
  );

  const restoreMarketItem = useCallback(
    (listing: MarketListing) => {
      setS((p) => {
        if (listing.custom_item_json?.gear) {
          const snap = listing.custom_item_json;
          const nextInvs = snap.invention && !(p.inventions ?? []).some((i) => i.id === snap.invention!.id)
            ? [...(p.inventions ?? []), snap.invention]
            : p.inventions;
          if (snap.invention) registerInventions([snap.invention]);
          return {
            ...p,
            inventions: nextInvs,
            storedGear: [...(p.storedGear ?? []), snap.gear],
          };
        }
        return {
          ...p,
          storage: addStacks(p.storage, [{ itemId: listing.item_id as ItemId, count: listing.quantity }]),
        };
      });
      setTimeout(flushSave, 0);
    },
    [setS, flushSave],
  );

  const completeBuyerPurchase = useCallback(
    (listing: MarketListing): boolean => {
      const p = ref.current;
      const cost: Stack[] =
        listing.payment_type === 'shell'
          ? [{ itemId: 'shell', count: listing.price_shells ?? 1 }]
          : listing.barter_item_id
            ? [{ itemId: listing.barter_item_id, count: listing.barter_quantity ?? 1 }]
            : [];
      const paid = payAccessible(p, cost);
      if (!paid) return false;

      if (listing.custom_item_json?.gear) {
        const snap = listing.custom_item_json;
        const nextInvs = snap.invention && !(paid.inventions ?? []).some((i) => i.id === snap.invention!.id)
          ? [...(paid.inventions ?? []), snap.invention]
          : paid.inventions;
        if (snap.invention) registerInventions([snap.invention]);
        setS({
          ...paid,
          inventions: nextInvs,
          storedGear: [...(paid.storedGear ?? []), { ...snap.gear, uid: crypto.randomUUID() }],
        });
      } else if (listing.item_id in ITEMS && isGearItem(listing.item_id as ItemId)) {
        const def = ITEMS[listing.item_id as ItemId];
        setS({
          ...paid,
          storedGear: [
            ...(paid.storedGear ?? []),
            {
              uid: crypto.randomUUID(),
              itemId: listing.item_id as ItemId,
              quality: 'NORMAL',
              durability: def.durability ?? 50,
              maxDurability: def.durability ?? 50,
            },
          ],
        });
      } else {
        setS({
          ...paid,
          storage: addStacks(paid.storage, [{ itemId: listing.item_id as ItemId, count: listing.quantity }]),
        });
      }
      setTimeout(flushSave, 0);
      return true;
    },
    [setS, flushSave],
  );

  const refundBuyerPayment = useCallback(
    (listing: MarketListing) => {
      setS((p) => {
        const refund: Stack[] =
          listing.payment_type === 'shell'
            ? [{ itemId: 'shell', count: listing.price_shells ?? 1 }]
            : listing.barter_item_id
              ? [{ itemId: listing.barter_item_id, count: listing.barter_quantity ?? 1 }]
              : [];
        return { ...p, storage: addStacks(p.storage, refund) };
      });
    },
    [setS],
  );

  const claimSellerPayout = useCallback(
    (listing: MarketListing) => {
      setS((p) => {
        const payout: Stack[] =
          listing.payment_type === 'shell'
            ? [{ itemId: 'shell', count: listing.price_shells ?? 1 }]
            : listing.barter_item_id
              ? [{ itemId: listing.barter_item_id, count: listing.barter_quantity ?? 1 }]
              : [];
        return {
          ...p,
          backpack:
            listing.payment_type === 'shell'
              ? addStacks(p.backpack, payout)
              : p.backpack,
          storage:
            listing.payment_type === 'barter'
              ? addStacks(p.storage, payout)
              : p.storage,
        };
      });
      setTimeout(flushSave, 0);
    },
    [setS, flushSave],
  );

  const buyItem = useCallback((itemId: ItemId) => {
    const p = ref.current;
    const offer = TRADER_STOCK.find((x) => x.itemId === itemId);
    if (!offer) return;
    const left = removeStacks(p.backpack, [{ itemId: 'shell', count: offer.price }]);
    if (!left) { toast.error('조개 화폐가 부족합니다'); return; }
    if (ITEMS[itemId].weight > capacity - stackWeight(p.backpack)) { toast.warning(tRef.current('toast.bagTooHeavy')); return; }
    setS({ ...p, backpack: addStacks(left, [{ itemId, count: 1 }]) });
    toast.success(`${ITEMS[itemId].name} 구매`);
  }, [capacity]);

  const d0Name = (t: Parameters<typeof creatureDef>[0]) => creatureDef(t).name;

  const die = (p: WorldSave): WorldSave => {
    const { kept, dropped } = splitDeathDrop(p.backpack, C.deathDropRatio);
    toast.error('쓰러졌습니다…', { description: dropped.length ? `잃어버림: ${fmt(dropped)}` : undefined });
    const painAff = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
      energy: 'pain',
      amount: 15,
      reason: 'death',
    }).next;
    return { ...p, backpack: kept, hp: Math.round(maxHpOf(p) / 2), pos: p.base ?? p.pos, affinityState: painAff };
  };

  // Report whether a hit succeeded so automatic actions stop on rejected attempts.
  const interact = useCallback((e: WorldEntity, interactOpts?: { silent?: boolean }): boolean => {
    if (!enabledRef.current) {
      if (!interactOpts?.silent) toast.warning('정확한 GPS 신호를 기다려 주세요.');
      return false;
    }
    const p = ref.current;
    if (e.kind === 'node' ? !isNodeAvailable(e.id, e.type, p.depleted, Date.now()) : !!p.depleted[e.id]) return false;
    const { category: rangedCat, rangeM: rangedReach } = computeRangedReach(weapon, p.level);
    const isRangedWeapon = e.kind === 'creature' && !!rangedCat;
    const reachBonus = p.techs.includes('long_reach') ? longReachBonus(techLevel(p.techLevels, 'long_reach')) : 0;
    const extraReach = getPlayerReachBonusM(p.classSkills, p.affinityState?.totals?.nature);
    const baseReach = reachRadius(p.techs, p.techLevels) + extraReach;
    const r = isRangedWeapon ? Math.max(baseReach, rangedReach + reachBonus + extraReach) : baseReach;
    if (distanceM(p.pos, e) > r) {
      if (!interactOpts?.silent) toast.warning(`${r}m 안으로 다가가세요`);
      return false;
    }
    const at = Date.now();
    if (e.kind === 'creature') {
      const hasMeleeFast = weapon?.mechanics?.includes('MELEE_FAST') || ITEMS[weapon?.itemId ?? '']?.mechanics?.includes('MELEE_FAST');
      const attackInterval = hasMeleeFast ? Math.round(CREATURE_ATTACK_INTERVAL_MS * 0.6) : CREATURE_ATTACK_INTERVAL_MS;
      if (at - lastCreatureAttack.current < attackInterval) return false;
      lastCreatureAttack.current = at;
    }
    let next: WorldSave = { ...p, damage: { ...p.damage } };
    let hp = p.hp;
    let power = 1;
    let need = 0;
    let loot: LootRoll[] = [];
    let label = '';
    if (e.kind === 'node') {
      const d = nodeDef(e.type);
      label = d.name; need = d.hp; loot = d.loot;
      if (d.requires.kind !== 'none') {
        const kind = d.requires.kind;
        const tool = best((g) => ITEMS[g.itemId].tool?.[kind] ?? 0);
        const tier = tool ? ITEMS[tool.itemId].tool?.[kind] ?? 0 : 0;
        if (tier < d.requires.tier) {
          if (!interactOpts?.silent) {
            const needName = kind === 'mine' ? (d.requires.tier >= 2 ? '흑요석 곡괭이' : '돌곡괭이') : (d.requires.tier >= 2 ? '흑요석 도끼' : '돌도끼');
            toast.error(`${d.name}: ${needName}(${kind === 'chop' ? '벌목' : '채굴'} ${d.requires.tier}단계)가 필요합니다`, { description: tier ? `지금 가진 도구는 ${tier}단계예요. 거점에서 ${needName}를 만들어 배낭에 넣으세요.` : `거점에서 ${needName}를 만들어 배낭에 넣으세요.` });
          }
          return false;
        }
        if (!tool) return false;
        power = (ITEMS[tool.itemId].tool?.power ?? 1) * gearMult(tool);
      }
      if (escortReady(p.tribe, Date.now(), !!p.observedExpedition?.mercenary)) power *= ESCORT_GATHER_MULT;
    } else {
      const d = creatureDef(e.type);
      label = d.name; need = d.hp; loot = d.loot;
      // Ranged weapons (bow / sling / spear) require 1 matching ammo in the backpack per shot
      if (isRangedWeapon && distanceM(p.pos, e) > baseReach) {
        const ammo = findAvailableAmmo(p.backpack, weapon?.itemId);
        if (!ammo) {
          if (!interactOpts?.silent) {
            const ammoLabel = rangedCat === 'bow' ? '화살(🏹)' : '돌멩이 탄환(🪨)이나 부싯돌';
            toast.error(`배낭에 ${ammoLabel}이(가) 없습니다!`, {
              description: '거점 제작 탭이나 모닥불에서 탄환을 만들어 배낭에 넣어 주세요 (1회 공격 시 1개 소진).',
            });
          }
          return false;
        }
        const afterAmmo = removeStacks(p.backpack, [{ itemId: ammo.itemId, count: 1 }]);
        if (!afterAmmo) return false;
        next.backpack = afterAmmo;

        const hits = (next.affinityState?.rangedHitsCount ?? 0) + 1;
        let aff = next.affinityState ?? defaultAffinityState();
        if (hits % 5 === 0) {
          aff = applyEnergyGain(aff, {
            energy: 'tension',
            amount: 1,
            reason: 'ranged_5hits',
          }, at).next;
        }
        aff.rangedHitsCount = hits;
        next.affinityState = aff;
      }
      power = weapon ? Math.round((ITEMS[weapon.itemId].weapon?.atk ?? C.fistAtk) * gearMult(weapon)) : C.fistAtk;
      if (p.techs.includes('primal_strike')) power *= primalStrikeMult(techLevel(p.techLevels, 'primal_strike'));

      // Permanent stat bonus from Shaman health tonics (+1 ATK per tonic)
      power += Math.round(p.permanentStats?.atkBonus ?? 0);

      // Active timed food buff (e.g. predator_might +25% ATK)
      const activeFoodAtkBuff = (p.activeBuffs ?? []).find(b => b.expiresAt > Date.now() && b.effects.atkBonusPct);
      if (activeFoodAtkBuff?.effects.atkBonusPct) {
        power = Math.round(power * (1 + activeFoodAtkBuff.effects.atkBonusPct / 100));
      }

      // Codex Milestone Perk (10% progress -> +5% ATK)
      const codexProgressAtk = computeCodexProgress(p.codex);
      if (codexProgressAtk.atkBonusPct > 0) {
        power = Math.round(power * (1 + codexProgressAtk.atkBonusPct / 100));
      }
      power = awakeningCritical(levelStat(power, p.level), p.permanentStats?.critBonus);

      const mobDist = distanceM(p.pos, e);
      // "원거리 무기의 특징은 몹이 가까이 다가올때까지 시간이 있다는거야."
      // If the creature is not in melee clash range (<= 1.8m), it cannot counterattack yet!
      const inMeleeClash = mobDist <= 1.8;
      const isRangedSafety = isRangedWeapon && !inMeleeClash;

      power += (p.companions ?? []).some(c => c.kind === 'wolf') ? 3 : 0;
      power += (p.pets ?? []).filter(x => petRole(x) === 'follow' && x.restUntil <= Date.now()).length * PET_FOLLOW_ATK;

      // POISON_HIT mechanic (+6 poison damage)
      const hasPoisonHit = weapon?.mechanics?.includes('POISON_HIT') || ITEMS[weapon?.itemId ?? '']?.mechanics?.includes('POISON_HIT');
      if (hasPoisonHit) {
        power += 6;
        toast.success('🧪 맹독 주입! 추가 피해 +6');
      }

      // 4 Shaman Class Combat Passives
      const shamanClass = p.shamanClass ?? p.village?.shamanClass;
      if (shamanClass === 'mage') {
        power += 8;
        toast.success('🔮 원소 마법 주술 발동! 화염/빙결 마법 피해 +8');
      } else if (shamanClass === 'warlock') {
        power += 6;
        toast.success('💀 암흑 심연 주술 발동! 지속 맹독 피해 +6');
      } else if (shamanClass === 'orthodox') {
        power = Math.round(power * 1.2);
      }

      // BLEED_HIT mechanic (+25% bleed crit)
      const hasBleedHit = weapon?.mechanics?.includes('BLEED_HIT') || ITEMS[weapon?.itemId ?? '']?.mechanics?.includes('BLEED_HIT');
      if (hasBleedHit) {
        const bleedCrit = Math.max(3, Math.round(power * 0.25));
        power += bleedCrit;
        toast.success(`🩸 출혈 급소타격! 치명타 피해 +${bleedCrit}`);
      }

      // STUN_HIT mechanic (35% stun nullifying monster counterattack)
      const hasStunHit = weapon?.mechanics?.includes('STUN_HIT') || ITEMS[weapon?.itemId ?? '']?.mechanics?.includes('STUN_HIT');
      const isStunned = hasStunHit && Math.random() < 0.35;
      if (isStunned) {
        const lang = detectInitialLanguage();
        toast.success(translateWorld(lang, 'combat.stunned', { target: translateWorld(lang, `mob.${e.type}` as any) }));
      }

      const wallBonus = atMainBase(p) && p.palisade ? 3 + (p.tribe?.count && p.tribe.classId === 'tank' ? 4 : 0) : 0;
      let defense = wallBonus + (armor ? Math.round((ITEMS[armor.itemId].armor?.def ?? 0) * gearMult(armor)) : 0) + (p.techs.includes('iron_skin') ? ironSkinDef(techLevel(p.techLevels, 'iron_skin')) : 0);
      // Permanent stat bonus from Shaman health tonics (+1 DEF per tonic)
      defense += Math.round(p.permanentStats?.defBonus ?? 0);
      // Active timed food buff (e.g. iron_shell_buff +25% DEF)
      const activeFoodDefBuff = (p.activeBuffs ?? []).find(b => b.expiresAt > Date.now() && b.effects.defBonusPct);
      if (activeFoodDefBuff?.effects.defBonusPct) {
        defense = Math.round(defense * (1 + activeFoodDefBuff.effects.defBonusPct / 100));
      }
      if (shamanClass === 'orthodox') {
        defense = Math.round(defense * 1.2);
      }
      // Lost-tech: musket (armor-piercing burst) and shock baton (5⚡, 2s stun)
      let charge = next.electricCharge ?? 0;
      let shocked = false;
      let musketFired = false;
      if (next.musketArmed) {
        const left = removeStacks(next.backpack, [{ itemId: 'mystic_musket', count: 1 }]);
        if (!left) { next.musketArmed = false; toast('신비의 살이 다 떨어졌습니다'); }
        else {
          next.backpack = left;
          if (!left.some(x => x.itemId === 'mystic_musket')) next.musketArmed = false;
          shocked = true; // knockback: no counterattack this exchange
          musketFired = true;
          next.calmUntil = { ...(next.calmUntil ?? {}), [e.id]: Date.now() + 1500 };
          toast.success(`💥 탕! 신비의 살 방어 무시 폭발 피해 +${MUSKET_DAMAGE} · 넉백`);
        }
      }
      if (next.activeElectricGadgets?.includes('shock_baton')) {
        const left = spendCharge(charge, SHOCK_COST);
        const lang = detectInitialLanguage();
        if (left === null) toast(translateWorld(lang, 'combat.needCharge'));
        else {
          charge = left;
          shocked = true;
          const bonus = shockBonus(power);
          power += bonus;
          next.calmUntil = { ...(next.calmUntil ?? {}), [e.id]: Date.now() + SHOCK_STUN_MS };
          toast.success(translateWorld(lang, 'combat.stunned', { target: `${translateWorld(lang, `mob.${e.type}` as any)} (+${bonus})` }));
        }
      }
      const bleed = bleedDamage(power, activePetAbilities(p.pets ?? []).bleed ?? 0);
      if (bleed) { power += bleed; toast.success(`테라녹스 출혈! 추가 피해 +${bleed}`); }
      const exchange = resolveCreatureHit(e.type, p.damage[e.id] ?? 0, power, defense, isRangedSafety || (p.calmUntil?.[e.id] ?? 0) > Date.now());
      power = exchange.dealt - (p.damage[e.id] ?? 0);
      if (musketFired) power += MUSKET_DAMAGE;
      let reducedCounter = inMeleeClash && !isStunned && !shocked
        ? atMainBase(p)
          ? applyTribeWallDefense(exchange.counterDamage, !!p.palisade, p.tribe?.count ?? 0, p.tribe?.classId)
          : exchange.counterDamage
        : 0;

      // Lost-tech: magnetic shield absorbs 70% of heavy hits for 8⚡
      if (reducedCounter > 0 && next.activeElectricGadgets?.includes('magnetic_shield') && isHeavyHit(reducedCounter, maxHpOf(p))) {
        const left = spendCharge(charge, SHIELD_COST);
        const lang = detectInitialLanguage();
        if (left === null) toast(translateWorld(lang, 'combat.needCharge'));
        else {
          charge = left;
          const orig = reducedCounter;
          reducedCounter = shieldAbsorb(reducedCounter);
          toast.info(translateWorld(lang, 'combat.shieldAbsorb', { value: `${orig} → ${reducedCounter}` }));
        }
      }
      next.electricCharge = charge;

      // DAMAGE_REDUCE mechanic (-30% incoming damage)
      const hasDamageReduce = armor?.mechanics?.includes('DAMAGE_REDUCE') || ITEMS[armor?.itemId ?? '']?.mechanics?.includes('DAMAGE_REDUCE');
      if (hasDamageReduce && reducedCounter > 0) {
        const orig = reducedCounter;
        reducedCounter = Math.round(reducedCounter * 0.7);
        toast.info(`🛡️ 충격 완화 방어구 효과! (받는 피해: ${orig} → ${reducedCounter})`);
      }

      // Modular Defense Buffs & Active Food Buffs
      if (reducedCounter > 0 && Array.isArray(p.activeBuffs) && p.activeBuffs.length > 0) {
        let activeBuffs = [...p.activeBuffs];
        let buffChanged = false;

        const incomingBeforeDefense = reducedCounter;
        for (let i = 0; i < activeBuffs.length; i++) {
          const b = activeBuffs[i];
          if (b.expiresAt <= Date.now()) continue;

          // 1. Dodge Check
          if (b.effects.dodgePct && Math.random() * 100 < b.effects.dodgePct) {
            toast.success(`💨 [${b.name}] 신속한 회피! 피해를 완전히 피했습니다.`);
            reducedCounter = 0;
            break;
          }

          // 2. Damage Reduction %
          if (b.effects.drPct && b.effects.drPct > 0) {
            const before = reducedCounter;
            reducedCounter = Math.max(0, Math.round(reducedCounter * (1 - b.effects.drPct / 100)));
            toast.info(`🛡️ [${b.name}] 피해 ${b.effects.drPct}% 감소 (${before} → ${reducedCounter})`);
          }

          // 3. Shield HP Absorption
          if (b.effects.shieldHp && b.effects.shieldHp > 0 && reducedCounter > 0) {
            const absorbed = Math.min(b.effects.shieldHp, reducedCounter);
            reducedCounter -= absorbed;
            const remainingShield = b.effects.shieldHp - absorbed;
            toast.info(`🧱 [${b.name}] 보호막이 ${absorbed} 피해 흡수! (남은 보호막: ${remainingShield})`);
            activeBuffs[i] = {
              ...b,
              effects: { ...b.effects, shieldHp: remainingShield },
            };
            buffChanged = true;
          }

          // 4. Thorns Reflect (calculated on pre-mitigation blocked/incoming damage)
          if (b.effects.thornsPct && b.effects.thornsPct > 0 && incomingBeforeDefense > 0) {
            const reflected = Math.max(1, Math.round(incomingBeforeDefense * (b.effects.thornsPct / 100)));
            const currDmg = next.damage[e.id] ?? 0;
            next.damage[e.id] = currDmg + reflected;
            toast.error(`🪞 [${b.name}] 가시 반사! ${d.name}에게 ${reflected} 피해 반사`);
          }

          // 5. Vital Ward (Regen on Hit specialization)
          if (b.effects.regenOnHitPct && b.effects.regenOnHitPct > 0 && incomingBeforeDefense > 0) {
            const maxHpCur = maxHpOf(next);
            const healAmt = Math.max(4, Math.round(maxHpCur * (b.effects.regenOnHitPct / 100)));
            hp = Math.min(maxHpCur, hp + healAmt);
            toast.success(`💚 [${b.name}] 재생 발동! 체력 +${healAmt} 회복`);
          }

          // 6. Undying Survival Guard
          if (b.effects.undying && hp - reducedCounter <= 0) {
            reducedCounter = Math.max(0, hp - 1);
            toast.warning(`💀 [${b.name}] 불사의 의지 발동! 죽음의 문턱에서 생존했습니다!`);
            activeBuffs[i] = { ...b, effects: { ...b.effects, undying: false } };
            buffChanged = true;
          }
        }

        if (buffChanged) {
          next.activeBuffs = activeBuffs.filter(b => b.expiresAt > Date.now());
        }
      }

      hp -= reducedCounter;
      if (reducedCounter > 0) {
        toast.error(`${d.name} 돌진 박치기 반격! 체력 -${reducedCounter}`);
      } else if (!inMeleeClash && !exchange.defeated) {
        const weaponLabel = rangedCat === 'bow' ? '🏹 활 사격' : rangedCat === 'spear' ? '🗡️ 투창 적중' : '🪨 물매 투척';
        toast.warning(`${weaponLabel}! (${Math.round(mobDist)}m 거리) ${d.name}이(가) 분노하여 달려옵니다!`);
      }
      if (hp <= 0) { setS(die({ ...next, hp })); return false; }
      if (!exchange.defeated && !isRangedWeapon && d.temper === 'passive' && Math.random() < (d.escapeChance ?? 0)) {
        toast(`${d.name}이(가) 달아났습니다`);
        delete next.damage[e.id];
        setS({ ...next, hp, depleted: { ...p.depleted, [e.id]: Date.now() } });
        return true;
      }
    }
    if (hp <= 0) { setS(die({ ...next, hp })); return false; }
    next.hp = hp;
    const dealt = (p.damage[e.id] ?? 0) + power;
    if (dealt < need) {
      next.damage[e.id] = dealt;
      setS(next);
      return true;
    }
    delete next.damage[e.id];
    if (e.kind === 'creature' && p.classSkills?.includes('soul_harvest')) {
      const heal = Math.max(3, Math.round(creatureDef(e.type).hp * 0.1));
      hp = Math.min(maxHpOf(p), hp + heal);
      next.hp = hp;
      toast.info(`💀 영혼 수확! 생명력 +${heal} 흡수`);
    }
    let got = options.indoor && Date.now() < outdoorMovingRef.current ? expeditionLoot(e, true) : rollLoot(loot);
    if (e.kind === 'node') {
      const hasGatherBoost = weapon?.mechanics?.includes('GATHER_BOOST') || ITEMS[weapon?.itemId ?? '']?.mechanics?.includes('GATHER_BOOST');
      if (hasGatherBoost && got.length > 0) {
        got = got.map(g => ({ ...g, count: g.count + 1 }));
        toast.success('🌾 풍요로운 수확! 자원 획득량 +1개 추가');
      }
      const shamanClass = p.shamanClass ?? p.village?.shamanClass;
      if ((shamanClass === 'orthodox' || p.classSkills?.includes('natures_blessing')) && Math.random() < 0.25 && got.length > 0) {
        got = got.map(g => ({ ...g, count: g.count + 1 }));
        toast.success('🌿 대자연의 은혜! 자원 채집량 2배 추가 수확');
      }

      // Codex Milestone Perk (30% progress -> +10% gathering yield)
      const codexProgressGather = computeCodexProgress(p.codex);
      if (codexProgressGather.gatherBonusPct > 0 && Math.random() < 0.25 && got.length > 0) {
        got = got.map(g => ({ ...g, count: g.count + 1 }));
      }
    }
    {
      const isBoss = e.kind === 'creature' && creatureDef(e.type).boss;
      const chance = isBoss ? fragmentDropChance({ kind: 'boss' }) : e.kind === 'node' ? fragmentDropChance({ kind: 'node', type: e.type }) : 0;
      if (chance > 0 && Math.random() < chance) {
        got = [...got, { itemId: 'unknown_artifact_fragment', count: 1 }];
        toast.success('🔩 녹슨 금속 사이에서 푸른 빛이… [알 수 없는 유물 파편]');
      }
    }
    const free = capacity - stackWeight(next.backpack);
    const fits = stackWeight(got) <= free;
    next.backpack = fits ? addStacks(next.backpack, got) : next.backpack;
    next.depleted = { ...p.depleted, [e.id]: Date.now() };
    const gathered = { ...p.gathered };
    if (fits) {
      got.forEach((g) => {
        gathered[g.itemId] = (gathered[g.itemId] ?? 0) + g.count;
        recordCodexResource(g.itemId);
      });
    }
    next.gathered = gathered;
    next.kills = p.kills + (e.kind === 'creature' ? 1 : 0);
    if (e.kind === 'creature') next.personalHunts = { ...p.personalHunts, [e.type]: (p.personalHunts?.[e.type] ?? 0) + 1, boss: (p.personalHunts?.boss ?? 0) + Number(!!creatureDef(e.type).boss) };
    if (e.kind === 'creature' && creatureDef(e.type).boss) {
      next.rescueTokens = Math.min(2, (p.rescueTokens ?? 0) + 1);
      recordCodexBoss(e.type);
    }
    next = gainXp(next, e.kind === 'node' ? nodeDef(e.type).xp : creatureDef(e.type).xp);

    let affGain = next.affinityState ?? defaultAffinityState();
    if (e.kind === 'node') {
      const typeStr = e.type.toLowerCase();
      if (typeStr.includes('copper') || typeStr.includes('iron') || typeStr.includes('tin') || typeStr.includes('gold') || typeStr.includes('silver') || typeStr.includes('ore') || typeStr.includes('stone') || typeStr.includes('flint') || typeStr.includes('obsidian') || typeStr.includes('hematite') || typeStr.includes('rock')) {
        affGain = applyEnergyGain(affGain, { energy: 'smelting', amount: 2, reason: 'mining' }).next;
      }
      if (typeStr.includes('fire') || typeStr.includes('wood') || typeStr.includes('coal') || typeStr.includes('sulfur') || typeStr.includes('branch') || typeStr.includes('log') || typeStr.includes('tree')) {
        affGain = applyEnergyGain(affGain, { energy: 'fire', amount: 2, reason: 'fire_mat' }).next;
      }
      if (typeStr.includes('bone')) {
        affGain = applyEnergyGain(affGain, { energy: 'soul', amount: 2, reason: 'bone_gather' }).next;
      }
      if (typeStr.includes('tar') || typeStr.includes('toxic') || typeStr.includes('bitumen') || typeStr.includes('decay')) {
        affGain = applyEnergyGain(affGain, { energy: 'decay', amount: 3, reason: 'toxic_gather' }).next;
      }
      if (p.hunger < 95 && (typeStr.includes('water') || typeStr.includes('reed') || typeStr.includes('lotus') || typeStr.includes('clay'))) {
        affGain = applyEnergyGain(affGain, { energy: 'water', amount: 2, reason: 'water_gather' }).next;
      }
    } else {
      affGain = applyEnergyGain(affGain, { energy: 'decay', amount: 2, reason: 'mob_kill' }).next;
      if (hp < maxHpOf(p) * 0.2) {
        affGain = applyEnergyGain(affGain, { energy: 'pain', amount: 8, reason: 'low_hp_victory' }).next;
      }
      if (dayPhase(new Date(Date.now())) === 'night') {
        affGain = applyEnergyGain(affGain, { energy: 'soul', amount: 4, reason: 'night_combat' }).next;
      }
    }
    next.affinityState = affGain;
    if (e.kind === 'creature' && creatureDef(e.type).boss && fits) toast.success(`우두머리 처치! ${d0Name(e.type)}`, { description: `획득: ${fmt(got)}` });
    else if (fits) toast.success(`획득: ${fmt(got) || '없음'}`); else toast.warning('배낭이 너무 무겁습니다! 거점에 다녀오세요');
    next = learn(next, checkInspiration(gathered, next.techs));
    setS(next);
    return true;
  }, [best, weapon, armor, capacity, options.indoor]);

  const eat = useCallback((itemId: ItemId, count = 1) => {
    const it = ITEMS[itemId];
    const p = ref.current;
    const from = p.backpack.some((x) => x.itemId === itemId) ? 'backpack' : 'storage';
    if (!enabledRef.current || (from === 'storage' && !atWorkshop(p))) return;
    if (it.book) {
      if (p.techs.includes(it.book.techId)) { toast('이미 아는 기술입니다'); return; }
      const read = readSkillBook(p[from], itemId, p.techs);
      if (!read) return;
      setS(learn({ ...p, [from]: read.remaining }, [read.tech]));
      setTimeout(flushSave, 0);
      return;
    }
    const owned = countOf(p[from], itemId);
    const qty = Math.max(1, Math.min(owned, Math.floor(count) || 1));
    const left = removeStacks(p[from], [{ itemId, count: qty }]);
    if (!left) return;
    const hpGain = (it.food?.hp ?? it.heal ?? 0) * qty;
    const hungerGain = (it.food?.hunger ?? 0) * qty;
    const nowAt = Date.now();

    // Check if this food has an active special buff defined in Shaman Cuisine
    // Rule: Food buffs DO NOT stack; only the last consumed dish's buff remains active!
    const dishRecipe = SHAMAN_CUISINE_RECIPES.find(r => r.resultItemId === itemId && r.buff);
    let activeBuffs = (p.activeBuffs ?? []).filter(b => b.expiresAt > nowAt);
    if (dishRecipe?.buff) {
      const b = dishRecipe.buff;
      activeBuffs = [
        {
          id: b.id,
          name: b.name,
          icon: b.icon,
          desc: b.desc,
          expiresAt: nowAt + b.durationSec * 1000,
          effects: {
            atkBonusPct: b.atkBonusPct,
            defBonusPct: b.defBonusPct,
            speedBonusPct: b.speedBonusPct,
            regenHpPer5s: b.regenHpPer5s,
          },
        },
      ];
      toast.success(`⚡ [${b.name}] 특수 버프 활성화! (${Math.round(b.durationSec / 60)}분간 지속 · 이전 버프 갱신)`, {
        description: b.desc,
      });
    }

    let eatAff = p.affinityState ?? defaultAffinityState();
    if (p.hunger < 95 && (itemId.includes('water') || itemId.includes('coconut') || itemId.includes('soup') || itemId.includes('dew'))) {
      eatAff = applyEnergyGain(eatAff, { energy: 'water', amount: 3, reason: 'drink' }).next;
    }
    if (hpGain > 0 && p.hp < maxHpOf(p)) {
      eatAff = applyEnergyGain(eatAff, { energy: 'blessing', amount: 3, reason: 'heal' }).next;
    }
    if (itemId === 'spoiled_food') {
      eatAff = applyEnergyGain(eatAff, { energy: 'decay', amount: 3, reason: 'spoiled_food' }).next;
    }

    setS({
      ...p,
      [from]: left,
      hunger: Math.min(100, p.hunger + hungerGain),
      hp: Math.max(1, Math.min(maxHpOf(p), p.hp + hpGain)),
      activeBuffs,
      affinityState: eatAff,
      lastAteAt: nowAt,
    });
    setTimeout(flushSave, 0);
    toast(`${it.name}${qty > 1 ? ` ×${qty}` : ''} 섭취 완료 (허기 +${hungerGain} · 체력 +${hpGain})`);
  }, [setS, flushSave]);

  const placeBase = useCallback(() => {
    if (!enabledRef.current) return;
    const p = ref.current;
    const left = removeStacks(p.backpack, CAMP_COST);
    if (!left) { toast.error(`모닥불 설치에 ${fmt(CAMP_COST)} 필요`); return; }
    const aff = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
      energy: 'machinery',
      amount: 5,
      reason: 'place_base',
    }).next;
    setS({ ...p, backpack: left, affinityState: aff, base: { lat: p.pos.lat, lng: p.pos.lng, level: p.base?.level ?? 1, placedAt: Date.now() } });
    toast.success('이곳에 모닥불 거점을 세웠습니다');
  }, []);

  const upgradeBase = useCallback(() => {
    const p = ref.current;
    if (!enabledRef.current || !p.base || distanceM(p.pos, p.base) > BASE_LEVELS[p.base.level].radiusM) return;
    if (!p.base || p.base.level >= 3) return;
    const hasHutTech =
      p.techs.includes('hut_building') ||
      shamanSkillLevel(p.village?.shamanSkills, 'wood_artisan') >= 1 ||
      shamanSkillLevel(p.village?.shamanSkills, 'woodworking') >= 1;
    if (p.base.level === 1 && !hasHutTech) { toast.error('움집 기술을 먼저 연구하세요'); return; }
    if (p.baseUpgrade) { toast.warning('이미 발전 공사 중입니다'); return; }
    const lv = (p.base.level + 1) as 2 | 3;
    const paid = payCost(p, BASE_LEVELS[lv].cost);
    if (!paid) { toast.error('재료가 부족합니다'); return; }
    const left = paid.storage;
    const now = Date.now();
    setS({ ...p, storage: left, backpack: paid.backpack, baseUpgrade: { id: String(lv), startedAt: now, readyAt: now + BASE_UPGRADE_MS[lv] } });
    setTimeout(flushSave, 0);
    toast.success(tRef.current('toast.upgradeStarted', { name: tFacRef.current(`baseUp.lv${lv}.name` as Parameters<typeof tFac>[0]) || BASE_LEVELS[lv].name }));
  }, [flushSave]);
  /** Completes a finished base upgrade (no GPS needed: it was paid on site). */
  const claimBaseUpgrade = useCallback(() => {
    const p = ref.current; const job = p.baseUpgrade;
    if (!p.base || !job || Date.now() < job.readyAt) return;
    const lv = Number(job.id) as 2 | 3;
    const aff = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
      energy: 'machinery',
      amount: 5,
      reason: 'upgrade_base',
    }).next;
    setS({ ...p, baseUpgrade: null, affinityState: aff, base: { ...p.base, level: lv } });
    setTimeout(flushSave, 0);
    toast.success(tRef.current('toast.upgradeDone', { name: tFacRef.current(`baseUp.lv${lv}.name` as Parameters<typeof tFac>[0]) || BASE_LEVELS[lv].name }));
  }, [setS, flushSave]);

  const research = useCallback((techId: string) => {
    const result = startResearch(ref.current, techId, enabledRef.current, Date.now());
    if (result.ok === false) { toast.warning(result.reason); return; }
    const speed = eraBenefits(ref.current).researchSpeed;
    setS({ ...result.state, researchJobs: result.state.researchJobs?.map(job => job.id === techId ? { ...job, readyAt: job.startedAt + Math.ceil((job.readyAt - job.startedAt) / speed) } : job) });
    toast.success(`${techById(techId)?.name} 연구 시작`);
  }, [setS]);
  const claimTech = useCallback((id: string) => {
    const result = claimResearch(ref.current, id, Date.now());
    if (result.ok === false) { toast.warning(result.reason); return; }
    setS(result.state);
    const lv = result.state.techLevels?.[id];
    toast.success('연구가 완료되었습니다', { description: `${techById(id ?? '')?.name ?? ''}${lv && lv > 1 ? ` Lv.${lv}` : ''} 습득` });
  }, [setS]);
  const startExpedition = useCallback(() => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('본거지에서 원정대를 보낼 수 있어요'); return; }
    if (p.expedition) { toast.warning('원정대가 이미 나가 있습니다'); return; }
    if (mapFragments(p.exploredTotal ?? p.explored.length, p.expeditionMark ?? 0) < 1) { toast.error('사냥터 지도 조각이 없습니다. 밖에서 새 지역을 걸어 밝히세요'); return; }
    const paid = payExpeditionFood(p.backpack, p.storage);
    if (!paid) { toast.error(`식량이 부족합니다 (말린 고기·구운 고기 ${EXPEDITION_FOOD_COUNT}개)`); return; }
    const now = Date.now();
    setS({ ...p, ...paid, expeditionMark: (p.expeditionMark ?? 0) + 25, expedition: { startedAt: now, readyAt: now + EXPEDITION_MS, seed: (now ^ Math.floor(Math.random() * 1e9)) >>> 0 } });
    toast.success('원정대가 사냥터로 떠났습니다');
  }, [setS]);
  const claimExpedition = useCallback(() => {
    const p = ref.current; const e = p.expedition;
    if (!e || Date.now() < e.readyAt || !p.base) return;
    setS({ ...p, expedition: null, storage: addStacks(p.storage, scaledEraLoot(p, expeditionRewards(e.seed))), scoutReport: scoutReport(e.seed, p.base) });
    toast.success('원정대 귀환! 전리품을 창고에 넣었습니다', { description: '정찰 보고서가 도착했어요' });
  }, [setS]);

  const craft = useCallback((r: Recipe) => {
    const p = ref.current;
    if (!enabledRef.current || !atWorkshop(p)) return;
    const eraPerks = eraBenefits(p);
    const eraRecipe = (r.result === 'cooked_meat' && eraPerks.cooking) || (r.result === 'bronze_ingot' && eraPerks.bronze) || (r.result === 'steel_ingot' && eraPerks.iron);
    if (!eraRecipe && !isRecipeUnlocked(r, p.techs)) { toast.error('아직 제작법을 모릅니다'); return; }
    if (!eraRecipe && (r.minLevel ?? 1) > p.level) { toast.error(`족장 Lv.${r.minLevel}부터 만들 수 있어요`); return; }
    if (!p.base || (!eraRecipe && p.base.level < r.baseLevel)) { toast.error(`거점 ${r.baseLevel}단계 이상 필요`); return; }
    const paid = payCost(p, r.ingredients);
    if (!paid) { toast.error('재료가 부족합니다'); return; }
    const left = paid.storage;
    const it = ITEMS[r.result];
    let craftAff = p.affinityState ?? defaultAffinityState();
    if (r.result === 'cordage' || r.result === 'bone_bow' || r.result === 'sling' || r.result === 'leather' || r.result === 'arrow' || (r.result as string) === 'javelin') {
      craftAff = applyEnergyGain(craftAff, { energy: 'tension', amount: 2, reason: 'tension_craft' }).next;
    }
    if (r.result.includes('ingot') || r.result.includes('metal') || r.result.includes('bronze') || r.result.includes('steel') || r.result.includes('copper')) {
      craftAff = applyEnergyGain(craftAff, { energy: 'smelting', amount: 4, reason: 'smelting_craft' }).next;
    }
    const next = { ...p, backpack: paid.backpack, affinityState: craftAff, crafted: { ...p.crafted, [r.result]: (p.crafted[r.result] ?? 0) + r.count } };
    if (it.durability !== undefined) {
      const g: GearInstance = { uid: crypto.randomUUID(), itemId: r.result, quality: 'NORMAL', durability: Math.round(it.durability * eraPerks.gearDurability), maxDurability: Math.round(it.durability * eraPerks.gearDurability) };
      setS({ ...next, storage: left, gear: [...(paid.gear ?? p.gear), g], storedGear: paid.storedGear ?? p.storedGear });
    } else if (r.result === 'arrow' || r.result === 'sling_stone' || (r.result as string) === 'javelin') {
      setS({ ...next, storage: left, backpack: addStacks(paid.backpack, [{ itemId: r.result, count: r.count }]), gear: paid.gear ?? p.gear, storedGear: paid.storedGear ?? p.storedGear });
    } else {
      setS({ ...next, storage: addStacks(left, [{ itemId: r.result, count: r.count }]), gear: paid.gear ?? p.gear, storedGear: paid.storedGear ?? p.storedGear });
    }
    toast.success(`${it.name} 제작 완료!`, { description: it.durability !== undefined || r.result === 'arrow' || r.result === 'sling_stone' || (r.result as string) === 'javelin' ? '배낭에 담았어요' : '창고에 넣었어요' });
  }, []);

  const developArtifact = useCallback((id: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('유물 연구는 거점에서 진행해 주세요.'); return false; }
    const next = developEraArtifact(p, id);
    if (!next) { toast.warning('이전 시대 과제와 연구 재료를 확인해 주세요.'); return false; }
    setS({ ...next, codex: { ...(p.codex ?? defaultCodexState()), developedArtifacts: next.developedArtifacts, hasUnseenNew: true } });
    setTimeout(flushSave, 0);
    toast.success(next.currentEra > p.currentEra ? `${HISTORICAL_ERAS[next.currentEra - 1].name} 시대 개막!` : '유물 개발 완료 · 부족 도감 등록');
    return true;
  }, [setS, flushSave]);
  const constructEraBuilding = useCallback((id: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('건설은 거점에서 진행해 주세요.'); return false; }
    // Settle only the previous buildings' elapsed yield before a purchase; no retroactive income.
    const settled = settleEraYields(p, Date.now());
    const next = buildEraBuilding(settled, id, crypto.randomUUID());
    if (!next) { toast.warning('설계도·건설 재료·마을의 빈 공간을 확인해 주세요.'); return false; }
    setS({ ...next, eraYieldAt: Date.now() });
    setTimeout(flushSave, 0);
    toast.success('문명 건물 완성! 거점 산출과 효과가 적용됩니다.');
    return true;
  }, [setS, flushSave]);

  const acceptShamanJourney = useCallback((id: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('거점에서 주술사와 대화해 주세요.'); return false; }
    const records = acceptJourneyQuest(p, id);
    if (!records) return false;
    setS({ ...p, shamanHiddenQuests: records, journeyBaselines: { ...p.journeyBaselines, [id]: journeyEvidence(p) }, lastTickAt: Date.now() });
    toast.success('주술사의 새로운 과제를 받았습니다.');
    return true;
  }, [setS]);
  const claimShamanJourney = useCallback((id: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('보상은 정확한 위치가 확인된 거점에서 받을 수 있습니다.'); return false; }
    const result = claimJourneyQuest(p, id);
    if (!result) { toast.warning('과제를 받은 뒤 모든 조건을 완료해 주세요.'); return false; }
    const paid = result.cost ? payStored(p, result.cost) : p;
    if (!paid) { toast.warning('약초 조제 재료가 부족합니다.'); return false; }
    const permanentStats = addPermanentStats(p.permanentStats, result.reward.stats);
    const next = { ...paid, permanentStats, shamanHiddenQuests: result.records, storage: addStacks(paid.storage, result.reward.stacks), lastTickAt: Date.now() };
    setS(gainXp({ ...next, hp: Math.min(maxHpOf(next), p.hp + (result.reward.stats?.maxHpBonus ?? 0)) }, result.reward.xp));
    setTimeout(flushSave, 0);
    toast.success(result.reward.stats ? '각성 완료! 능력치가 영구 상승했습니다.' : '주술사 과제 완료! 보상 재료가 창고에 들어왔습니다.');
    return true;
  }, [setS, flushSave]);

  const claimQuest = useCallback(() => {
    const p = ref.current;
    if (!enabledRef.current || !p.base || distanceM(p.pos, p.base) > BASE_LEVELS[p.base.level].radiusM) {
      toast.warning('보상은 GPS 신호가 정확한 거점 안에서 받을 수 있습니다.');
      return;
    }
    const completedQuest = QUESTS[p.questIndex] ?? null;
    let next = claimWorldQuest(p);
    if (next === p) return;

    const unlockId = completedQuest?.reward?.unlockSkillId;
    if (unlockId && BASE_ACTIONS[unlockId]) {
      const curMod = next.modularSkills ?? defaultModularSkillsState();
      const updatedUnlocked = { ...curMod.unlockedSkills };
      const slots: [string | null, string | null, string | null] = curMod.equippedSkillSlots
        ? [...curMod.equippedSkillSlots]
        : [
            curMod.equippedSkillIds?.[0] ?? null,
            curMod.equippedSkillIds?.[1] ?? null,
            curMod.equippedSkillIds?.[2] ?? null,
          ];

      const isNewlyUnlocked = !updatedUnlocked[unlockId];
      if (isNewlyUnlocked) {
        updatedUnlocked[unlockId] = defaultPlayerSkill(unlockId);
      }
      let autoSlot = -1;
      if (!slots.includes(unlockId)) {
        const emptyIdx = slots.indexOf(null);
        if (emptyIdx !== -1) {
          slots[emptyIdx] = unlockId;
          autoSlot = emptyIdx;
        }
      }
      next = {
        ...next,
        modularSkills: {
          unlockedSkills: updatedUnlocked,
          equippedSkillSlots: slots,
          equippedSkillIds: slots.filter((id): id is string => Boolean(id)),
        },
      };
      setS(next);
      const skillDef = BASE_ACTIONS[unlockId];
      toast.success(
        `⚡ 퀘스트 완료! 신규 스킬 [${skillDef.icon} ${skillDef.name}] 습득!${
          autoSlot !== -1 ? ` (${autoSlot + 1}번 슬롯 자동 장착)` : ''
        }`
      );
      return;
    }

    setS(next);
    toast.success('생존 목표 달성! 보상을 받았습니다.');
  }, [setS]);

  const [skillEffect, setSkillEffect] = useState<{
    id: string;
    at: number;
    vfxKind?: UnifiedSkillVfxKind;
    color?: string;
    icon?: string;
    label?: string;
    category?: 'attack' | 'defense' | 'buff';
    isRanged?: boolean;
    targetPos?: LatLng;
    damage?: number;
    isCrit?: boolean;
  } | null>(null);
  const useSkill = useCallback((id: ActiveSkill) => {
    const p = ref.current;
    const at = Date.now();
    const targets = entities.filter((e): e is Extract<WorldEntity, { kind: 'creature' }> => e.kind === 'creature' && !p.depleted[e.id]);
    const result = prepareSkill(p, id, targets, at, enabledRef.current);
    if (result.ok === false) { toast.warning(result.reason); return false; }
    const lv = skillLevel(p.skillLevels, id);
    let next: WorldSave = { ...result.state, damage: { ...p.damage }, depleted: { ...p.depleted }, cooldowns: { ...result.state.cooldowns, [id]: at + skillCooldownMs(id, lv) } };
    if (id !== 'roar') for (const e of result.targets ?? []) {
      const def = creatureDef(e.type);
      const damage = (next.damage[e.id] ?? 0) + awakeningCritical(levelStat(skillDamage(id, lv), p.level), p.permanentStats?.critBonus);
      if (damage < def.hp) { next.damage[e.id] = damage; continue; }
      delete next.damage[e.id];
      next.depleted[e.id] = at;
      const got = rollLoot(def.loot);
      if (stackWeight(got) <= capacity - stackWeight(next.backpack)) {
        next.backpack = addStacks(next.backpack, got);
        next.gathered = { ...next.gathered };
        for (const item of got) next.gathered[item.itemId] = (next.gathered[item.itemId] ?? 0) + item.count;
        toast.success(`획득: ${fmt(got)}`);
      } else toast.warning('배낭이 가득 차 전리품을 담지 못했습니다');
      next.kills += 1;
      next.personalHunts = { ...next.personalHunts, [e.type]: (next.personalHunts?.[e.type] ?? 0) + 1, boss: (next.personalHunts?.boss ?? 0) + Number(!!def.boss) };
      if (def.boss) next.rescueTokens = Math.min(2, (next.rescueTokens ?? 0) + 1);
      next = gainXp(next, def.xp);
    }
    next = learn(next, checkInspiration(next.gathered, next.techs));
    setS(next);
    const meta = getSkillVfxMeta(id);
    const firstTgt = result.targets?.[0];
    setSkillEffect({
      id,
      at,
      ...meta,
      targetPos: firstTgt ? { lat: firstTgt.lat, lng: firstTgt.lng } : undefined,
      damage: id !== 'roar' ? skillDamage(id, lv) : undefined,
    });
    toast.success(`${ACTIVE_SKILLS[id].name} 사용`);
    return true;
  }, [capacity, entities, setS]);

  // ── Modular Skills: Fusion, Execution, Mastery & Specialization ──
  const fuseModularSkill = useCallback((baseActionId: BaseActionId, subEnergyId: SubEnergyId): boolean => {
    const p = ref.current;
    const currentModState = p.modularSkills ?? defaultModularSkillsState();

    // Must unlock the base action from quests first before fusing it with an element
    if (!currentModState.unlockedSkills[baseActionId]) {
      const baseName = BASE_ACTIONS[baseActionId]?.name ?? baseActionId;
      toast.warning(`먼저 생존 퀘스트를 완료하여 [${baseName}] 기본 기술을 습득해야 합니다.`);
      return false;
    }

    const aff = normalizeAffinityState(p.affinityState);
    const currentSpendable = getSpendableEnergy(aff, subEnergyId);
    if (currentSpendable < SKILL_FUSION_ENERGY_COST) {
      toast.warning(`보유 기운이 부족합니다. 해당 기운 ${currentSpendable}/${SKILL_FUSION_ENERGY_COST} 필요`);
      return false;
    }
    const recipe = getFusionRecipe(baseActionId, subEnergyId);
    if (!recipe) {
      toast.error('해당 조합의 융합 기술 레시피가 존재하지 않습니다.');
      return false;
    }

    if (currentModState.unlockedSkills[recipe.id]) {
      toast.info(`이미 해금된 기술입니다: ${recipe.nameStage1}`);
      return false;
    }

    const newSkill = defaultPlayerSkill(recipe.id);
    const updatedUnlocked = { ...currentModState.unlockedSkills, [recipe.id]: newSkill };

    // Preserve existing 3 quickbar slots and auto-assign to first empty slot if available!
    const nextSlots: [string | null, string | null, string | null] = currentModState.equippedSkillSlots
      ? [...currentModState.equippedSkillSlots]
      : [
          currentModState.equippedSkillIds?.[0] ?? null,
          currentModState.equippedSkillIds?.[1] ?? null,
          currentModState.equippedSkillIds?.[2] ?? null,
        ];
    let assignedSlot = -1;
    if (!nextSlots.includes(recipe.id)) {
      const emptyIdx = nextSlots.indexOf(null);
      if (emptyIdx !== -1) {
        nextSlots[emptyIdx] = recipe.id;
        assignedSlot = emptyIdx;
      }
    }
    const updatedEquipped = nextSlots.filter((id): id is string => Boolean(id));

    // Strictly deduct -30 from spendableEnergies[subEnergyId] while preserving lifetimeEnergies intact
    const nextAffinity = consumeSpendableEnergy(aff, subEnergyId, SKILL_FUSION_ENERGY_COST).next;
    const energyName = SUB_ENERGIES[subEnergyId]?.name ?? subEnergyId;

    const next: WorldSave = {
      ...p,
      affinityState: nextAffinity,
      modularSkills: {
        unlockedSkills: updatedUnlocked,
        equippedSkillSlots: nextSlots,
        equippedSkillIds: updatedEquipped,
      },
    };

    setS(next);
    setTimeout(flushSave, 0);
    toast.success(
      `✨ 신규 융합 스킬 해금! [${recipe.icon} ${recipe.nameStage1}] (${energyName} -${SKILL_FUSION_ENERGY_COST} 소모)${
        assignedSlot !== -1 ? ` · ${assignedSlot + 1}번 슬롯 자동 장착` : ' · 스킬 설정에서 장착하세요'
      }`
    );
    return true;
  }, [setS, flushSave]);

  const equipModularSlot = useCallback((slotIndex: 0 | 1 | 2, skillId: string | null): boolean => {
    const p = ref.current;
    const currentModState = p.modularSkills ?? defaultModularSkillsState();
    const currentSlots: [string | null, string | null, string | null] = currentModState.equippedSkillSlots
      ? [...currentModState.equippedSkillSlots]
      : [
          currentModState.equippedSkillIds[0] ?? null,
          currentModState.equippedSkillIds[1] ?? null,
          currentModState.equippedSkillIds[2] ?? null,
        ];

    if (skillId && !currentModState.unlockedSkills[skillId]) {
      toast.error('해금되지 않은 기술입니다.');
      return false;
    }

    if (skillId) {
      // Check if already equipped in another slot -> swap or unassign other slot to prevent duplicates
      const existingSlotIdx = currentSlots.findIndex(s => s === skillId);
      if (existingSlotIdx !== -1 && existingSlotIdx !== slotIndex) {
        currentSlots[existingSlotIdx] = currentSlots[slotIndex]; // swap
      }
      currentSlots[slotIndex] = skillId;
      toast.success(`${slotIndex + 1}번 슬롯에 [${getSkillDisplayName(skillId, currentModState.unlockedSkills[skillId])}] 장착`);
    } else {
      const removedId = currentSlots[slotIndex];
      currentSlots[slotIndex] = null;
      if (removedId) {
        toast.info(`${slotIndex + 1}번 슬롯 [${getSkillDisplayName(removedId, currentModState.unlockedSkills[removedId])}] 해제`);
      }
    }

    const updatedSkillIds = currentSlots.filter((id): id is string => Boolean(id));

    const updatedSave: WorldSave = {
      ...p,
      modularSkills: {
        ...currentModState,
        equippedSkillSlots: currentSlots,
        equippedSkillIds: updatedSkillIds,
      },
    };
    setS(updatedSave);
    void flushSave();
    return true;
  }, [setS, flushSave]);

  const equipModularSkill = useCallback((skillId: string, slotIndex: number): boolean => {
    const p = ref.current;
    const currentModState = p.modularSkills ?? defaultModularSkillsState();
    if (!currentModState.unlockedSkills[skillId]) {
      toast.error('해금되지 않은 기술입니다.');
      return false;
    }

    const currentSlots: [string | null, string | null, string | null] = currentModState.equippedSkillSlots
      ? [...currentModState.equippedSkillSlots]
      : [
          currentModState.equippedSkillIds[0] ?? null,
          currentModState.equippedSkillIds[1] ?? null,
          currentModState.equippedSkillIds[2] ?? null,
        ];

    const existingSlotIdx = currentSlots.findIndex(s => s === skillId);
    if (existingSlotIdx !== -1) {
      currentSlots[existingSlotIdx] = null;
      toast.info(`기술 장착 해제: ${getSkillDisplayName(skillId, currentModState.unlockedSkills[skillId])}`);
    } else {
      const targetIdx = (slotIndex >= 0 && slotIndex < 3) ? slotIndex : currentSlots.findIndex(s => s === null);
      const safeIdx = targetIdx !== -1 ? targetIdx : 0;
      currentSlots[safeIdx] = skillId;
      toast.success(`기술 ${safeIdx + 1}번 슬롯 장착: ${getSkillDisplayName(skillId, currentModState.unlockedSkills[skillId])}`);
    }

    const updatedSkillIds = currentSlots.filter((id): id is string => Boolean(id));

    const updatedSave: WorldSave = {
      ...p,
      modularSkills: {
        ...currentModState,
        equippedSkillSlots: currentSlots,
        equippedSkillIds: updatedSkillIds,
      },
    };
    setS(updatedSave);
    void flushSave();
    return true;
  }, [setS, flushSave]);

  const specializeModularSkill = useCallback((skillId: string, specId: string): boolean => {
    const p = ref.current;
    const currentModState = p.modularSkills ?? defaultModularSkillsState();
    const skill = currentModState.unlockedSkills[skillId];
    if (!skill || skill.masteryLevel < 20) {
      toast.error('숙련도 Lv.20 도달 시에만 특화 전직을 선택할 수 있습니다.');
      return false;
    }
    if (skill.chosenSpecialization) {
      toast.warning('이미 특화가 선택되었습니다. 성소에서만 초기화할 수 있습니다.');
      return false;
    }

    const updatedSkill: PlayerModularSkill = {
      ...skill,
      chosenSpecialization: specId,
    };

    setS({
      ...p,
      modularSkills: {
        ...currentModState,
        unlockedSkills: {
          ...currentModState.unlockedSkills,
          [skillId]: updatedSkill,
        },
      },
    });
    toast.success(`🌟 [${getSkillDisplayName(skillId, updatedSkill)}] Lv.20 특화 선택 완료!`);
    return true;
  }, [setS]);

  const resetModularSpecialization = useCallback((skillId: string): boolean => {
    const p = ref.current;
    const nearSanctuary = inSanctuary || atMainBase(p);
    if (!nearSanctuary) {
      toast.warning('특화 초기화는 거석 성소 또는 본진 거점에서만 가능합니다.');
      return false;
    }

    const currentModState = p.modularSkills ?? defaultModularSkillsState();
    const skill = currentModState.unlockedSkills[skillId];
    if (!skill || !skill.chosenSpecialization) {
      toast.info('초기화할 특화가 없습니다.');
      return false;
    }

    const hasQuartz = countOf(p.backpack, 'quartz') > 0 || countOf(p.storage, 'quartz') > 0;
    const hasJade = countOf(p.backpack, 'jade') > 0 || countOf(p.storage, 'jade') > 0;
    if (!hasQuartz && !hasJade) {
      toast.error('특화 초기화에는 성소의 제물(석영 1개 또는 옥 1개)이 필요합니다.');
      return false;
    }

    const costItem: ItemId = hasQuartz ? 'quartz' : 'jade';
    let paidBackpack = removeStacks(p.backpack, [{ itemId: costItem, count: 1 }]);
    let paidStorage = p.storage;
    if (countOf(p.backpack, costItem) === 0) {
      paidStorage = removeStacks(p.storage, [{ itemId: costItem, count: 1 }]);
    }

    const updatedSkill: PlayerModularSkill = {
      ...skill,
      chosenSpecialization: null,
    };

    setS({
      ...p,
      backpack: paidBackpack,
      storage: paidStorage,
      modularSkills: {
        ...currentModState,
        unlockedSkills: {
          ...currentModState.unlockedSkills,
          [skillId]: updatedSkill,
        },
      },
    });
    toast.success(`✨ 성소의 축복으로 [${getSkillDisplayName(skillId, skill)}] 특화가 초기화되었습니다. (${ITEMS[costItem].name} 1개 소모)`);
    return true;
  }, [inSanctuary, setS]);

  const useModularSkill = useCallback((skillId: string, targetEntityId?: string): boolean => {
    const p = ref.current;
    const at = Date.now();
    const currentModState = p.modularSkills ?? defaultModularSkillsState();
    const playerSkill = currentModState.unlockedSkills[skillId];

    if (!playerSkill) {
      toast.warning('아직 습득하지 않은 스킬입니다. 퀘스트나 스킬 조합으로 먼저 해금해 주세요.');
      return false;
    }

    const cdRemaining = (p.cooldowns?.[skillId] ?? 0) - at;
    if (cdRemaining > 0) {
      toast.warning(tRef.current('toast.skillCooldown', { sec: (cdRemaining / 1000).toFixed(1) }));
      return false;
    }

    const baseAction = BASE_ACTIONS[skillId as BaseActionId];
    const fusedDef = FUSED_SKILLS_MAP[skillId];
    if (!baseAction && !fusedDef) {
      toast.error('알 수 없는 기술입니다.');
      return false;
    }

    const category = baseAction?.category ?? fusedDef?.category;
    if (!category) return false;
    const displayName = getSkillDisplayName(skillId, playerSkill);
    const isAwakened = playerSkill.masteryLevel >= 10 || playerSkill.isAwakened;
    const vfxMeta = getSkillVfxMeta(skillId, playerSkill);
    let next: WorldSave = { ...p, damage: { ...p.damage }, depleted: { ...p.depleted }, gathered: { ...p.gathered } };

    let weaponSkillRange: number | undefined;
    if (isWeaponSkill(skillId)) {
      const prepared = prepareWeaponSkill(skillId, weapon, next.backpack, p.level, enabledRef.current);
      if (prepared.ok === false) { toast.warning(prepared.reason); return false; }
      weaponSkillRange = prepared.rangeM;
      next.backpack = removeStacks(next.backpack, [{ itemId: prepared.ammo, count: 1 }]);
    }

    // Physical bow/spear skills never substitute sling ammo or become weaponless magic.
    if (category === 'attack' && !isWeaponSkill(skillId)) {
      const isRanged = baseAction?.attackSubtype === 'ranged' || fusedDef?.attackSubtype === 'ranged';
      if (isRanged && !isAwakened) {
        const needsArrow = fusedDef?.stage1RequiredItem === 'arrow';
        const ammo = needsArrow
          ? (findAvailableAmmo(next.backpack, 'bow') ?? findAvailableAmmo(next.backpack, 'sling'))
          : findAvailableAmmo(next.backpack, 'sling');
        if (!ammo) {
          toast.warning(
            needsArrow
              ? '원거리 탄환(화살 또는 돌멩이/부싯돌)이 배낭에 없습니다! (Lv.10 각성 시 무탄환 발동)'
              : '원거리 탄환(돌멩이 또는 부싯돌)이 배낭에 없습니다! (Lv.10 각성 시 무탄환 발동)'
          );
          return false;
        }
        next.backpack = removeStacks(next.backpack, [{ itemId: ammo.itemId, count: 1 }]);
      }
    }

    let primaryTargetPos: LatLng | undefined;
    let lastTotalPower: number | undefined;
    let lastIsCrit = false;

    const weaponAtk = weapon ? (ITEMS[weapon.itemId]?.weapon?.atk ?? 0) : 0;
    const computed = computeSkillCombatStats(skillId, playerSkill, weaponAtk);

    if (category === 'attack') {
      const creatures = entities
        .filter(
          (e): e is Extract<WorldEntity, { kind: 'creature' }> =>
            e.kind === 'creature' &&
            !next.depleted[e.id] &&
            (weaponSkillRange === undefined || distanceM(p.pos, e) <= weaponSkillRange)
        )
        .sort((a, b) => distanceM(p.pos, a) - distanceM(p.pos, b));
      if (creatures.length === 0) {
        toast.info('주변에 공격할 대상이 없습니다.');
        return false;
      }

      const targetCreature = targetEntityId && isWeaponSkill(skillId)
        ? creatures.find(c => c.id === targetEntityId)
        : creatures.find(c => c.id === targetEntityId) || creatures[0];
      if (!targetCreature) { toast.warning('선택한 대상이 무기 사거리 밖에 있습니다.'); return false; }
      primaryTargetPos = { lat: targetCreature.lat, lng: targetCreature.lng };

      // Apply active ATK% buffs (from buff skills or cooked dishes) + level/permanent scaling
      const activeAtkBuffPct = (next.activeBuffs ?? [])
        .filter(b => b.expiresAt > at && b.effects.atkBonusPct)
        .reduce((sum, b) => sum + (b.effects.atkBonusPct ?? 0), 0);

      let totalPower = Math.round(
        levelStat(computed.attackPower + (p.permanentStats?.atkBonus ?? 0), p.level) *
          (1 + activeAtkBuffPct / 100)
      );
      const spec = playerSkill.chosenSpecialization;
      const isCrit = Math.random() * 100 < computed.critChancePct + (p.permanentStats?.critBonus ?? 0) * 100;
      if (isCrit) totalPower = Math.round(totalPower * 1.8);

      // Crit specialization guarantees elemental status proc (burn/poison bonus or freeze calm)
      const elementalProc = spec === 'crit';
      if (elementalProc && (fusedDef?.vfx === 'ice' || fusedDef?.vfx === 'water' || fusedDef?.vfx === 'wind')) {
        next.calmUntil = { ...(next.calmUntil ?? {}), [targetCreature.id]: at + 2500 };
      } else if (elementalProc) {
        totalPower += Math.max(4, Math.round(totalPower * 0.2));
      }

      lastTotalPower = totalPower;
      lastIsCrit = isCrit;

      const secondaryTargets =
        spec === 'spread'
          ? creatures
              .filter(c => c.id !== targetCreature.id && distanceM(targetCreature, c) <= 15)
              .slice(0, 2)
          : [];
      const hitList: { mob: Extract<WorldEntity, { kind: 'creature' }>; dmg: number }[] = [
        { mob: targetCreature, dmg: totalPower },
        ...secondaryTargets.map(m => ({ mob: m, dmg: Math.max(1, Math.round(totalPower * 0.65)) })),
      ];

      for (const { mob: t, dmg } of hitList) {
        const cDef = creatureDef(t.type);
        const currDmg = next.damage[t.id] ?? 0;
        const newDmg = currDmg + dmg;

        if (newDmg >= cDef.hp) {
          delete next.damage[t.id];
          next.depleted[t.id] = at;
          const got = rollLoot(cDef.loot);
          const fits = stackWeight(got) <= capacity - stackWeight(next.backpack);
          if (fits) {
            next.backpack = addStacks(next.backpack, got);
            for (const item of got) {
              next.gathered[item.itemId] = (next.gathered[item.itemId] ?? 0) + item.count;
              recordCodexResource(item.itemId);
            }
          }
          next.kills = (next.kills ?? 0) + 1;
          next.personalHunts = { ...next.personalHunts, [t.type]: (next.personalHunts?.[t.type] ?? 0) + 1, boss: (next.personalHunts?.boss ?? 0) + Number(!!cDef.boss) };
          if (cDef.boss) {
            next.rescueTokens = Math.min(2, (next.rescueTokens ?? 0) + 1);
            recordCodexBoss(t.type);
          }
          next = gainXp(next, cDef.xp);
          toast.success(
            `💥 [${displayName}] 적중! ${cDef.name} 처치 (+${cDef.xp} XP${fits ? ' · 전리품 획득' : ' · 배낭 가득'})`
          );
        } else {
          next.damage[t.id] = newDmg;
          toast.success(
            `⚔️ [${displayName}] 적중! ${cDef.name}에게 ${dmg} 피해${isCrit ? ' (💥치명타!)' : ''}${elementalProc ? ' · 상태이상!' : ''}`
          );
        }
      }

      // Soul Cleave life-steal
      if (skillId === 'soul_cleave' && lastTotalPower) {
        const steal = Math.max(3, Math.round(lastTotalPower * 0.25));
        next.hp = Math.min(maxHpOf(next), next.hp + steal);
      }

      next = learn(next, checkInspiration(next.gathered, next.techs));
    } else if (category === 'defense') {
      const spec = playerSkill.chosenSpecialization;
      const newBuff: ActiveFoodBuff = {
        id: `skill-defense-${skillId}`,
        icon: getSkillDisplayIcon(skillId),
        desc: displayName,
        name: `${displayName} (${isAwakened ? '각성' : 'Lv.' + playerSkill.masteryLevel})`,
        expiresAt: at + computed.durationSec * 1000,
        effects: {
          shieldHp: computed.shieldHp,
          drPct: computed.drPct,
          thornsPct: computed.thornsPct,
          undying: computed.undying,
          dodgePct: computed.dodgePct,
          regenOnHitPct: computed.regenOnHitPct,
        },
      };

      const maxHp = maxHpOf(next);
      if (spec === 'regen' || fusedDef?.vfx === 'holy') {
        const healAmt = Math.max(5, Math.round(maxHp * 0.15));
        next.hp = Math.min(maxHp, next.hp + healAmt);
        toast.success(`💚 [${displayName}] 체력 +${healAmt} 즉시 회복!`);
      }

      next.activeBuffs = [
        ...(next.activeBuffs ?? []).filter(b => b.expiresAt > at && b.id !== newBuff.id),
        newBuff,
      ];
      toast.success(`🛡️ [${displayName}] 방어 태세 가동! (보호막: ${computed.shieldHp}, 피해감소: ${computed.drPct}%)`);
    } else {
      const newBuff: ActiveFoodBuff = {
        id: `skill-buff-${skillId}`,
        icon: getSkillDisplayIcon(skillId),
        desc: displayName,
        name: `${displayName}`,
        expiresAt: at + computed.durationSec * 1000,
        effects: {
          atkBonusPct: computed.atkBonusPct,
          speedBonusPct: computed.speedBonusPct,
          regenHpPer5s: computed.regenHpPer5s,
          ...(computed.summonKind
            ? { summonKind: computed.summonKind, summonAtk: computed.summonAtk }
            : {}),
        },
      };

      next.activeBuffs = [
        ...(next.activeBuffs ?? []).filter(b => b.expiresAt > at && b.id !== newBuff.id),
        newBuff,
      ];
      toast.success(
        computed.summonKind
          ? `${vfxMeta.icon} [${displayName}] 소환! (${computed.durationSec}초간 자동 공격 · 공격력 ${computed.summonAtk})`
          : `${vfxMeta.icon} [${displayName}] 발동! 공격력+${computed.atkBonusPct}%, 이동속도+${computed.speedBonusPct}% (${computed.durationSec}초)`
      );
    }

    const updatedSkill: PlayerModularSkill = {
      ...playerSkill,
      totalCasts: (playerSkill.totalCasts ?? 0) + 1,
      masteryExp: (playerSkill.masteryExp ?? 0) + eraBenefits(p).masteryMult,
    };

    const expReq = expRequiredForMasteryLevel(updatedSkill.masteryLevel);
    if (updatedSkill.masteryExp >= expReq && updatedSkill.masteryLevel < 20) {
      updatedSkill.masteryLevel += 1;
      updatedSkill.masteryExp = Math.max(0, updatedSkill.masteryExp - expReq);
      toast.success(`🎉 [${displayName}] 숙련도 상승! Lv.${updatedSkill.masteryLevel}`);

      if (updatedSkill.masteryLevel === 10 && !updatedSkill.isAwakened) {
        updatedSkill.isAwakened = true;
        toast.success(isWeaponSkill(skillId) ? `[숙련 완료] ${displayName} Lv.10 달성!` : `🌟 [각성 완료] ${displayName} 기술이 2단계로 각성되었습니다! (무기/탄환 제약 해제)`);
      }
      if (updatedSkill.masteryLevel === 20) {
        toast.info(`👑 [마스터 달성] ${displayName} 기술이 Lv.20에 도달했습니다! 스킬 창에서 3가지 중 1가지 궁극 특화를 선택하세요.`);
      }
    }

    const cdMs = getSkillCooldownMs(skillId, updatedSkill);
    next.cooldowns = { ...(next.cooldowns ?? {}), [skillId]: at + cdMs };
    next.modularSkills = {
      ...currentModState,
      unlockedSkills: {
        ...currentModState.unlockedSkills,
        [skillId]: updatedSkill,
      },
    };

    setS(next);
    setSkillEffect({
      id: skillId,
      at,
      ...vfxMeta,
      targetPos: primaryTargetPos,
      damage: lastTotalPower,
      isCrit: lastIsCrit,
    });
    return true;
  }, [capacity, entities, weapon, setS, recordCodexResource, recordCodexBoss]);

  // Active Summon Auto-Attack (2.5s) & Buff HP Regen (5s) loop — runs ONLY while an active summon/regen buff exists
  const hasActiveSummonOrRegen = (s.activeBuffs ?? []).some(
    b => b.expiresAt > Date.now() && (b.effects.summonKind || (b.effects.regenHpPer5s ?? 0) > 0)
  );
  useEffect(() => {
    if (!hasActiveSummonOrRegen) return;
    let tickCount = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      tickCount += 1;
      const at = Date.now();
      const p = ref.current;
      const liveBuffs = (p.activeBuffs ?? []).filter(b => b.expiresAt > at);
      if (liveBuffs.length === 0) return;

      let next: WorldSave | null = null;
      const ensureNext = () => {
        if (!next) {
          next = {
            ...p,
            damage: { ...p.damage },
            depleted: { ...p.depleted },
            gathered: { ...p.gathered },
            activeBuffs: liveBuffs,
          };
        }
        return next;
      };

      // 1. Buff HP Regeneration every 5 seconds (every 2nd tick)
      if (tickCount % 2 === 0) {
        const regenTotal = liveBuffs.reduce((sum, b) => sum + (b.effects.regenHpPer5s ?? 0), 0);
        const maxHp = maxHpOf(p);
        if (regenTotal > 0 && p.hp < maxHp) {
          const n = ensureNext();
          n.hp = Math.min(maxHp, n.hp + regenTotal);
        }
      }

      // 2. Active Summon (Turret / Skeleton) Auto-Attack against nearest living mob within 45m
      const summons = liveBuffs.filter(b => b.effects.summonKind && (b.effects.summonAtk ?? 0) > 0);
      if (summons.length > 0) {
        const curDepleted = next?.depleted ?? p.depleted;
        const nearest = entities
          .filter(
            (e): e is Extract<WorldEntity, { kind: 'creature' }> =>
              e.kind === 'creature' && !curDepleted[e.id] && distanceM(p.pos, e) <= 45
          )
          .sort((a, b) => distanceM(p.pos, a) - distanceM(p.pos, b))[0];

        if (nearest) {
          for (const sumBuff of summons) {
            const n = ensureNext();
            if (n.depleted[nearest.id]) break;
            const dmg = sumBuff.effects.summonAtk ?? 12;
            const cDef = creatureDef(nearest.type);
            const newDmg = (n.damage[nearest.id] ?? 0) + dmg;
            if (newDmg >= cDef.hp) {
              delete n.damage[nearest.id];
              n.depleted[nearest.id] = at;
              const got = rollLoot(cDef.loot);
              const fits = stackWeight(got) <= capacity - stackWeight(n.backpack);
              if (fits) {
                n.backpack = addStacks(n.backpack, got);
                for (const item of got) {
                  n.gathered[item.itemId] = (n.gathered[item.itemId] ?? 0) + item.count;
                  recordCodexResource(item.itemId);
                }
              }
              n.kills = (n.kills ?? 0) + 1;
              if (cDef.boss) {
                n.rescueTokens = Math.min(2, (n.rescueTokens ?? 0) + 1);
                recordCodexBoss(nearest.type);
              }
              next = gainXp(n, cDef.xp);
              toast.success(`${sumBuff.icon} [${sumBuff.name}] ${cDef.name} 처치! (+${cDef.xp} XP)`);
            } else {
              n.damage[nearest.id] = newDmg;
            }
            setSkillEffect({
              id: sumBuff.id,
              at,
              vfxKind: sumBuff.effects.summonKind === 'turret' ? 'turret' : 'skeleton',
              color: sumBuff.effects.summonKind === 'turret' ? '#38bdf8' : '#a855f7',
              icon: sumBuff.icon,
              label: sumBuff.name,
              isRanged: sumBuff.effects.summonKind === 'turret',
              category: 'buff',
              targetPos: { lat: nearest.lat, lng: nearest.lng },
              damage: dmg,
              isCrit: false,
            });
          }
        }
      }

      if (next) setS(next);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [hasActiveSummonOrRegen, entities, capacity, setS, recordCodexResource, recordCodexBoss]);
  const construct = useCallback((kind: 'palisade' | 'outpost') => {
    const result = buildStructure(ref.current, kind, enabledRef.current);
    if (result.ok === false) { toast.warning(result.reason); return; }
    const aff = applyEnergyGain(result.state.affinityState ?? defaultAffinityState(), {
      energy: 'machinery',
      amount: 5,
      reason: 'build_structure',
    }).next;
    setS({ ...result.state, affinityState: aff });
    toast.success(kind === 'palisade' ? '목책을 세웠습니다' : '전진기지를 세웠습니다');
  }, [setS]);
  const moveOutpost = useCallback(() => {
    const result = relocateOutpost(ref.current, enabledRef.current);
    if (result.ok === false) { toast.warning(result.reason); return; }
    setS(result.state);
    toast.success('전진기지를 현재 위치로 옮겼습니다');
  }, [setS]);
  const tame = useCallback((id: string) => {
    const p = ref.current;
    const e = entities.find(e => e.id === id && e.kind === 'creature');
    if (!e || e.kind !== 'creature' || p.depleted[id]) { toast.warning('늑대가 더 이상 이곳에 없습니다'); return; }
    const result = tameWolf(p, e, p.damage[id] ?? 0, Date.now(), enabledRef.current, Math.random());
    if (result.ok === false) { toast.warning(result.reason); return; }
    setS(result.tamed ? { ...result.state, depleted: { ...p.depleted, [id]: Date.now() } } : result.state);
    toast(result.tamed ? '늑대가 동료가 되었습니다' : '늑대가 거부했습니다. 재료가 소모되었습니다');
  }, [entities, setS]);
  const recruit = useCallback((kind: 'gatherer' | 'rescued', shaman?: Landmark) => {
    const result = recruitCompanion(ref.current, kind, Date.now(), enabledRef.current, shaman?.kind === 'shaman' ? shaman : undefined);
    if (result.ok === false) { toast.warning(result.reason); return; }
    setS(result.state); toast.success('새로운 NPC 동료를 맞았습니다');
  }, [setS]);
  const collectWork = useCallback(() => {
    const result = collectCompanionWork(ref.current, Date.now(), enabledRef.current);
    if (result.ok === false) { toast.warning(result.reason); return; }
    setS(result.state); toast.success('동료가 모은 재료를 창고에 보관했습니다');
  }, [setS]);
  /** Apply externally settled storage changes (e.g. vassal tribute in/out). */
  const adjustStorage = useCallback((add: Stack[], remove: Stack[] = []) => {
    const p = ref.current;
    const left = remove.length ? removeStacks(p.storage, remove) : p.storage;
    if (!left) return false;
    setS({ ...p, storage: addStacks(left, add) });
    return true;
  }, [setS]);

  const setPlayerLevel = useCallback((lvl: number) => {
    const targetLevel = Math.max(1, Math.min(100, Math.floor(lvl)));
    setS(prev => {
      let nextState: WorldSave = { ...prev, level: targetLevel, xp: 0 };
      if (targetLevel >= 5 && !prev.languageLearned) {
        nextState.languageQuestAccepted = true;
      }
      const maxHpVal = maxHpOf(nextState);
      nextState.hp = maxHpVal;
      return nextState;
    });
    setTimeout(flushSave, 0);
    toast.success(`플레이어 레벨이 Lv.${targetLevel}(으)로 변경되었습니다!`);
  }, [setS, flushSave]);

  const addStorageItems = useCallback((items: Stack[], target: 'storage' | 'backpack' = 'storage') => {
    setS(prev => {
      if (target === 'backpack') {
        return { ...prev, backpack: addStacks(prev.backpack ?? [], items) };
      }
      return { ...prev, storage: addStacks(prev.storage ?? [], items) };
    });
    setTimeout(flushSave, 0);
    toast.success(`${target === 'backpack' ? '배낭' : '창고'}에 아이템이 지급되었습니다!`);
  }, [setS, flushSave]);

  const addGearItems = useCallback((itemIds: ItemId[], quality: Quality = 'NORMAL') => {
    setS(prev => {
      const newGears: GearInstance[] = itemIds.map(itemId => {
        const it = ITEMS[itemId];
        const dur = it?.durability ?? 50;
        return {
          uid: crypto.randomUUID(),
          itemId,
          quality,
          durability: dur,
          maxDurability: dur,
        };
      });
      return { ...prev, gear: [...(prev.gear ?? []), ...newGears] };
    });
    setTimeout(flushSave, 0);
    toast.success('새로운 장비/도구가 인벤토리에 지급되었습니다!');
  }, [setS, flushSave]);

  const grantPresetPackage = useCallback((packageKey: 'starter' | 'civilization' | 'ancient' | 'food') => {
    let items: Stack[] = [];
    let gearIds: ItemId[] = [];
    let label = '';

    if (packageKey === 'starter') {
      label = '기초 생존 패키지';
      items = [
        { itemId: 'log', count: 100 },
        { itemId: 'flint', count: 100 },
        { itemId: 'branch', count: 100 },
        { itemId: 'flint', count: 50 },
        { itemId: 'fiber', count: 50 },
        { itemId: 'cooked_meat', count: 30 },
        { itemId: 'arrow', count: 50 },
        { itemId: 'sling_stone', count: 50 },
      ];
      gearIds = ['stone_pickaxe', 'hand_axe', 'flint_spear', 'bone_bow', 'hide_armor'];
    } else if (packageKey === 'civilization') {
      label = '청동/철기 문명 패키지';
      items = [
        { itemId: 'copper_ingot', count: 50 },
        { itemId: 'tin_ore', count: 50 },
        { itemId: 'bronze_ingot', count: 50 },
        { itemId: 'steel_ingot', count: 50 },
        { itemId: 'coal', count: 60 },
        { itemId: 'obsidian', count: 30 },
        { itemId: 'leather', count: 30 },
        { itemId: 'cooked_meat', count: 50 },
        { itemId: 'arrow', count: 100 },
      ];
      gearIds = ['obsidian_pickaxe', 'obsidian_axe', 'bronze_sword', 'iron_sword', 'bronze_shield'];
    } else if (packageKey === 'ancient') {
      label = '강철/고대 보석 패키지';
      items = [
        { itemId: 'steel_ingot', count: 50 },
        { itemId: 'jade', count: 30 },
        { itemId: 'ruby', count: 20 },
        { itemId: 'sapphire', count: 20 },
        { itemId: 'amber', count: 20 },
        { itemId: 'dragon_scale', count: 10 },
        { itemId: 'poison_gland', count: 10 },
        { itemId: 'coal', count: 100 },
        { itemId: 'arrow', count: 150 },
      ];
      gearIds = ['steel_pickaxe', 'steel_axe', 'steel_sword', 'iron_shield', 'jade_amulet'];
    } else if (packageKey === 'food') {
      label = '풍족한 식량 패키지';
      items = [
        { itemId: 'cooked_meat', count: 50 },
        { itemId: 'jerky', count: 50 },
        { itemId: 'jerky', count: 50 },
        { itemId: 'waterskin', count: 10 },
      ];
      gearIds = [];
    }

    const newGears: GearInstance[] = gearIds.map(itemId => {
      const it = ITEMS[itemId];
      const dur = it?.durability ?? 60;
      return {
        uid: crypto.randomUUID(),
        itemId,
        quality: packageKey === 'ancient' ? 'MASTERWORK' : 'NORMAL',
        durability: dur,
        maxDurability: dur,
      };
    });

    setS(prev => ({
      ...prev,
      storage: addStacks(prev.storage ?? [], items),
      gear: [...(prev.gear ?? []), ...newGears],
    }));
    setTimeout(flushSave, 0);
    toast.success(`${label}가 창고 및 인벤토리에 지급되었습니다!`);
  }, [setS, flushSave]);

  const clearStorage = useCallback(() => {
    setS(prev => ({ ...prev, storage: [] }));
    setTimeout(flushSave, 0);
    toast.success('창고가 비워졌습니다.');
  }, [setS, flushSave]);
  const withdraw = useCallback((itemId: ItemId, count = 1) => {
    const p = ref.current;
    if (!enabledRef.current || !atWorkshop(p)) { toast.warning('거점 안에서만 꺼낼 수 있습니다'); return; }
    const owned = countOf(p.storage, itemId);
    const maxByWeight = ITEMS[itemId].weight > 0
      ? Math.floor(Math.max(0, capacity - stackWeight(p.backpack)) / ITEMS[itemId].weight)
      : owned;
    const qty = Math.max(1, Math.min(owned, maxByWeight, Math.floor(count) || 1));
    if (maxByWeight <= 0) { toast.warning(tRef.current('toast.bagTooHeavy')); return; }
    const storage = removeStacks(p.storage, [{ itemId, count: qty }]);
    if (!storage) return;
    setS({ ...p, storage, backpack: addStacks(p.backpack, [{ itemId, count: qty }]), packedItems: [...new Set([...(p.packedItems ?? []), itemId])] });
    setTimeout(flushSave, 0);
  }, [capacity, setS, flushSave]);

  const storeOne = useCallback((itemId: ItemId, count = 1) => {
    const p = ref.current;
    if (!enabledRef.current || !atWorkshop(p)) { toast.warning('거점 안에서만 보관할 수 있습니다'); return; }
    if (!canStoreEraStack(p, [{ itemId, count }])) { toast.warning('창고 적재 공간이 부족합니다. 곡창을 건설하면 50% 늘어납니다.'); return; }
    const moved = transferStack(p.backpack, p.storage, itemId, count);
    if (!moved) { toast.warning('보관할 수량을 다시 확인하세요'); return; }
    setS({ ...p, backpack: moved.source, storage: moved.destination });
    setTimeout(flushSave, 0);
    toast.success(`${ITEMS[itemId].name} ${count}개를 창고로 옮겼습니다`);
  }, [setS, flushSave]);
  const storePacked = useCallback(() => {
    if (!enabledRef.current || !atWorkshop(ref.current)) return;
    setS(p => ({ ...p, packedItems: [] }));
  }, [setS]);

  const reset = useCallback(() => { setS(fresh(ref.current.pos)); }, [setS]);

  /** Discard selected backpack stacks; counts are clamped to what is held. */
  const dropItems = useCallback((drops: Stack[]) => {
    const p = ref.current;
    const valid = drops
      .map(d => ({ itemId: d.itemId, count: Math.min(Math.floor(d.count), p.backpack.find(b => b.itemId === d.itemId)?.count ?? 0) }))
      .filter(d => validStackCount(d.count, countOf(p.backpack, d.itemId)));
    if (!valid.length) return;
    const left = removeStacks(p.backpack, valid);
    if (!left) { toast.error('버릴 수량을 다시 확인하세요'); return; }
    setS({ ...p, backpack: left });
    toast.success(`${valid.reduce((n, d) => n + d.count, 0)}개를 버렸습니다`);
  }, [setS]);

  /** Apply external damage (e.g. another player's attack or ambient wild mob ambush), reduced by worn armor. */
  const takeDamage = useCallback((amount: number, ambush = false) => {
    const p = ref.current;
    // Strict 50m Safe Zone immunity around Main Base & Forward Bases against ambient world mob attacks.
    if (ambush) {
      const baseRadius = p.base ? BASE_LEVELS[p.base.level].radiusM : undefined;
      if (isInsideSafeZone(p.pos.lat, p.pos.lng, p.base, p.outpost, baseRadius).inSafeZone) {
        return;
      }
    }
    if (ambush && escortReady(p.tribe, Date.now(), !!p.observedExpedition?.mercenary)) {
      amount = escortAmbushDamage(amount, Math.random(), p.tribe?.classId);
      if (amount <= 0) { toast.success('동행 부족민이 기습을 막아냈어요!'); return; }
      toast.info('동행 부족민이 기습 피해를 줄였어요');
    }
    if (atMainBase(p) && p.palisade) {
      amount = applyTribeWallDefense(amount, true, p.tribe?.count ?? 0, p.tribe?.classId);
    }
    const armorGear = resolveLoadout(p.gear, p.equipped, p.level).armor;
    const dmg = Math.max(1, Math.round(amount) - (armorGear ? Math.round((ITEMS[armorGear.itemId].armor?.def ?? 0) * gearMult(armorGear)) : 0) - (p.techs.includes('iron_skin') ? ironSkinDef(techLevel(p.techLevels, 'iron_skin')) : 0));
    const hp = p.hp - dmg;
    setS(hp <= 0 ? die({ ...p, hp }) : { ...p, hp });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setS]);

  /** Clears combat engagement locks for wild mobs that were leashed back out of a 50m Safe Zone. */
  const clearMobAggro = useCallback((mobIds: string[]) => {
    if (!mobIds.length) return;
    setS((p) => {
      let changed = false;
      const nextDamage = { ...p.damage };
      for (const id of mobIds) {
        if (id in nextDamage) {
          delete nextDamage[id];
          changed = true;
        }
      }
      return changed ? { ...p, damage: nextDamage } : p;
    });
  }, [setS]);

  const upgradeSkill = useCallback((id: ActiveSkill) => {
    const p = ref.current;
    if (!p.techs.includes(id)) { toast.warning('기술을 먼저 배우세요'); return; }
    const lv = skillLevel(p.skillLevels, id);
    const cost = skillUpgradeCost(lv);
    if (!cost) { toast('이미 최고 레벨입니다'); return; }
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error(`재료 부족: ${fmt(cost)}`); return; }
    setS({ ...paid, skillLevels: { ...p.skillLevels, [id]: lv + 1 } });
    toast.success(`${ACTIVE_SKILLS[id].name} Lv.${lv + 1}`);
  }, [setS]);
  // ---- Mysterious Altar (lost-tech branch) ----
  const machineryEnergy = s.affinityState?.energies?.machinery ?? 0;
  useEffect(() => {
    if (s.mysteriousAltarUnlocked || !shouldUnlockAltar(machineryEnergy)) return;
    // Zero wild-drop rule: the Shaman hands over the fragment when the quest opens.
    setS(p => ({ ...p, mysteriousAltarUnlocked: true, storage: fragmentCount([p.backpack, p.storage]) > 0 ? p.storage : addStacks(p.storage, [{ itemId: 'unknown_artifact_fragment', count: 1 }]) }));
    toast.success('🔩 히든 퀘스트 「붉게 녹슨 쇳조각」', { description: '주술사가 [알 수 없는 유물 파편]을 건넸습니다. 거점에 신비한 제단을 세워 보세요.' });
  }, [machineryEnergy, s.mysteriousAltarUnlocked, setS]);
  // Sub-energy hidden omens: announce each newly crossed threshold once.
  const omenIds = unlockedHiddenQuestIds(s.affinityState?.energies).join(',');
  useEffect(() => {
    if (!omenIds) return;
    const seen = new Set(s.hiddenOmensSeen ?? []);
    const fresh = omenIds.split(',').filter(id => !seen.has(id));
    if (!fresh.length) return;
    fresh.forEach(id => {
      const q = SUB_ENERGY_HIDDEN_QUESTS.find(x => x.id === id);
      if (q) toast.success(`✨ 히든 징조 「${q.title}」`, { description: `주술사가 무언가를 알아챈 듯합니다. (${q.objective})` });
    });
    setS(p => ({ ...p, hiddenOmensSeen: [...new Set([...(p.hiddenOmensSeen ?? []), ...fresh])] }));
  }, [omenIds, s.hiddenOmensSeen, setS]);
  // Searchlight drains 1⚡ per minute while on; empties fall back gracefully.
  const searchlightOn = !!s.activeElectricGadgets?.includes('arc_searchlight');
  useEffect(() => {
    if (!searchlightOn) return;
    const id = window.setInterval(() => {
      setS(p => {
        const left = spendCharge(p.electricCharge ?? 0, SEARCHLIGHT_COST_PER_MIN);
        if (left === null) {
          toast(translateWorld(detectInitialLanguage(), 'combat.needCharge'));
          return { ...p, activeElectricGadgets: (p.activeElectricGadgets ?? []).filter(g => g !== 'arc_searchlight') };
        }
        return { ...p, electricCharge: left };
      });
    }, 60_000);
    return () => window.clearInterval(id);
  }, [searchlightOn, setS]);
  const buildMysteriousAltar = useCallback(() => {
    const p = ref.current;
    if (!p.mysteriousAltarUnlocked || p.mysteriousAltarBuilt) return false;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('정확한 GPS 신호가 있는 본거지에서 세우세요'); return false; }
    const paidPart = payCost(p, MYSTERIOUS_ALTAR_COST);
    const paid = paidPart ? { ...p, ...paidPart } : null;
    if (!paid) { toast.error(`재료 부족: ${fmt(MYSTERIOUS_ALTAR_COST)}`); return false; }
    setS({ ...paid, mysteriousAltarBuilt: true });
    toast.success('⚡ 신비한 제단이 깨어났습니다. 녹슨 쇳덩이에서 푸른 불꽃이 튑니다!');
    return true;
  }, [setS]);
  const craftMysteriousTech = useCallback((recipeId: string) => {
    const p = ref.current;
    const r = MYSTERIOUS_RECIPES.find(x => x.id === recipeId);
    if (!r || !p.mysteriousAltarBuilt) return false;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('본거지의 신비한 제단 앞에서 조립하세요'); return false; }
    if (r.requiresDynamo && !p.mysteriousRelics?.includes('dynamo_cell')) { toast.warning('번개의 심장이 먼저 필요합니다'); return false; }
    if ('relic' in r.output && p.mysteriousRelics?.includes(r.output.relic)) { toast('이미 가지고 있습니다'); return false; }
    const paidPart = payCost(p, r.cost);
    const paid: WorldSave | null = paidPart ? { ...p, ...paidPart } : null;
    if (!paid) { toast.error(`재료 부족: ${fmt(r.cost)}`); return false; }
    const next: WorldSave = 'relic' in r.output
      ? { ...paid, mysteriousRelics: [...(paid.mysteriousRelics ?? []), r.output.relic] }
      : { ...paid, storage: addStacks(paid.storage, [r.output.item]) };
    setS(next);
    toast.success(`🔧 [${r.name}] 조립 완료!`, { description: 'item' in r.output ? '창고에 보관했습니다.' : undefined });
    return true;
  }, [setS]);
  const crankElectric = useCallback(() => {
    const p = ref.current;
    if (!p.mysteriousRelics?.includes('dynamo_cell')) { toast.warning('번개의 심장이 필요합니다'); return false; }
    const key = 'electric_crank';
    const until = p.cooldowns?.[key] ?? 0;
    if (until > Date.now()) { toast(`손잡이가 뜨겁습니다 · ${Math.ceil((until - Date.now()) / 1000)}초 후`); return false; }
    setS({ ...p, electricCharge: clampCharge((p.electricCharge ?? 0) + CRANK_CHARGE), cooldowns: { ...(p.cooldowns ?? {}), [key]: Date.now() + CRANK_COOLDOWN_MS } });
    return true;
  }, [setS]);
  const toggleElectricGadget = useCallback((id: ElectricGadgetId) => {
    const p = ref.current;
    if (!p.mysteriousRelics?.includes(id)) return;
    const on = p.activeElectricGadgets?.includes(id);
    if (!on && (p.electricCharge ?? 0) <= 0) toast(translateWorld(detectInitialLanguage(), 'combat.needCharge'));
    setS({ ...p, activeElectricGadgets: on ? (p.activeElectricGadgets ?? []).filter(g => g !== id) : [...(p.activeElectricGadgets ?? []), id] });
  }, [setS]);
  const toggleMusket = useCallback(() => {
    const p = ref.current;
    if (!p.musketArmed && !p.backpack.some(x => x.itemId === 'mystic_musket')) { toast.warning('배낭에 신비의 살이 없습니다'); return; }
    setS({ ...p, musketArmed: !p.musketArmed });
    toast(p.musketArmed ? '신비의 살을 내려놓았습니다' : '💥 신비의 살 장전! 다음 공격에 발사합니다');
  }, [setS]);

  const buildAltar = useCallback(() => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('정확한 GPS 신호가 있는 본거지에서 세우세요'); return; }
    if (p.altar) return;
    if ((p.base?.level ?? 0) < 2) { toast.warning('뼈 움막을 먼저 완공하세요'); return; }
    const paid = payAccessible(p, ALTAR_COST);
    if (!paid) { toast.error(`재료 부족: ${fmt(ALTAR_COST)}`); return; }
    const aff = applyEnergyGain(paid.affinityState ?? defaultAffinityState(), {
      energy: 'machinery',
      amount: 5,
      reason: 'build_altar',
    }).next;
    setS({ ...paid, altar: true, affinityState: aff });
    toast.success('제단을 세웠습니다. 이제 발명할 수 있어요');
  }, [setS]);
  /** Consumes the materials and adds one invented item as equipped gear. */
  const invent = useCallback((input: InventionInput, naming?: { name: string; desc: string; masterwork?: boolean; ranged?: boolean }) => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('본거지 연구 시설 앞에서 발명하세요'); return null; }
    const check = checkFacility(input, !!p.altar);
    if (check.ok === false) return null;
    const cost = Object.entries(input.materials).filter(([, q]) => q > 0).map(([itemId, count]) => ({ itemId: itemId as ItemId, count }));
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error('재료가 부족합니다 (배낭 또는 창고)'); return null; }
    const id = inventionId(check.hash);
    const known = (p.inventions ?? []).find(x => x.id === id);
    const inv: InventedItem = known ?? { id, hash: check.hash, name: naming?.name ?? id, desc: naming?.desc ?? '', category: input.category, materials: input.materials, heat: input.heat, sacred: input.sacred, masterwork: naming?.masterwork, ranged: naming?.ranged, power: check.power, createdAt: Date.now() };
    const inventions = known ? p.inventions ?? [] : [...(p.inventions ?? []), inv];
    registerInventions(inventions);
    const g: GearInstance = { uid: crypto.randomUUID(), itemId: id as ItemId, quality: naming?.masterwork ? 'MASTERWORK' : 'NORMAL', durability: Math.round(INVENTED_DURABILITY * eraBenefits(p).gearDurability), maxDurability: Math.round(INVENTED_DURABILITY * eraBenefits(p).gearDurability) };
    const aff = applyEnergyGain(paid.affinityState ?? defaultAffinityState(), {
      energy: 'machinery',
      amount: 6,
      reason: 'invent',
    }).next;
    setS({ ...paid, inventions, gear: [...paid.gear, g], affinityState: aff });
    toast.success(`${inv.name} 완성! 배낭에 담았어요`, { description: known ? '알려진 발명품을 다시 만들었습니다' : '제작 탭에 레시피가 등록되었어요. 배낭에서 착용할 수 있어요' });
    return inv;
  }, [setS]);

  /** Melt one gear piece with catalysts into a new reforged item; keeps uid (equip slot) and plus level. */
  const reforgeGear = useCallback((uid: string, catalysts: Record<string, number>, naming: { name: string; desc: string; analysis?: string; grade?: ReforgeGrade }) => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !p.altar) { toast.warning('본거지 제단에서 재련하세요'); return null; }
    const g = p.gear.find(x => x.uid === uid);
    const baseDef = g && ITEMS[g.itemId];
    const category = gearCategory(baseDef);
    if (!g || !baseDef || !category) return null;
    if (Object.keys(catalysts).length > REFORGE_SLOTS) return null;
    const check = checkFacility({ category, materials: catalysts, heat: true, sacred: true }, true);
    if (check.ok === false) { toast.error('촉매 조합이 맞지 않습니다'); return null; }
    const cost = Object.entries(catalysts).filter(([, q]) => q > 0).map(([itemId, count]) => ({ itemId: itemId as ItemId, count }));
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error('촉매가 부족합니다 (배낭 또는 창고)'); return null; }
    const grade: ReforgeGrade = naming.grade ?? 'normal';
    const hash = `reforge:${g.itemId}:${check.hash}:${grade}`;
    const id = inventionId(hash);
    const known = (p.inventions ?? []).find(x => x.id === id);
    const basePower = gearBasePower(baseDef);
    const inv: InventedItem = known ?? { id, hash, name: naming.name, desc: naming.desc, analysis: naming.analysis, category, materials: catalysts, heat: true, sacred: true, grade, ranged: baseDef.weapon?.ranged, basePower, baseTier: baseDef.tool ? Math.max(baseDef.tool.chop, baseDef.tool.mine) : undefined, reforgedFrom: g.itemId, power: reforgePower(category, basePower, check.power, grade), createdAt: Date.now() };
    const inventions = known ? p.inventions ?? [] : [...(p.inventions ?? []), inv];
    registerInventions(inventions);
        setS({ ...paid, inventions, gear: paid.gear.map(x => x.uid === uid ? { ...x, itemId: id as ItemId, quality: 'NORMAL', durability: Math.round(INVENTED_DURABILITY * eraBenefits(p).gearDurability), maxDurability: Math.round(INVENTED_DURABILITY * eraBenefits(p).gearDurability) } : x) });
    toast.success(`${grade === 'legend' ? '레전드 등급! ' : grade === 'masterwork' ? '명품 등급! ' : ''}${baseDef.name} → ${inv.name} 재련 완료!`, { description: g.plus ? `강화 +${g.plus} 단계는 그대로 이어집니다` : '착용 중이었다면 그대로 착용됩니다' });
    return inv;
  }, [setS]);

  /** Reinforce one gear piece at the altar (+15% stats per level, max +5). */
  const upgradeGear = useCallback((uid: string) => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !p.altar) { toast.warning('본거지 제단에서 강화하세요'); return; }
    const g = p.gear.find(x => x.uid === uid);
    const cost = g && upgradeCost(g);
    if (!g || !cost) return;
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error('강화 재료가 부족합니다 (배낭 또는 창고)'); return; }
    const plus = (g.plus ?? 0) + 1;
    setS({ ...paid, gear: paid.gear.map(x => x.uid === uid ? { ...x, plus, durability: x.maxDurability } : x) });
    toast.success(`${ITEMS[g.itemId].name} +${plus} 강화 성공!`, { description: `능력치 +${Math.round(plus * 15)}% · 내구도 회복` });
  }, [setS]);

  /** Re-make a known invention from its recorded materials (no invention credit). */
  const craftInvention = useCallback((id: string) => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('본거지 안에서 제작하세요'); return; }
    const inv = (p.inventions ?? []).find(x => x.id === id);
    if (!inv) return;
    const cost = Object.entries(inv.materials).filter(([, q]) => q > 0).map(([itemId, count]) => ({ itemId: itemId as ItemId, count }));
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error('재료가 부족합니다 (배낭 또는 창고)'); return; }
    const g: GearInstance = { uid: crypto.randomUUID(), itemId: id as ItemId, quality: 'NORMAL', durability: Math.round(INVENTED_DURABILITY * eraBenefits(p).gearDurability), maxDurability: Math.round(INVENTED_DURABILITY * eraBenefits(p).gearDurability) };
    setS({ ...paid, gear: [...paid.gear, g] });
    toast.success(`${inv.name} 제작 완료! 배낭에 담았어요`);
  }, [setS]);

  const equip = useCallback((slot: GearSlot, uid: string | null) => {
    setS(p => ({ ...p, equipped: equipInSlot(p.equipped, slot, uid) }));
  }, [setS]);

  const dropGear = useCallback((uid: string) => {
    setS(p => ({
      ...p,
      gear: p.gear.filter(x => x.uid !== uid),
      equipped: Object.fromEntries(Object.entries(p.equipped ?? {}).filter(([_, v]) => v !== uid)),
    }));
  }, [setS]);

  const storeGear = useCallback((uid: string) => {
    setS(p => {
      const item = p.gear.find(x => x.uid === uid);
      if (!item) return p;
      return {
        ...p,
        gear: p.gear.filter(x => x.uid !== uid),
        storedGear: [...(p.storedGear ?? []), item],
        equipped: Object.fromEntries(Object.entries(p.equipped ?? {}).filter(([_, v]) => v !== uid)),
      };
    });
    setTimeout(flushSave, 0);
  }, [setS, flushSave]);

  const retrieveGear = useCallback((uid: string) => {
    setS(p => {
      const item = (p.storedGear ?? []).find(x => x.uid === uid);
      if (!item) return p;
      return {
        ...p,
        storedGear: (p.storedGear ?? []).filter(x => x.uid !== uid),
        gear: [...p.gear, item],
      };
    });
    setTimeout(flushSave, 0);
  }, [setS, flushSave]);

  const pickEgg = useCallback((egg: EggSpawn) => {
    const p = ref.current;
    if (!enabledRef.current) { toast.warning('정확한 GPS 신호를 기다려 주세요.'); return false; }
    const now = Date.now();
    if (now - (p.depleted[egg.id] ?? -Infinity) < EGG_RESPAWN_MS) { toast.info('이 자리의 알은 이미 주웠어요. 내일 다시 와 보세요.'); return false; }
    const allowedDist = eggReachRadius(p.techs, p.techLevels) + getPlayerReachBonusM(p.classSkills);
    if (distanceM(p.pos, egg) > allowedDist) { toast.warning(`${allowedDist}m 안으로 다가가세요`); return false; }
    setS({ ...p, backpack: addStacks(p.backpack, [{ itemId: 'dino_egg', count: 1 }]), depleted: { ...p.depleted, [egg.id]: now },
      dinoEggs: [...(p.dinoEggs ?? []), newEgg(`${egg.id}:${now}`, p.walkSteps ?? 0, Math.random())] });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(200);
    toast.success('신비한 픽셀 공룡 알을 주웠어요!', { description: '정해진 거리만큼 걸은 뒤 거점에 오면 부화해요.' });
    return true;
  }, [setS]);
  const hatchEgg = useCallback((eggId: string) => {
    const p = ref.current;
    const egg = (p.dinoEggs ?? []).find(e => e.id === eggId);
    if (!egg) return null;
    const codexProg = computeCodexProgress(p.codex);
    const sandalsDiscount = p.classSkills?.includes('straw_sandals') ? 20 : 0;
    const discount = (codexProg.hatchDiscountPct ?? 0) + sandalsDiscount;
    const needM = Math.round(eggNeedM(egg) * (1 - discount / 100) / eraBenefits(p).petGrowthMult);
    const walked = eggWalkedM(egg, p.walkSteps ?? 0);
    if (!enabledRef.current || !atWorkshop(p) || walked < needM) return null;
    const fromPack = removeStacks(p.backpack, [{ itemId: 'dino_egg', count: 1 }]);
    const fromStore = fromPack ? null : removeStacks(p.storage, [{ itemId: 'dino_egg', count: 1 }]);
    if (!fromPack && !fromStore) return null;
    const baby = babyFor(egg);
    const pets = p.pets ?? [];
    setS({ ...p, backpack: fromPack ?? p.backpack, storage: fromStore ?? p.storage, dinoEggs: (p.dinoEggs ?? []).filter(e => e.id !== eggId), pets: [...pets, hatchPet(crypto.randomUUID(), baby.id, baby.name, pets)], babyDinos: [], lastTickAt: Date.now() });
    recordCodexPet(baby.id);
    setTimeout(flushSave, 0);
    return baby;
  }, [setS, recordCodexPet, flushSave]);
  const petAccess = () => {
    const p = ref.current;
    if (!atWorkshop(p) || (!enabledRef.current && !options.indoor)) { toast.warning('거점 안에서 펫을 관리하세요'); return null; }
    return p;
  };
  const mergePets = useCallback((first: string, second: string): OwnedPet | null => {
    const p = petAccess(); if (!p) return null;
    const result = fusePets(p.pets ?? [], first, second, crypto.randomUUID());
    if (!result) { toast.warning('잠금 해제된 같은 종류·같은 레벨 펫 두 마리가 필요합니다'); return null; }
    setS({ ...p, pets: result.pets, lastTickAt: Date.now() });
    recordCodexPet(result.pet.speciesId);
    setTimeout(flushSave, 0);
    return result.pet;
  }, [setS, options.indoor, recordCodexPet, flushSave]);
  const togglePetDeploy = useCallback((uid: string) => {
    const p = petAccess(); if (!p) return;
    const maxGuards = maxGuardSlotsFor(p.affinityState?.totals?.divinity ?? 0);
    const pets = deployPet(p.pets ?? [], uid, maxGuards);
    if (!pets) { toast.warning(`수호 펫은 최대 ${maxGuards}마리입니다`); return; }
    setS({ ...p, pets, lastTickAt: Date.now() });
  }, [setS, options.indoor]);
  const assignPetRole = useCallback((uid: string, role: PetRole) => {
    const p = petAccess(); if (!p) return;
    const nowAt = Date.now();
    if (role === 'hunt') {
      const todayKey = getTodayKey(nowAt);
      const usedHunts = p.petAutoHuntDay === todayKey ? (p.petAutoHuntCount ?? 0) : 0;
      if (usedHunts >= PET_DAILY_AUTO_HUNT_LIMIT) {
        toast.warning(`오늘의 공룡 자동 사냥(${PET_DAILY_AUTO_HUNT_LIMIT}/${PET_DAILY_AUTO_HUNT_LIMIT}회)을 모두 완료했습니다.`, {
          id: 'pet-auto-hunt-limit',
          description: '내일 자정(00:00)에 초기화됩니다. (직접 플레이하는 🦖 공룡 탐험대 사냥은 무제한 가능!)',
        });
        return;
      }
    }
    const maxGuards = maxGuardSlotsFor(p.affinityState?.totals?.divinity ?? 0);
    const pets = setPetRole(p.pets ?? [], uid, role, nowAt, maxGuards);
    if (!pets) { toast.warning(role === 'guard' ? `거점 지키기는 최대 ${maxGuards}마리예요` : `따라다니기는 최대 ${PET_FOLLOW_SLOTS}마리예요`); return; }
    setS({ ...p, pets, lastTickAt: nowAt });
  }, [setS, options.indoor]);
  const feedPet = useCallback((uid: string) => {
    const p = ref.current;
    const pet = (p.pets ?? []).find(x => x.uid === uid); if (!pet) return;
    const max = petStats(pet.level, eraBenefits(p).petGrowthMult * eraBenefits(p).tribeBuff).maxHp;
    if (pet.hp >= max) { toast('체력이 이미 가득해요'); return; }
    const id = CREW_HEAL_FOODS.find(f => (p.storage.find(x => x.itemId === f)?.count ?? 0) > 0);
    if (!id) { toast.warning('창고에 고기나 과일이 없어요'); return; }
    const storage = removeStacks(p.storage, [{ itemId: id, count: 1 }]); if (!storage) return;
    const gain = crewHealGain(id, max);
    setS({ ...p, storage, pets: (p.pets ?? []).map(x => x.uid === uid ? { ...x, hp: Math.min(max, x.hp + gain) } : x), lastTickAt: Date.now() });
    toast.success(`${ITEMS[id]?.name ?? id} 1개를 먹였어요 · 체력 +${gain}`);
  }, [setS]);
  // Hunting pets bring loot to storage (strictly capped at PET_DAILY_AUTO_HUNT_LIMIT = 2 trips/day, then auto-rest).
  useEffect(() => {
    const p = ref.current;
    if (!p.pets?.some(x => petRole(x) === 'hunt')) return;
    const nowAt = Date.now();
    const todayKey = getTodayKey(nowAt);
    const usedHunts = p.petAutoHuntDay === todayKey ? (p.petAutoHuntCount ?? 0) : 0;
    const remaining = Math.max(0, PET_DAILY_AUTO_HUNT_LIMIT - usedHunts);
    const r = settlePetHunts(p.pets, nowAt, remaining);
    if (!r.trips && r.pets.every((x, i) => x === p.pets![i])) return;
    const nextCount = Math.min(PET_DAILY_AUTO_HUNT_LIMIT, usedHunts + r.trips);
    setS(q => ({
      ...q,
      pets: r.pets,
      storage: r.loot.length ? addStacks(q.storage, r.loot) : q.storage,
      petAutoHuntDay: todayKey,
      petAutoHuntCount: nextCount,
    }));
    if (r.trips > 0) {
      if (nextCount >= PET_DAILY_AUTO_HUNT_LIMIT) {
        toast.success(`🦖 공룡 자동 사냥 완료 (${nextCount}/${PET_DAILY_AUTO_HUNT_LIMIT}회) · 거점 휴식으로 전환됩니다!`, {
          id: 'pet-auto-hunt-return',
          description: r.loot.length ? `창고 보관: ${fmt(r.loot)} · 직접 지휘하는 공룡 탐험대는 무제한 가능` : undefined,
        });
      } else {
        toast.success(`🦖 사냥 나간 공룡 귀환 (${nextCount}/${PET_DAILY_AUTO_HUNT_LIMIT}회) · 창고: ${fmt(r.loot)}`, {
          id: 'pet-auto-hunt-return',
        });
      }
    }
  }, [now, setS]);
  const togglePetLock = useCallback((uid: string) => {
    const p = petAccess(); if (!p) return;
    setS({ ...p, pets: (p.pets ?? []).map(pet => pet.uid === uid ? { ...pet, locked: !pet.locked } : pet), lastTickAt: Date.now() });
  }, [setS, options.indoor]);

  const permadeathPet = useCallback((uid: string) => {
    const p = ref.current;
    const target = (p.pets ?? []).find(pt => pt.uid === uid);
    if (!target) return;
    const pName = petById(target.speciesId)?.name ?? target.name;
    const painAff = applyEnergyGain(p.affinityState ?? defaultAffinityState(), {
      energy: 'pain',
      amount: 15,
      reason: 'death',
    }).next;
    setS({
      ...p,
      pets: (p.pets ?? []).filter(pt => pt.uid !== uid),
      affinityState: painAff,
      lastTickAt: Date.now(),
    });
    toast.error(`💀 ${pName} (Lv.${target.level})이(가) 체력 0이 되어 영구 소멸했습니다!`);
  }, [setS]);

  const updatePetHp = useCallback((uid: string, hp: number) => {
    setS(p => {
      const codexHpBonus = computeCodexProgress(p.codex).petHpBonusPct ?? 0;
      return {
        ...p,
        pets: (p.pets ?? []).map(pt => {
          if (pt.uid !== uid) return pt;
          const maxHp = Math.round(petStats(pt.level, eraBenefits(p).petGrowthMult * eraBenefits(p).tribeBuff).maxHp * (1 + codexHpBonus / 100));
          return { ...pt, hp: Math.max(0, Math.min(maxHp, hp)) };
        }),
        lastTickAt: Date.now(),
      };
    });
  }, [setS]);

  const consumeDinoMeat = useCallback((): boolean => {
    const p = ref.current;
    const paid = payAccessible(p, [{ itemId: 'cooked_meat', count: 1 }]);
    if (!paid) {
      toast.warning('보유한 구운 고기가 없습니다 (배낭 또는 창고)');
      return false;
    }
    setS({ ...paid, lastTickAt: Date.now() });
    return true;
  }, [setS]);

  const settleDinoExpedition = useCallback((lootIn: Stack[], distanceM: number) => {
    let loot = lootIn;
    const p = ref.current;
    const nowAt = Date.now();
    let nextEggs = p.dinoEggs ?? [];
    for (const st of loot) {
      if (st.itemId === 'dino_egg') {
        for (let i = 0; i < st.count; i++) {
          nextEggs = [...nextEggs, newEgg(`dino-exp:${nowAt}:${i}`, p.walkSteps ?? 0, Math.random())];
        }
      }
    }
    if (Math.random() < fragmentDropChance({ kind: 'expedition', distanceM })) {
      loot = [...loot, { itemId: 'unknown_artifact_fragment', count: 1 }];
    }
    const gathered = { ...p.gathered };
    for (const st of loot) gathered[st.itemId] = (gathered[st.itemId] ?? 0) + st.count;
    const xpGain = Math.max(5, Math.round(distanceM * 0.4));
    const next = gainXp(
      {
        ...p,
        storage: addStacks(p.storage, scaledEraLoot(p, loot)),
        dinoEggs: nextEggs,
        gathered,
        expeditionCount: (p.expeditionCount ?? 0) + 1,
        expeditionDistanceM: (p.expeditionDistanceM ?? 0) + distanceM,
        lastTickAt: nowAt,
      },
      xpGain
    );
    setS(next);
    if (loot.length) {
      toast.success(`🏳️ 공룡 탐험대 무사 귀환! (${distanceM}m · 창고: ${fmt(loot)})`);
    } else {
      toast('🏳️ 공룡 탐험대가 거점으로 무사히 후퇴했습니다.');
    }
  }, [setS]);
  const updateInventionCredits = useCallback((credits: InventionCredits) => setS(p => ({ ...p, inventionCredits: credits, inventionWalkMark: credits.walkMeters === 0 ? p.walkSteps ?? 0 : p.inventionWalkMark })), [setS]);

  const placeVillageTile = useCallback((buildingId: VillageBuildingId, x: number, y: number): boolean => {
    const p = ref.current;
    if (!p.base) { toast.warning('먼저 거점을 세우세요'); return false; }
    if (!atWorkshop(p) && !options.indoor) { toast.warning('거점 반경 안에서 건설할 수 있어요'); return false; }
    const v = ensureVillageState(p.village, !!p.altar);
    const check = canPlaceVillageBuilding(v, buildingId, x, y, p.base.level, p.level);
    if (check.ok === false) { toast.warning(check.reason); return false; }
    const def = VILLAGE_BUILDINGS[buildingId];
    const paid0 = payCost(p, def.cost); const paid = paid0 && { ...p, ...paid0 };
    if (!paid) { toast.error(`재료가 부족해요: ${fmt(def.cost)}`); return false; }
    const nextV = placeVillageBuilding(v, buildingId, x, y, crypto.randomUUID());
    const hasPal = nextV.buildings.some(b => VILLAGE_BUILDINGS[b.buildingId].category === 'wall');
    const hasAlt = p.altar || buildingId === 'ancient_altar';
    setS({ ...paid, village: nextV, palisade: p.palisade || hasPal, altar: hasAlt, lastTickAt: Date.now() });
    setTimeout(flushSave, 0);
    toast.success(`${def.icon} ${def.name} 배치 완료!`);
    return true;
  }, [setS, flushSave, options.indoor]);

  const placeCustomVillageTile = useCallback((params: {
    name: string;
    desc: string;
    category: 'fence' | 'tower' | 'building';
    mechanics: BuildingMechanicTag[];
    physics: PhysicalAttributes;
    hp: number;
    materials: Record<string, number>;
    x: number;
    y: number;
  }): boolean => {
    const p = ref.current;
    if (!p.base) { toast.warning('먼저 거점을 세우세요'); return false; }
    const v = ensureVillageState(p.village, !!p.altar);
    const check = canPlaceVillageBuilding(v, 'custom_intent_building', params.x, params.y, p.base.level);
    if (check.ok === false) { toast.warning(check.reason); return false; }
    const costStacks: Stack[] = Object.entries(params.materials)
      .filter(([, count]) => count > 0)
      .map(([itemId, count]) => ({ itemId: itemId as ItemId, count }));
    const paid = payAccessible(p, costStacks);
    if (!paid) { toast.error(`재료가 부족합니다: ${fmt(costStacks)}`); return false; }
    const uid = `custom_b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextV = placeCustomVillageBuilding(v, {
      uid,
      x: params.x,
      y: params.y,
      hp: params.hp,
      customName: params.name,
      customDesc: params.desc,
      customCategory: params.category,
      customMechanics: params.mechanics,
      physics: params.physics,
    });
    const hasPal = nextV.buildings.some(b => b.customMechanics?.includes('WALL_BLOCK') || VILLAGE_BUILDINGS[b.buildingId]?.category === 'wall');
    setS({ ...paid, village: nextV, palisade: p.palisade || hasPal, lastTickAt: Date.now() });
    recordCodexAiInvention({
      id: uid,
      name: params.name,
      type: 'architecture',
      categoryLabel: params.category,
      desc: params.desc,
      createdAt: Date.now(),
      physics: params.physics,
      mechanics: params.mechanics,
      materials: params.materials,
    });
    toast.success(`🏛️ 「${params.name}」 맞춤 건축 완료! (마을 배치됨)`);
    return true;
  }, [setS, recordCodexAiInvention]);

  const craftCustomGear = useCallback((params: {
    name: string;
    desc: string;
    category: 'melee' | 'ranged' | 'tool' | 'armor';
    mechanics: GearMechanicTag[];
    physics: PhysicalAttributes;
    atk?: number;
    def?: number;
    materials: Record<string, number>;
  }): boolean => {
    const p = ref.current;
    const costStacks: Stack[] = Object.entries(params.materials)
      .filter(([, count]) => count > 0)
      .map(([itemId, count]) => ({ itemId: itemId as ItemId, count }));
    const paid = payAccessible(p, costStacks);
    if (!paid) { toast.error(`재료가 부족합니다: ${fmt(costStacks)}`); return false; }

    const inventionCat = params.category === 'armor' ? 'building' : params.category === 'tool' ? 'tool' : 'weapon';
    const hash = `intent_${params.category}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const id = `inv_${hash.slice(0, 10)}`;
    const power = params.category === 'armor' ? (params.def ?? 5) * 3 : (params.atk ?? 12);
    const inv: InventedItem = {
      id,
      hash,
      name: params.name,
      desc: params.desc,
      category: inventionCat,
      materials: params.materials,
      power,
      ranged: params.category === 'ranged' || params.mechanics.includes('RANGED_SNIPE'),
      customMechanics: params.mechanics,
      physics: params.physics,
      createdAt: Date.now(),
    };

    registerInventions([inv]);

    const isEngineer = p.shamanClass === 'engineer' || p.village?.shamanClass === 'engineer';
    const gearDur = Math.round((isEngineer ? INVENTED_DURABILITY * 3 : INVENTED_DURABILITY) * eraBenefits(p).gearDurability);

    const gearPiece: GearInstance = {
      uid: crypto.randomUUID(),
      itemId: id as ItemId,
      quality: 'MASTERWORK',
      durability: gearDur,
      maxDurability: gearDur,
      plus: 0,
      mechanics: params.mechanics,
    };

    const nextInventions = [...(paid.inventions ?? []), inv];
    const nextGear = [...paid.gear, gearPiece];
    setS({
      ...paid,
      inventions: nextInventions,
      gear: nextGear,
      lastTickAt: Date.now(),
    });
    recordCodexAiInvention({
      id: inv.id,
      name: params.name,
      type: 'armory',
      categoryLabel: params.category,
      desc: params.desc,
      createdAt: Date.now(),
      physics: params.physics,
      mechanics: params.mechanics,
      materials: params.materials,
    });
    toast.success(`⚔️ 「${params.name}」 제련 완료! (배낭 장비함에 보관됨)`);
    return true;
  }, [setS, recordCodexAiInvention]);

  const moveVillageTile = useCallback((uid: string, toX: number, toY: number): boolean => {
    const p = ref.current;
    if (!p.base) return false;
    const v = ensureVillageState(p.village, !!p.altar);
    const res = moveVillageBuilding(v, uid, toX, toY);
    if (res.ok === false) { toast.warning(res.reason); return false; }
    setS({ ...p, village: res.state, lastTickAt: Date.now() });
    toast.success('시설 위치를 옮겼습니다');
    return true;
  }, [setS]);

  const removeVillageTile = useCallback((uid: string) => {
    const p = ref.current;
    if (!p.base) return;
    const v = ensureVillageState(p.village, !!p.altar);
    const target = v.buildings.find(b => b.uid === uid);
    const nextV = removeVillageBuilding(v, uid);
    const eraBuildings = Object.fromEntries(Object.entries(p.eraBuildings).filter(([, b]) => b.uid !== uid));

    if (nextV === v) { toast.warning('중심 모닥불은 최소 1개 남겨야 합니다'); return; }
    let nextBackpack = p.backpack;
    if (target) {
      const def = VILLAGE_BUILDINGS[target.buildingId];
      const isEraBuilding = Object.values(p.eraBuildings).some(b => b.uid === uid);
      if (!isEraBuilding && def?.cost?.length) {
        nextBackpack = addStacks(nextBackpack, def.cost);
      }
    }
    setS({ ...p, backpack: nextBackpack, village: nextV, eraBuildings, eraYieldAt: Date.now(), lastTickAt: Date.now() });
    toast.success('시설을 철거하고 건설 재료를 회수했습니다');
  }, [setS]);

  const researchVillageBlueprint = useCallback((buildingId: VillageBuildingId): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !isFacilityUnlocked(ensureVillageState(p.village, !!p.altar), 'workshop', !!p.altar)) { toast.warning('해당 시설을 건축한 뒤 거점에서 이용해 주세요.'); return false; }
    if (!p.base) return false;
    const v = ensureVillageState(p.village, !!p.altar);
    if (!isArtisanUnlocked(v.shamanSkills, buildingId)) {
      toast.warning('건축공방에서 필요한 장인 등급을 먼저 수련하세요');
      return false;
    }
    if (isBlueprintResearched(v, buildingId)) return true;
    const cost = blueprintResearchCost(buildingId);
    const paid0 = payCost(p, cost); const paid = paid0 && { ...p, ...paid0 };
    if (!paid) { toast.error(`설계도 연구 재료 부족: ${fmt(cost)}`); return false; }
    const def = VILLAGE_BUILDINGS[buildingId];
    const nextV: VillageState = {
      ...v,
      researchedBlueprints: [...new Set([...(v.researchedBlueprints ?? []), buildingId])],
    };
    setS({ ...paid, village: nextV, lastTickAt: Date.now() });
    toast.success(`📜 ${def.name} 설계도 연구 완료!`);
    return true;
  }, [setS]);

  const trainShamanSkill = useCallback((skillId: ShamanSkillId): boolean => {
    const p = ref.current;
    if (!p.base) return false;
    const v = ensureVillageState(p.village, !!p.altar);
    const def = SHAMAN_SKILL_DEFS.find(s => s.id === skillId);
    if (!def) return false;
    if (!enabledRef.current || !atMainBase(p) || (def.group === 'artisan' && !isFacilityUnlocked(v, 'workshop'))) { toast.warning('장인 수련은 건축공방을 지은 뒤 거점에서 이용해 주세요.'); return false; }
    const curLv = shamanSkillLevel(v.shamanSkills, skillId);
    if (curLv >= def.maxLevel) { toast('이미 최고 단계입니다'); return false; }
    const nextLv = curLv + 1;
    const cost = def.costForLevel(nextLv);
    const paid0 = payCost(p, cost); const paid = paid0 && { ...p, ...paid0 };
    if (!paid) { toast.error(`수련 재료 부족: ${fmt(cost)}`); return false; }
    const nextV: VillageState = {
      ...v,
      shamanSkills: { ...(v.shamanSkills ?? {}), [skillId]: nextLv },
    };
    const nextTechs = [...new Set([...paid.techs, ...def.grantsTechIds])];
    setS({ ...paid, techs: nextTechs, village: nextV, lastTickAt: Date.now() });
    toast.success(`${def.icon} ${def.name} Lv.${nextLv} 달성!`);
    return true;
  }, [setS]);

  const performShamanRitual = useCallback((targetLevel: number): boolean => {
    const p = ref.current;
    if (!p.base) { toast.warning('먼저 거점을 세우세요'); return false; }
    const stage = SHAMAN_QUEST_STAGES.find(s => s.toLevel === targetLevel);
    if (!stage) return false;

    const v = ensureVillageState(p.village, !!p.altar);
    const totalDist = (p.expeditionDistanceM ?? 0) + (p.walkSteps ?? 0) * 20;
    const prog = checkShamanQuestStageProgress({
      stage,
      storage: p.storage,
      backpack: p.backpack,
      village: v,
      pets: p.pets ?? [],
      expeditionDistanceM: totalDist,
    });

    if (!prog.canRitual) {
      toast.warning('아직 승급 조건을 모두 달성하지 못했습니다.');
      return false;
    }

    let nextP = p;
    if (stage.requiredMaterials.length > 0) {
      const costStacks: Stack[] = stage.requiredMaterials.map(m => ({ itemId: m.itemId, count: m.count }));
      const paid = payCost(p, costStacks);
      if (!paid) {
        toast.error(`승급 공양 재료 부족: ${fmt(costStacks)}`);
        return false;
      }
      nextP = { ...p, ...paid };
    }

    const curSkills = v.shamanSkills ?? {};
    const nextSkills = { ...curSkills };
    if (targetLevel === 2) {
      nextSkills.tanning = Math.max(1, nextSkills.tanning ?? 0);
      nextSkills.woodworking = Math.max(1, nextSkills.woodworking ?? 0);
    } else if (targetLevel === 3) {
      nextSkills.masonry_smelting = Math.max(1, nextSkills.masonry_smelting ?? 0);
      nextSkills.stone_artisan = Math.max(1, nextSkills.stone_artisan ?? 0);
    } else if (targetLevel === 4) {
      nextSkills.masonry_smelting = Math.max(2, nextSkills.masonry_smelting ?? 0);
      nextSkills.wood_artisan = Math.max(2, nextSkills.wood_artisan ?? 0);
    }

    const nextBaseLevel = (targetLevel === 2 ? Math.max(p.base.level, 2) : targetLevel >= 3 ? 3 : p.base.level) as 1 | 2 | 3;
    const nextV: VillageState = {
      ...v,
      shamanLevel: targetLevel as 1 | 2 | 3 | 4 | 5,
      shamanSkills: nextSkills,
    };

    setS({
      ...nextP,
      base: { ...nextP.base, level: nextBaseLevel },
      village: nextV,
      shamanLevel: targetLevel as 1 | 2 | 3 | 4 | 5,
      lastTickAt: Date.now(),
    });

    toast.success(`🔥 [${stage.title}] 승급 의식 성공! 주술사 Lv.${targetLevel} 및 마을 Lv.${nextBaseLevel} 승급!`);
    return true;
  }, [setS]);

  const evolveShaman = useCallback((classId: ShamanClassId): boolean => {
    const p = ref.current;
    const v = ensureVillageState(p.village, !!p.altar);
    const meta = SHAMAN_CLASSES[classId];
    if (!meta) return false;

    const nextV: VillageState = {
      ...v,
      shamanClass: classId,
      classResource: 100,
    };

    setS({
      ...p,
      village: nextV,
      shamanClass: classId,
      classResource: 100,
      lastTickAt: Date.now(),
    });
    setTimeout(flushSave, 0);

    toast.success(`🎉 ${meta.icon} [${meta.name}] 전직 의식 완수! 전속 NPC [${meta.npc.name}]이(가) 마을에 합류했습니다!`);
    return true;
  }, [setS, flushSave]);

  const learnClassSkill = useCallback((skillId: string): boolean => {
    const skill = ALL_CLASS_SKILL_NODES[skillId];
    if (!skill) return false;
    const p = ref.current;
    const learned = p.classSkills ?? [];
    const totalOwned = addStacks(p.storage, p.backpack);
    const check = checkSkillUnlockRequirements(skill, p.level, learned, totalOwned);
    if (!check.isUnlockable) {
      toast.error(check.missingRequirements[0] ?? '습득 조건을 만족하지 못했습니다.');
      return false;
    }
    // Deduct costs: prioritize backpack, then storage
    let bp = [...p.backpack];
    let st = [...p.storage];
    for (const cost of skill.costItems) {
      let needed = cost.count;
      const bpIndex = bp.findIndex(x => x.itemId === cost.itemId);
      if (bpIndex >= 0) {
        const take = Math.min(needed, bp[bpIndex].count);
        bp = removeStacks(bp, [{ itemId: cost.itemId, count: take }]);
        needed -= take;
      }
      if (needed > 0) {
        st = removeStacks(st, [{ itemId: cost.itemId, count: needed }]);
      }
    }
    const nextSkills = [...learned, skillId];
    setS(prev => ({
      ...prev,
      backpack: bp,
      storage: st,
      classSkills: nextSkills,
      lastTickAt: Date.now(),
    }));
    setTimeout(flushSave, 0);
    toast.success(`✨ [${skill.name}] 기술을 성공적으로 습득했습니다!`, {
      description: skill.desc,
    });
    return true;
  }, [setS, flushSave]);

  const triggerClassUltimate = useCallback((): boolean => {
    const p = ref.current;
    const rawClass = p.shamanClass ?? p.village?.shamanClass;
    const meta = rawClass ? SHAMAN_CLASSES[rawClass] : null;
    if (!meta) {
      toast.warning('전직을 먼저 완료해야 전용 메커니즘 궁극기를 사용할 수 있습니다.');
      return false;
    }
    const curResource = p.classResource ?? p.village?.classResource ?? 100;
    if (curResource < meta.ultimateCost) {
      toast.error(`${meta.resourceName}이(가) 부족합니다 (${curResource}/${meta.ultimateCost}${meta.resourceUnit}).`);
      return false;
    }

    const nextResource = Math.max(0, curResource - meta.ultimateCost);
    const nextV: VillageState = {
      ...ensureVillageState(p.village, !!p.altar),
      classResource: nextResource,
    };

    setS({
      ...p,
      village: nextV,
      classResource: nextResource,
      lastTickAt: Date.now(),
    });

    toast.success(`⚡ [${meta.ultimateActionName}] 발동! ${meta.ultimateDesc}`);
    return true;
  }, [setS]);

  const evolvePetToSkullDragon = useCallback((petUid: string): boolean => {
    const p = ref.current;
    const deathAff = p.affinityState?.totals?.death ?? 0;
    const isWarlock = p.shamanClass === 'warlock' || p.village?.shamanClass === 'warlock' || deathAff >= 250;
    if (!isWarlock) {
      toast.warning('심연·죽음 기운 250 이상(또는 흑마술사)만이 스컬 드래곤 암흑 의식을 거행할 수 있습니다.');
      return false;
    }
    const targetPet = (p.pets ?? []).find(pet => pet.uid === petUid);
    if (!targetPet) return false;
    if (targetPet.level < 4) {
      toast.warning('Lv.4 이상의 강력한 공룡 펫만이 스컬 드래곤으로 진화할 수 있습니다.');
      return false;
    }

    const boneCount = (p.storage.find(s => s.itemId === 'bone')?.count ?? 0) + (p.backpack.find(s => s.itemId === 'bone')?.count ?? 0);
    if (boneCount < 5) {
      toast.error('암흑 의식을 위해 공룡 뼈 5개가 제물로 필요합니다.');
      return false;
    }

    const paid = payAccessible(p, [{ itemId: 'bone', count: 5 }]);
    if (!paid) return false;

    const nextPets = paid.pets.map(pet => {
      if (pet.uid === petUid) {
        return {
          ...pet,
          speciesId: 'skull_dragon',
          name: '💀 스컬 드래곤',
          hp: 250,
          level: Math.max(pet.level, 4),
        };
      }
      return pet;
    });

    setS({
      ...paid,
      pets: nextPets,
      lastTickAt: Date.now(),
    });

    toast.success('💀 암흑 의식 성공! 공룡 펫이 전설의 [스컬 드래곤]으로 각성했습니다!');
    return true;
  }, [setS]);

  const researchCivilizationTech = useCallback((techId: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p)) { toast.warning('문명 연구는 거점 모닥불에서 진행해 주세요.'); return false; }
    const tech = CIV_TECHS.find(t => t.id === techId);
    if (!tech) return false;
    const researched = p.civilizationTechs ?? ['tech_fire_gathering'];
    const status = checkCivTechStatus(tech, p.level, researched, p.storage, p.backpack);
    if (status.isUnlocked) {
      toast.info('이미 연구를 완료한 문명 기술입니다.');
      return false;
    }
    if (!status.canResearch) {
      toast.warning(status.reason ?? '연구 조건을 만족하지 못했습니다.');
      return false;
    }

    let nextP = p;
    if (tech.cost.length > 0) {
      const paid = payCost(p, tech.cost);
      if (!paid) {
        toast.error(`연구 재료 부족: ${fmt(tech.cost)}`);
        return false;
      }
      nextP = { ...p, ...paid };
    }

    const nextCivTechs = [...researched, techId];
    const prevBadge = getCivilizationEraBadge(researched, p.level);
    const nextBadge = getCivilizationEraBadge(nextCivTechs, p.level);

    let nextVillage = nextP.village;
    if (techId === 'tech_bitumen_waterproofing' && nextVillage) {
      nextVillage = {
        ...nextVillage,
        buildings: nextVillage.buildings.map(b => ({
          ...b,
          maxHp: Math.round(b.maxHp * 1.3),
        })),
      };
    }

    setS({
      ...nextP,
      village: nextVillage,
      civilizationTechs: nextCivTechs,
      lastTickAt: Date.now(),
    });

    if (nextBadge.era !== prevBadge.era) {
      toast.success(`🎉 ${nextBadge.titleBadge}! 거점이 새로운 문명 시대로 도약했습니다!`, { duration: 5000 });
    } else {
      toast.success(`✨ [${tech.title}] 연구 완료! (${tech.unlocks[0] ?? ''})`);
    }
    return true;
  }, [setS]);

  const forgeSignatureWeapon = useCallback((itemId: ItemId, cost: Stack[]): boolean => {
    const p = ref.current;
    const def = ITEMS[itemId];
    if (!def) return false;
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error(`무기 제작 재료 부족: ${fmt(cost)}`); return false; }
    const dur = Math.round((def.durability ?? 40) * eraBenefits(p).gearDurability);
    const g: GearInstance = { uid: crypto.randomUUID(), itemId, quality: 'NORMAL', durability: dur, maxDurability: dur };
    setS({ ...paid, gear: [...paid.gear, g], lastTickAt: Date.now() });
    toast.success(`🔥 ${def.name} 제작 완료! 아래 [무기 강화]에서 +1~+10강을 시도해 보세요`);
    return true;
  }, [setS]);

  const craftAmmoBundle = useCallback((itemId: 'arrow' | 'sling_stone' | 'javelin', count: number, cost: Stack[]): boolean => {
    const p = ref.current;
    const paid = payAccessible(p, cost);
    if (!paid) {
      toast.error(`탄약 제작 재료 부족: ${fmt(cost)}`);
      return false;
    }
    const crafted = { ...paid.crafted, [itemId]: (paid.crafted[itemId] ?? 0) + count };
    setS({
      ...paid,
      backpack: addStacks(paid.backpack, [{ itemId: itemId as Stack["itemId"], count }]),
      crafted,
      lastTickAt: Date.now(),
    });
    toast.success(`🏹 ${ITEMS[itemId].name} ×${count} 제조 완료! (배낭에 즉시 구비됨)`);
    return true;
  }, [setS]);

  const enhanceArmoryWeapon = useCallback((uid: string): { ok: boolean; plus: number } => {
    const p = ref.current;
    const g = p.gear.find(x => x.uid === uid);
    if (!g) return { ok: false, plus: 0 };
    const cost = armoryUpgradeCost(g);
    if (!cost) { toast('이미 최고 강화(+10강) 상태입니다'); return { ok: false, plus: g.plus ?? 0 }; }
    const paid = payAccessible(p, cost);
    if (!paid) { toast.error(`강화 재료 부족: ${fmt(cost)}`); return { ok: false, plus: g.plus ?? 0 }; }
    const curPlus = g.plus ?? 0;
    const chance = armorySuccessChance(curPlus);
    const success = Math.random() < chance;
    if (!success) {
      setS({ ...paid, lastTickAt: Date.now() });
      toast.warning(`${ITEMS[g.itemId]?.name ?? '무기'} +${curPlus + 1}강 연마 실패… (무기는 보존됨)`);
      return { ok: false, plus: curPlus };
    }
    const nextPlus = curPlus + 1;
    const def = ITEMS[g.itemId];
    const baseAtk = def?.weapon?.atk ?? Math.round((def?.tool?.power ?? 1) * 4);
    const nextAtk = weaponAtkWithPlus(baseAtk, nextPlus);
    const aura = weaponAuraForPlus(nextPlus);
    setS({
      ...paid,
      gear: paid.gear.map(x => (x.uid === uid ? { ...x, plus: nextPlus, durability: x.maxDurability } : x)),
      lastTickAt: Date.now(),
    });
    toast.success(`⚡ ${def?.name ?? '무기'} +${nextPlus}강 성공! (공격력 ${nextAtk} · ${aura.tierName})`);
    return { ok: true, plus: nextPlus };
  }, [setS]);

  const acceptShamanQuest = useCallback(() => {
    setS(p => ({ ...p, shamanQuestAcceptedIndex: p.questIndex }));
    const q = QUESTS_REF();
    toast.success('🧙 떠돌이 주술사의 생존 목표가 등록되었습니다!', {
      description: q ? `목표: ${q.title}` : undefined,
    });
  }, [setS]);

  const QUESTS_REF = () => currentQuest({ ...ref.current, storedGear: [], stats: { gathered: ref.current.gathered, crafted: ref.current.crafted, kills: ref.current.kills, deposits: ref.current.deposits } });

  const acceptLanguageQuest = useCallback(() => {
    const p = ref.current;
    if (p.level < 5) {
      toast.warning('족장 레벨 5가 되면 언어를 배울 수 있습니다');
      return;
    }
    setS({ ...p, languageQuestAccepted: true });
    toast.success('🧙 떠돌이 주술사의 「고대 언어 학습」 퀘스트가 생존 목표에 등록되었습니다!', {
      description: '"이제 자네도 말을 좀 배워야 될것같네."',
    });
  }, [setS]);

  const claimLanguageQuest = useCallback(() => {
    const p = ref.current;
    if (p.languageLearned) return;
    const prog = languageQuestProgress(p);
    if (!prog.ready) {
      toast.warning('족장 Lv.5 및 기초 재료를 준비해 주세요');
      return;
    }
    const next = gainXp({ ...p, languageQuestAccepted: true, languageLearned: true }, LANGUAGE_QUEST.rewardXp);
    setS(next);
    toast.success('🗣️ 말문이 트였습니다! 이제 말을 조금씩 할 수 있으며 다른 생존자 유저와 대화가 가능합니다!');
  }, [setS]);

  const harvestVillageBubble = useCallback((uid: string): Stack | null => {
    const p = ref.current;
    const v = ensureVillageState(p.village, !!p.altar);
    const target = v.buildings.find(b => b.uid === uid);
    if (!target) return null;
    const nowAt = Date.now();
    const workerBonus = (p.tribe?.count ?? 0) + (p.pets?.filter(pt => pt.deployed).length ?? 0);
    const bubble = computeBuildingHarvestBubble(target, nowAt, workerBonus);
    if (!bubble) return null;
    const stack: Stack = { itemId: bubble.itemId, count: bubble.count };
    const nextV: VillageState = {
      ...v,
      buildings: v.buildings.map(b => (b.uid === uid ? { ...b, lastHarvestAt: nowAt } : b)),
    };
    const gathered = { ...p.gathered, [bubble.itemId]: (p.gathered[bubble.itemId] ?? 0) + bubble.count };
    setS({
      ...p,
      village: nextV,
      storage: addStacks(p.storage, [stack]),
      gathered,
      lastTickAt: nowAt,
    });
    toast.success(`${bubble.icon} ${ITEMS[bubble.itemId]?.name ?? bubble.label} +${bubble.count} 수확! (창고 보관)`);
    return stack;
  }, [setS]);

  const harvestAllVillageBubbles = useCallback((): Stack[] => {
    const p = ref.current;
    const v = ensureVillageState(p.village, !!p.altar);
    const nowAt = Date.now();
    const workerBonus = (p.tribe?.count ?? 0) + (p.pets?.filter(pt => pt.deployed).length ?? 0);
    const collected: Stack[] = [];
    const nextBuildings = v.buildings.map(b => {
      const bubble = computeBuildingHarvestBubble(b, nowAt, workerBonus);
      if (!bubble) return b;
      collected.push({ itemId: bubble.itemId, count: bubble.count });
      return { ...b, lastHarvestAt: nowAt };
    });
    if (!collected.length) return [];
    const merged = addStacks([], collected);
    const gathered = { ...p.gathered };
    for (const st of merged) gathered[st.itemId] = (gathered[st.itemId] ?? 0) + st.count;
    setS({
      ...p,
      village: { ...v, buildings: nextBuildings },
      storage: addStacks(p.storage, merged),
      gathered,
      lastTickAt: nowAt,
    });
    toast.success(`✨ 마을 방치 보상 일괄 수확! (${fmt(merged)})`);
    return merged;
  }, [setS]);

  const startSmokeBatch = useCallback((itemId: ItemId, count: number): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !isFacilityUnlocked(ensureVillageState(p.village, !!p.altar), 'smokehouse', !!p.altar)) { toast.warning('해당 시설을 건축한 뒤 거점에서 이용해 주세요.'); return false; }
    const n = Math.max(1, Math.min(5, count));
    const pc = payCost(p, [{ itemId, count: n }]);
    const paid = pc ? { ...p, ...pc } : null;
    if (!paid) {
      toast.warning(`${ITEMS[itemId]?.name ?? itemId}이(가) 부족합니다`);
      return false;
    }
    const nowAt = Date.now();
    const outItem: 'jerky' | 'dried_fruit' = itemId === 'raw_meat' ? 'jerky' : 'dried_fruit';
    const batch: SmokehouseBatch = {
      id: crypto.randomUUID(),
      inputItemId: itemId,
      inputCount: n,
      outputItemId: outItem,
      outputCount: n,
      startedAt: nowAt,
      readyAt: nowAt + Math.ceil(SMOKE_CURING_MS / eraBenefits(p).craftSpeed),
    };
    setS({
      ...paid,
      smokeBatches: [...(paid.smokeBatches ?? []), batch],
      lastFreshnessCheckAt: paid.lastFreshnessCheckAt ?? nowAt,
      lastTickAt: nowAt,
    });
    toast.success(`♨️ ${ITEMS[itemId].name} ×${n} 훈연 보관 시작! (부패 방지)`);
    return true;
  }, [setS]);

  const instantSmoke = useCallback((itemId: ItemId, kind: 'cooked' | 'dried'): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !isFacilityUnlocked(ensureVillageState(p.village, !!p.altar), 'smokehouse', !!p.altar)) { toast.warning('해당 시설을 건축한 뒤 거점에서 이용해 주세요.'); return false; }
    const pc = payCost(p, [
      { itemId, count: 1 },
      { itemId: 'branch', count: 1 },
    ]);
    const paid = pc ? { ...p, ...pc } : null;
    if (!paid) {
      toast.warning(`${ITEMS[itemId]?.name ?? '식재료'} 1개와 나뭇가지 1개가 필요합니다`);
      return false;
    }
    const outId: ItemId =
      kind === 'cooked' ? 'cooked_meat' : itemId === 'raw_meat' ? 'jerky' : 'dried_fruit';
    const crafted = { ...paid.crafted, [outId]: (paid.crafted[outId] ?? 0) + 1 };
    setS({
      ...paid,
      storage: addStacks(paid.storage, [{ itemId: outId, count: 1 }]),
      crafted,
      lastFreshnessCheckAt: paid.lastFreshnessCheckAt ?? Date.now(),
      lastTickAt: Date.now(),
    });
    toast.success(`🔥 ${ITEMS[outId].name} ×1 즉시 가공 완료! (창고 보관)`);
    return true;
  }, [setS]);

  const claimSmokeBatch = useCallback((batchId: string): boolean => {
    const p = ref.current;
    const batch = (p.smokeBatches ?? []).find(b => b.id === batchId);
    if (!batch || Date.now() < batch.readyAt) return false;
    const crafted = {
      ...p.crafted,
      [batch.outputItemId]: (p.crafted[batch.outputItemId] ?? 0) + batch.outputCount,
    };
    setS({
      ...p,
      storage: addStacks(p.storage, [{ itemId: batch.outputItemId, count: batch.outputCount }]),
      crafted,
      smokeBatches: (p.smokeBatches ?? []).filter(b => b.id !== batchId),
      lastTickAt: Date.now(),
    });
    toast.success(`🥩 훈연 완료! ${ITEMS[batch.outputItemId].name} ×${batch.outputCount} 창고 입고!`);
    return true;
  }, [setS]);

  const discardSpoiledFood = useCallback(() => {
    const p = ref.current;
    const nextBag = p.backpack.filter(s => s.itemId !== 'spoiled_food');
    const nextStore = p.storage.filter(s => s.itemId !== 'spoiled_food');
    setS({
      ...p,
      backpack: nextBag,
      storage: nextStore,
      lastFreshnessCheckAt: p.lastFreshnessCheckAt ?? Date.now(),
      lastTickAt: Date.now(),
    });
    toast.success('🗑️ 초록 곰팡이가 핀 상한 음식을 모두 안전하게 폐기했습니다.');
  }, [setS]);

  const cookTavernRecipe = useCallback((recipeId: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !isFacilityUnlocked(ensureVillageState(p.village, !!p.altar), 'tavern', !!p.altar)) { toast.warning('해당 시설을 건축한 뒤 거점에서 이용해 주세요.'); return false; }
    const r = TAVERN_RECIPES.find(x => x.id === recipeId);
    if (!r) return false;
    const pc = payCost(p, r.ingredients);
    const paid = pc ? { ...p, ...pc } : null;
    if (!paid) {
      toast.error(`요리 재료 부족: ${fmt(r.ingredients)}`);
      return false;
    }
    const crafted = { ...paid.crafted, [r.result]: (paid.crafted[r.result] ?? 0) + 1 };
    const fireAff = applyEnergyGain(paid.affinityState ?? defaultAffinityState(), {
      energy: 'fire',
      amount: 3,
      reason: 'cooking',
    }).next;
    const next = gainXp(
      {
        ...paid,
        storage: addStacks(paid.storage, [{ itemId: r.result, count: 1 }]),
        crafted,
        affinityState: fireAff,
        lastFreshnessCheckAt: paid.lastFreshnessCheckAt ?? Date.now(),
        lastTickAt: Date.now(),
      },
      r.xp
    );
    setS(next);
    toast.success(`🍲 주막 특선 「${r.name}」 완성! (경험치 +${r.xp} · 창고 보관)`);
    return true;
  }, [setS]);

  const cookShamanDish = useCallback((recipeId: string): boolean => {
    const p = ref.current;
    if (!enabledRef.current || !atMainBase(p) || !isFacilityUnlocked(ensureVillageState(p.village, !!p.altar), 'cuisine', !!p.altar)) { toast.warning('해당 시설을 건축한 뒤 거점에서 이용해 주세요.'); return false; }
    const r = SHAMAN_CUISINE_RECIPES.find(x => x.id === recipeId);
    if (!r) return false;
    const pc = payCost(p, r.ingredients);
    const paid = pc ? { ...p, ...pc } : null;
    if (!paid) {
      toast.error(`재료가 부족합니다: ${fmt(r.ingredients)}`);
      return false;
    }

    const nowAt = Date.now();
    const fireAff = applyEnergyGain(paid.affinityState ?? defaultAffinityState(), {
      energy: 'fire',
      amount: 3,
      reason: 'shaman_cooking',
    }).next;
    // Health tonics & special dishes require cauldron cooking time
    if (r.cookTimeSec > 0) {
      const newJob: CookingJob = {
        id: `cook_${nowAt}_${Math.random().toString(36).slice(2, 6)}`,
        recipeId: r.id,
        startedAt: nowAt,
        readyAt: nowAt + Math.ceil(r.cookTimeSec * 1000 / eraBenefits(p).craftSpeed),
      };
      setS({
        ...paid,
        affinityState: fireAff,
        cookingJobs: [...(paid.cookingJobs ?? []), newJob],
        lastTickAt: nowAt,
      });
      toast.info(`🍲 ${r.name} 조리 시작! (가마솥에서 끓이는 중... ${r.cookTimeSec}초 소요)`);
      return true;
    }

    // Instant cooking: 기초 요리 & 일반식
    let nextStorage = paid.storage;
    const crafted = r.resultItemId
      ? { ...paid.crafted, [r.resultItemId]: (paid.crafted[r.resultItemId] ?? 0) + (r.resultCount ?? 1) }
      : paid.crafted;

    if (r.resultItemId) {
      nextStorage = addStacks(nextStorage, [{ itemId: r.resultItemId, count: r.resultCount ?? 1 }]);
    }

    let nextHunger = paid.hunger;
    let nextHp = paid.hp;
    if (r.category === 'regular') {
      nextHunger = Math.min(100, paid.hunger + (r.hungerRestore ?? 0));
      nextHp = Math.min(maxHpOf(paid), paid.hp + (r.hpRestore ?? 0));
    }

    setS({
      ...paid,
      storage: nextStorage,
      crafted,
      hunger: nextHunger,
      hp: nextHp,
      affinityState: fireAff,
      lastTickAt: nowAt,
      lastFreshnessCheckAt: paid.lastFreshnessCheckAt ?? nowAt,
    });

    toast.success(`🍽️ ${r.name} 완성! (${r.tagline})`);
    return true;
  }, [setS]);

  const claimShamanCooking = useCallback((jobId: string): boolean => {
    const p = ref.current;
    const job = (p.cookingJobs ?? []).find(j => j.id === jobId);
    if (!job) return false;
    const nowAt = Date.now();
    if (nowAt < job.readyAt) {
      const remainingSec = Math.ceil((job.readyAt - nowAt) / 1000);
      toast.warning(`⏳ 아직 가마솥에서 푹 끓이는 중입니다! (${remainingSec}초 남음)`);
      return false;
    }

    const r = SHAMAN_CUISINE_RECIPES.find(x => x.id === job.recipeId);
    if (!r) return false;

    let nextStorage = p.storage;
    const crafted = r.resultItemId
      ? { ...p.crafted, [r.resultItemId]: (p.crafted[r.resultItemId] ?? 0) + (r.resultCount ?? 1) }
      : p.crafted;

    if (r.resultItemId) {
      nextStorage = addStacks(nextStorage, [{ itemId: r.resultItemId, count: r.resultCount ?? 1 }]);
    }

    // Apply permanent stats if tonic
    let permStats = p.permanentStats ?? {};
    if (r.permStats) {
      permStats = {
        ...permStats,
        maxHpBonus: (permStats.maxHpBonus ?? 0) + (r.permStats.maxHpBonus ?? 0),
        atkBonus: (permStats.atkBonus ?? 0) + (r.permStats.atkBonus ?? 0),
        defBonus: (permStats.defBonus ?? 0) + (r.permStats.defBonus ?? 0),
        carryBonus: (permStats.carryBonus ?? 0) + (r.permStats.carryBonus ?? 0),
      };
    }

    // Apply timed buff if present (replaces previous food buffs; only the last eaten buff is active)
    let activeBuffs = (p.activeBuffs ?? []).filter(b => b.expiresAt > nowAt);
    if (r.buff) {
      activeBuffs = [
        {
          id: r.buff.id,
          name: r.buff.name,
          icon: r.buff.icon,
          desc: r.buff.desc,
          expiresAt: nowAt + r.buff.durationSec * 1000,
          effects: {
            atkBonusPct: r.buff.atkBonusPct,
            defBonusPct: r.buff.defBonusPct,
            speedBonusPct: r.buff.speedBonusPct,
            regenHpPer5s: r.buff.regenHpPer5s,
          },
        },
      ];
    }

    const nextHp = Math.min(
      maxHpOf({ ...p, permanentStats: permStats }),
      p.hp + (r.hpRestore ?? 0)
    );
    const nextHunger = Math.min(100, p.hunger + (r.hungerRestore ?? 0));

    setS({
      ...p,
      storage: nextStorage,
      crafted,
      hp: nextHp,
      hunger: nextHunger,
      permanentStats: permStats,
      activeBuffs,
      cookingJobs: (p.cookingJobs ?? []).filter(j => j.id !== jobId),
      lastTickAt: nowAt,
    });

    if (r.category === 'tonic') {
      toast.success(`🎉 ${r.name} 섭취 완료! 스탯이 영구적으로 상승했습니다!`, {
        description: r.tagline,
      });
    } else if (r.buff) {
      toast.success(`⚡ ${r.name} 완성! [${r.buff.name}] 버프 활성화 (${Math.round(r.buff.durationSec / 60)}분간 지속)`, {
        description: r.buff.desc,
      });
    } else {
      toast.success(`🍲 ${r.name} 조리 완성!`);
    }

    return true;
  }, [setS]);

  const claimOfflineRewards = useCallback((items: Stack[], classResourceAmount?: number, reportDate?: string) => {
    const p = ref.current;
    const nextStorage = addStacks(p.storage, items);
    const nextResource = classResourceAmount
      ? Math.min(100, (p.classResource ?? p.village?.classResource ?? 0) + classResourceAmount)
      : p.classResource;

    const nextV = p.village ? {
      ...p.village,
      classResource: nextResource,
    } : p.village;

    const now = Date.now();
    const todayKey = reportDate || getTodayKey(now);

    setS({
      ...p,
      storage: nextStorage,
      village: nextV,
      classResource: nextResource,
      lastOfflineReportDate: todayKey,
      lastTickAt: now,
    });

    // Auto record newly discovered resources brought back by Ambacho into the Codex
    items.forEach(st => recordCodexResource(st.itemId));
    setTimeout(flushSave, 0);

    toast.success(`🎒 암바초가 모은 보물 ${items.length}종을 거점 창고에 모두 보관했습니다!`);
    return true;
  }, [setS, recordCodexResource, flushSave]);

  const markCodexSeen = useCallback(() => {
    const p = ref.current;
    if (!p.codex?.hasUnseenNew) return;
    setS({
      ...p,
      codex: {
        ...(p.codex ?? defaultCodexState()),
        hasUnseenNew: false,
      },
      lastTickAt: Date.now(),
    });
  }, [setS]);

  const codexProgress = useMemo(() => computeCodexProgress(s.codex), [s.codex]);

  const reloadSaveFromBestSource = useCallback(async () => {
    // 1. Check local storage keys
    const best = load(ref.current.pos, saveKey);
    let chosen: WorldSave = best;
    // 2. Check cloud if logged in
    if (userId) {
      const { data } = await supabase.from('survival_saves').select('payload').eq('user_id', userId).maybeSingle();
      const remote = data?.payload as Partial<WorldSave> | undefined;
      if (remote && preferSnapshot(remote, chosen)) {
        chosen = migrateSaveData(remote, ref.current.pos);
      }
    }
    setS(chosen);
    setTimeout(flushSave, 0);
    toast.success('최고 진행도 저장 데이터를 성공적으로 복원했습니다!', {
      description: `레벨 ${chosen.level} / 공룡 펫 ${chosen.pets?.length ?? 0}마리 / 재료 ${chosen.backpack?.length ?? 0}종`,
    });
    return chosen;
  }, [saveKey, userId, setS, flushSave]);

  return { cloudReady: !userId || cloudReady, buildMysteriousAltar, craftMysteriousTech, crankElectric, toggleElectricGadget, toggleMusket, altarEngineeringRequired: ALTAR_MACHINERY_REQUIRED, hatchDiscountPct: 100 * (1 - (1 - Math.min(80, (codexProgress.hatchDiscountPct ?? 0) + (s.classSkills?.includes('straw_sandals') ? 20 : 0)) / 100) / eraBenefits(s).petGrowthMult), developArtifact, constructEraBuilding, eraBenefits: eraBenefits(s), acceptShamanJourney, claimShamanJourney, codex: s.codex ?? defaultCodexState(), codexProgress, recordCodexResource, recordCodexPet, recordCodexBoss, recordCodexAiInvention, markCodexSeen, reloadSaveFromBestSource, claimOfflineRewards, shamanClass: (s.shamanClass ?? s.village?.shamanClass ?? 'NONE') as ShamanClassId, classResource: s.classResource ?? s.village?.classResource ?? 100, classSkills: s.classSkills ?? [], learnClassSkill, maxSpeedKmh: getPlayerSpeedLimitKmh(s.classSkills, s.affinityState?.totals?.engineering), affinityState: s.affinityState ?? defaultAffinityState(), gainEnergy, triggerClassUltimate, researchCivilizationTech, civilizationEraInfo: getCivilizationEraBadge(s.civilizationTechs ?? ['tech_fire_gathering'], s.level), performShamanRitual, evolveShaman, evolvePetToSkullDragon, placeCustomVillageTile, craftCustomGear, craftAmmoBundle, harvestVillageBubble, harvestAllVillageBubbles, startSmokeBatch, instantSmoke, claimSmokeBatch, discardSpoiledFood, cookTavernRecipe, cookShamanDish, claimShamanCooking, freshnessPct: freshnessInfo.freshnessPct, acceptShamanQuest, acceptLanguageQuest, claimLanguageQuest, expeditionLevelInfo, researchVillageBlueprint, trainShamanSkill, forgeSignatureWeapon, enhanceArmoryWeapon, placeVillageTile, moveVillageTile, removeVillageTile, crewAct, healCrew, crewNearby, setCrewManual, steerCrew, commandCrew, hireMerc, dismissTribe, selectTribeClass, toggleEscort, trainTribe, treatTribe, meetShaman, updateTutorialState, grantTutorialBranches, pickTutorialBranch, recruitAmbacho, ambachoDailyDone: false, offlineReportClaimedToday: s.lastOfflineReportDate === getTodayKey(), pickEgg, hatchEgg, permadeathPet, updatePetHp, consumeDinoMeat, settleDinoExpedition, ensureStarterCamp, dispatchObserved, toggleExpeditionAuto, expeditionAutoRemainingSec: Math.max(0, DAILY_EXPEDITION_AUTO_LIMIT_SEC - (s.expeditionAutoDay === getTodayKey() ? (s.expeditionAutoSecToday ?? 0) : 0)), expeditionAutoLimitSec: DAILY_EXPEDITION_AUTO_LIMIT_SEC, expeditionAutoRemainingRuns: Math.max(0, DAILY_EXPEDITION_AUTO_RUNS_LIMIT - (s.expeditionAutoDay === getTodayKey() ? (s.expeditionAutoRunsToday ?? 0) : 0)), expeditionAutoLimitRuns: DAILY_EXPEDITION_AUTO_RUNS_LIMIT, petAutoHuntUsed: s.petAutoHuntDay === getTodayKey() ? (s.petAutoHuntCount ?? 0) : 0, petAutoHuntLimit: PET_DAILY_AUTO_HUNT_LIMIT, rallyExpedition, recallExpedition, pocketMode, togglePocket: () => setPocketMode(p => !p), outdoorMoving: enabled && Date.now() < movingUntil, craftInvention, upgradeGear, reforgeGear, equip, dropGear, storeGear, retrieveGear, loadout, updateInventionCredits, awakenShrine, shrineRite, shrineBless, upgradeSkill, buildAltar, invent, setSanctuaries, inSanctuary, useSkill, skillEffect, construct, tame, recruit, collectWork, withdraw, storeOne, storePacked, adjustStorage, setPlayerLevel, addStorageItems, addGearItems, grantPresetPackage, clearStorage,
    modularSkills: s.modularSkills ?? defaultModularSkillsState(),
    fuseModularSkill,
    useModularSkill,
    equipModularSkill,
    equipModularSlot,
    specializeModularSkill,
    resetModularSpecialization,
    savedIndicator, flushSave,
    moveOutpost, petHits, mergePets, togglePetDeploy, assignPetRole, feedPet, togglePetLock, recordTerrainZone, recordPark, visitLandmark, sellItem, buyItem, acceptMerchantIntro, buyFromMerchantShop, sellToMerchantShop, escrowMarketItem, restoreMarketItem, completeBuyerPurchase, refundBuyerPayment, claimSellerPayout, takeDamage, clearMobAggro, safeZoneStatus, safeZoneCircles,
    state: s, entities, vision, reach, isNight, inBase, baseDef, weight, capacity, weapon, maxHp: maxHpOf(s),
    moveTo, interact, eat, placeBase, upgradeBase, claimBaseUpgrade, research, claimTech, startExpedition, claimExpedition, craft, reset, dropItems,
    quest, questProgress, canClaimQuest, claimQuest, nextLevelXp: xpToNext(s.level),
    canAfford: (st: Stack[]) => {
      const equippedUids = new Set(Object.values(s.equipped ?? {}).filter(Boolean));
      const unequippedGearStacks: Stack[] = (s.gear ?? [])
        .filter(g => !equippedUids.has(g.uid))
        .map(g => ({ itemId: g.itemId, count: 1 }));
      const storedGearStacks: Stack[] = (s.storedGear ?? []).map(g => ({ itemId: g.itemId, count: 1 }));
      const allOwned = addStacks(addStacks(addStacks(s.storage, s.backpack), unequippedGearStacks), storedGearStacks);
      return hasAll(allOwned, st);
    },
    recipes: RECIPES, NODES, CREATURES,
  };
}

// Hook order can change across modules during edits; force a full reload instead of hot patching.
if (import.meta.hot) import.meta.hot.accept(() => window.location.reload());
