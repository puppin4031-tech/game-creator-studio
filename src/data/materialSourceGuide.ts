import { ITEMS, type ItemId } from '@/lib/survival/items';
import { CREATURES, NODES, type CreatureDef, type CreatureType, type NodeType } from '@/lib/survival/entities';
import { RECIPES } from '@/lib/survival/recipes';
import { SHAMAN_CUISINE_RECIPES } from '@/lib/survival/culinary';
import { MYSTERIOUS_RECIPES } from '@/data/mysteriousTechItems';
import { SUB_ENERGY_HIDDEN_QUESTS } from '@/data/subEnergyHiddenQuests';
import { getMobTrophicTier, type MobTrophicTier } from '@/data/mobSpawnConfig';
import { isMerchantShopItem } from '@/lib/survival/tradingPost';
import type { Stack } from '@/lib/survival/types';

export interface GatherSource {
  nodeId: NodeType;
  nodeName: string;
  minPlayerLevel: number;
}

export interface HuntSource {
  mobId: CreatureType;
  mobName: string;
  tier: MobTrophicTier;
  boss: boolean;
}

export type CraftFacilityKind = 'campfire' | 'hut' | 'cave' | 'altar';

export interface CraftSource {
  recipeId: string;
  facility: CraftFacilityKind;
  ingredients: Stack[];
  outputCount: number;
  minLevel?: number;
}

export interface ShamanExclusiveSource {
  questId: string;
  questTitle: string;
  energy: string;
  threshold: number;
}

export interface MaterialSourceInfo {
  itemId: ItemId;
  gather: GatherSource[];
  hunt: HuntSource[];
  craft: CraftSource[];
  shamanOnly: ShamanExclusiveSource | null;
  merchantShopPrice: number | null;
  special: ('trade' | 'era_building' | 'expedition')[];
}

/**
 * All 7 Shaman-exclusive hidden quest key items — strictly 0% wild/mob drop.
 * Only granted by the Shaman upon reaching their respective sub-energy thresholds.
 */
export const SHAMAN_EXCLUSIVE_KEY_ITEMS: readonly string[] = SUB_ENERGY_HIDDEN_QUESTS
  .filter((q) => !!q.keyItem)
  .map((q) => q.keyItem as string);

const SHAMAN_ITEM_ID_MAP: Partial<Record<ItemId, string>> = {
  unknown_artifact_fragment: 'hq_machinery',
};

const sourceCache = new Map<ItemId, MaterialSourceInfo>();

function facilityForBaseLevel(baseLevel: 1 | 2 | 3): CraftFacilityKind {
  if (baseLevel === 1) return 'campfire';
  if (baseLevel === 2) return 'hut';
  return 'cave';
}

/**
 * Data-driven Material Source Resolver: dynamically derives exact Gathering nodes,
 * Mob drop tables, Crafting/Smelting/Altar recipes, and Shaman Hidden Quest channels
 * directly from the canonical game tables so the guide never drifts out of sync.
 */
export function resolveMaterialSources(itemId: ItemId): MaterialSourceInfo {
  const cached = sourceCache.get(itemId);
  if (cached) return cached;

  const gather: GatherSource[] = [];
  for (const [nodeId, def] of Object.entries(NODES) as [NodeType, (typeof NODES)[NodeType]][]) {
    if (def.loot.some((l) => l.itemId === itemId)) {
      gather.push({
        nodeId,
        nodeName: def.name,
        minPlayerLevel: (def as { minPlayerLevel?: number }).minPlayerLevel ?? 1,
      });
    }
  }
  gather.sort((a, b) => a.minPlayerLevel - b.minPlayerLevel);

  const hunt: HuntSource[] = [];
  for (const [mobId, rawDef] of Object.entries(CREATURES) as [CreatureType, CreatureDef][]) {
    const def = rawDef as CreatureDef;
    if (def.loot.some((l) => l.itemId === itemId)) {
      hunt.push({
        mobId,
        mobName: def.name,
        tier: getMobTrophicTier(mobId, def),
        boss: !!def.boss,
      });
    }
  }
  hunt.sort((a, b) => a.tier - b.tier);

  const craft: CraftSource[] = [];
  for (const r of RECIPES) {
    if (r.result === itemId) {
      craft.push({
        recipeId: r.id,
        facility: facilityForBaseLevel(r.baseLevel),
        ingredients: r.ingredients,
        outputCount: r.count,
        minLevel: r.minLevel,
      });
    }
  }
  for (const mr of MYSTERIOUS_RECIPES) {
    if ('item' in mr.output && mr.output.item.itemId === itemId) {
      craft.push({
        recipeId: mr.id,
        facility: 'altar',
        ingredients: mr.cost,
        outputCount: mr.output.item.count,
      });
    }
  }
  for (const sr of SHAMAN_CUISINE_RECIPES) {
    if (sr.resultItemId === itemId) {
      craft.push({
        recipeId: sr.id,
        facility: 'campfire',
        ingredients: sr.ingredients,
        outputCount: sr.resultCount ?? 1,
      });
    }
  }

  let shamanOnly: ShamanExclusiveSource | null = null;
  const shamanQuestId = SHAMAN_ITEM_ID_MAP[itemId];
  if (shamanQuestId) {
    const q = SUB_ENERGY_HIDDEN_QUESTS.find((x) => x.id === shamanQuestId);
    if (q) {
      shamanOnly = {
        questId: q.id,
        questTitle: q.title,
        energy: q.energy,
        threshold: q.threshold,
      };
    }
  }

  const special: MaterialSourceInfo['special'] = [];
  if (itemId === 'shell') {
    special.push('trade', 'era_building');
  } else if (
    itemId === 'tome_primal_strike' ||
    itemId === 'tome_iron_skin' ||
    itemId === 'tome_beast_mastery'
  ) {
    special.push('expedition');
  }

  const shopEntry = isMerchantShopItem(itemId);
  const info: MaterialSourceInfo = {
    itemId,
    gather,
    hunt,
    craft,
    shamanOnly,
    merchantShopPrice: shopEntry ? shopEntry.buyFromNpcShells : null,
    special,
  };
  sourceCache.set(itemId, info);
  return info;
}

export function hasAnyMaterialSource(itemId: ItemId): boolean {
  if (!(itemId in ITEMS)) return false;
  const s = resolveMaterialSources(itemId);
  return (
    s.gather.length > 0 ||
    s.hunt.length > 0 ||
    s.craft.length > 0 ||
    !!s.shamanOnly ||
    s.special.length > 0
  );
}
