import { ITEMS, isGearItem, type ItemId, type Rarity } from './items';
import type { GearInstance, Stack } from './types';
import type { InventedItem } from './inventedItems';
import { hash01 } from './geo';
import { supabase } from '@/integrations/supabase/client';

/** 4-hour stock rotation period for the Wandering Merchant NPC Shop. */
export const MERCHANT_ROTATE_MS = 4 * 3_600_000;

export interface MerchantShopEntry {
  itemId: ItemId;
  /** Shells paid BY player when buying 1 unit from Merchant (3x~4x markup). */
  buyFromNpcShells: number;
  /** Shells paid TO player when selling 1 unit to Merchant. */
  sellToNpcShells: number;
  baseStock: number;
}

/**
 * Curated 20 essential farming & crafting items stocked by the Wandering Merchant.
 * Greedy pricing rules:
 * - Basic materials (나뭇가지, 돌, 통나무, 열매, 뼈, 갈대): Buyback 1 🐚 -> Shop sells for 3 🐚 (3x)
 * - Specialty items (석청, 가죽, 토기, 흑요석, 주석, 자철석): Buyback 2 🐚 -> Shop sells for 8 🐚 (4x)
 * - Mid-tier processed/gatherables (노끈, 말린고기, 목탄, 깃털, 힘줄, 약초, 구리원석, 석영): Buyback 2 🐚 -> Shop sells for 6 🐚 (3x)
 */
export const MERCHANT_SHOP_POOL: readonly MerchantShopEntry[] = [
  { itemId: 'branch', buyFromNpcShells: 3, sellToNpcShells: 1, baseStock: 20 },
  { itemId: 'flint', buyFromNpcShells: 3, sellToNpcShells: 1, baseStock: 16 },
  { itemId: 'log', buyFromNpcShells: 3, sellToNpcShells: 1, baseStock: 12 },
  { itemId: 'berry', buyFromNpcShells: 3, sellToNpcShells: 1, baseStock: 16 },
  { itemId: 'bone', buyFromNpcShells: 3, sellToNpcShells: 1, baseStock: 14 },
  { itemId: 'reed', buyFromNpcShells: 3, sellToNpcShells: 1, baseStock: 14 },
  { itemId: 'cordage', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 10 },
  { itemId: 'jerky', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 8 },
  { itemId: 'wild_honey', buyFromNpcShells: 8, sellToNpcShells: 2, baseStock: 5 },
  { itemId: 'leather', buyFromNpcShells: 8, sellToNpcShells: 2, baseStock: 6 },
  { itemId: 'clay_pot', buyFromNpcShells: 8, sellToNpcShells: 2, baseStock: 6 },
  { itemId: 'obsidian', buyFromNpcShells: 8, sellToNpcShells: 2, baseStock: 5 },
  { itemId: 'charcoal', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 10 },
  { itemId: 'primal_feather', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 8 },
  { itemId: 'sinew', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 8 },
  { itemId: 'herb', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 10 },
  { itemId: 'copper_ore', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 8 },
  { itemId: 'tin_ore', buyFromNpcShells: 8, sellToNpcShells: 2, baseStock: 5 },
  { itemId: 'magnetite', buyFromNpcShells: 8, sellToNpcShells: 2, baseStock: 5 },
  { itemId: 'quartz', buyFromNpcShells: 6, sellToNpcShells: 2, baseStock: 7 },
] as const;

const SHOP_PRICE_MAP = new Map<ItemId, MerchantShopEntry>(
  MERCHANT_SHOP_POOL.map((e) => [e.itemId, e]),
);

/** Strictly untradeable items (Shaman-exclusive hidden quest keys & shell currency itself). */
export const UNTRADEABLE_ITEM_IDS = new Set<string>([
  'shell',
  'unknown_artifact_fragment',
  'dew_crystal',
  'primal_ember',
  'shooting_star_ore',
  'black_ichor',
  'ancient_behemoth_skull',
  'sunstone_shard',
]);

export function isUntradeableItem(itemId: string): boolean {
  return UNTRADEABLE_ITEM_IDS.has(itemId);
}

export function isMerchantShopItem(itemId: ItemId): MerchantShopEntry | undefined {
  return SHOP_PRICE_MAP.get(itemId);
}

/** Computes how many Shells the Wandering Merchant pays when buying 1 unit from the player. */
export function merchantBuybackPrice(itemId: ItemId | string): number {
  if (isUntradeableItem(itemId)) return 0;
  const shopEntry = SHOP_PRICE_MAP.get(itemId as ItemId);
  if (shopEntry) return shopEntry.sellToNpcShells;

  const def = ITEMS[itemId as ItemId];
  if (!def) return String(itemId).startsWith('inv_') ? 4 : 0;

  if (isGearItem(itemId as ItemId)) {
    if (def.rarity === 'epic') return 5;
    if (def.rarity === 'rare') return 4;
    if (def.rarity === 'uncommon') return 3;
    return 2;
  }

  if (def.rarity === 'epic') return 4;
  if (def.rarity === 'rare') return 3;
  if (def.rarity === 'uncommon' || def.category === 'processed') return 2;
  return 1;
}

export function merchantEpoch(now: number = Date.now()): number {
  return Math.floor(now / MERCHANT_ROTATE_MS);
}

export function formatMerchantRefreshCountdown(now: number = Date.now()): string {
  const nextAt = (merchantEpoch(now) + 1) * MERCHANT_ROTATE_MS;
  const remSec = Math.max(0, Math.floor((nextAt - now) / 1000));
  const h = Math.floor(remSec / 3600);
  const m = Math.floor((remSec % 3600) / 60);
  const s = remSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function purchaseKey(epoch: number, itemId: ItemId): string {
  return `${epoch}:${itemId}`;
}

export function getMerchantStockForEpoch(
  entry: MerchantShopEntry,
  epoch: number,
  purchases?: Record<string, number>,
): { maxStock: number; remaining: number } {
  const jitter = Math.floor(hash01(epoch, entry.baseStock, entry.buyFromNpcShells, 77) * 4) - 1;
  const maxStock = Math.max(2, entry.baseStock + jitter);
  const bought = purchases?.[purchaseKey(epoch, entry.itemId)] ?? 0;
  return {
    maxStock,
    remaining: Math.max(0, maxStock - bought),
  };
}

// ── P2P Marketplace Types & Supabase / Local Fallback Adapter ──

export type MarketListingCategory = 'material' | 'gear' | 'custom' | 'rare';
export type MarketPaymentType = 'shell' | 'barter';
export type MarketListingStatus = 'active' | 'sold_unclaimed' | 'claimed' | 'cancelled';

export interface CustomGearSnapshot {
  gear: GearInstance;
  invention?: InventedItem;
}

export interface MarketListing {
  id: string;
  seller_id: string;
  seller_nickname: string;
  item_id: string;
  item_name: string;
  quantity: number;
  item_category: MarketListingCategory;
  rarity: Rarity;
  stats_summary: string | null;
  custom_item_json: CustomGearSnapshot | null;
  payment_type: MarketPaymentType;
  price_shells: number | null;
  barter_item_id: ItemId | null;
  barter_quantity: number | null;
  status: MarketListingStatus;
  buyer_id: string | null;
  buyer_nickname: string | null;
  created_at: string;
  sold_at: string | null;
}

export function classifyMarketCategory(itemId: string): MarketListingCategory {
  if (itemId.startsWith('inv_')) return 'custom';
  const def = ITEMS[itemId as ItemId];
  if (!def) return 'material';
  if (isGearItem(itemId as ItemId)) return 'gear';
  if (def.rarity === 'rare' || def.rarity === 'epic') return 'rare';
  return 'material';
}

export function summarizeGearStats(itemId: string, snap?: CustomGearSnapshot | null): string | null {
  if (snap?.invention) {
    const inv = snap.invention;
    const plus = snap.gear.plus ? ` +${snap.gear.plus}` : '';
    if (inv.category === 'weapon') return `ATK +${Math.round(inv.power)}${inv.ranged ? ' · 원거리' : ''}${plus}`;
    if (inv.category === 'building') return `DEF +${Math.max(1, Math.round(inv.power / 3))}${plus}`;
    if (inv.category === 'tool') return `채집 +${(1 + inv.power).toFixed(1)}${plus}`;
  }
  const def = ITEMS[itemId as ItemId];
  if (!def) return null;
  const plus = snap?.gear?.plus ? ` +${snap.gear.plus}` : '';
  if (def.weapon) return `ATK +${def.weapon.atk}${def.weapon.ranged ? ' · 원거리' : ''}${plus}`;
  if (def.armor) return `DEF +${def.armor.def}${plus}`;
  if (def.tool) return `채집 +${def.tool.power.toFixed(1)}${plus}`;
  return null;
}

const LOCAL_MARKET_KEY = 'colonion_local_market_v1';

function seedLocalMarket(): MarketListing[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'seed-merchant-bro-1',
      seller_id: 'npc-bro-east',
      seller_nickname: '동쪽숲 상인 둘째형',
      item_id: 'obsidian_spear',
      item_name: '흑요석 창',
      quantity: 1,
      item_category: 'gear',
      rarity: 'rare',
      stats_summary: 'ATK +18 · 원거리',
      custom_item_json: {
        gear: { uid: 'seed-gear-1', itemId: 'obsidian_spear', quality: 'NORMAL', durability: 80, maxDurability: 80 },
      },
      payment_type: 'shell',
      price_shells: 18,
      barter_item_id: null,
      barter_quantity: null,
      status: 'active',
      buyer_id: null,
      buyer_nickname: null,
      created_at: nowIso,
      sold_at: null,
    },
    {
      id: 'seed-merchant-bro-2',
      seller_id: 'npc-bro-north',
      seller_nickname: '북쪽협곡 사냥꾼 부족',
      item_id: 'leather',
      item_name: '가죽',
      quantity: 3,
      item_category: 'material',
      rarity: 'uncommon',
      stats_summary: null,
      custom_item_json: null,
      payment_type: 'barter',
      price_shells: null,
      barter_item_id: 'flint',
      barter_quantity: 8,
      status: 'active',
      buyer_id: null,
      buyer_nickname: null,
      created_at: nowIso,
      sold_at: null,
    },
  ];
}

function readLocalListings(): MarketListing[] {
  try {
    const raw = localStorage.getItem(LOCAL_MARKET_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as MarketListing[];
    }
    const seeded = seedLocalMarket();
    localStorage.setItem(LOCAL_MARKET_KEY, JSON.stringify(seeded));
    return seeded;
  } catch {
    return seedLocalMarket();
  }
}

function writeLocalListings(rows: MarketListing[]) {
  try {
    localStorage.setItem(LOCAL_MARKET_KEY, JSON.stringify(rows));
  } catch {}
}

function isMissingMarketTable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; status?: number };
  return (
    e.code === '42P01' ||
    e.code === 'PGRST205' ||
    e.code === 'PGRST202' ||
    e.status === 404 ||
    (typeof e.message === 'string' && (e.message.includes('market_listings') || e.message.includes('purchase_market_listing')))
  );
}

export async function fetchMarketListings(userId?: string | null): Promise<{
  listings: MarketListing[];
  isLocalFallback: boolean;
}> {
  if (!userId) {
    return { listings: readLocalListings(), isLocalFallback: true };
  }
  try {
    const client = supabase as unknown as {
      from: (t: string) => {
        select: (cols: string) => {
          order: (c: string, o: { ascending: boolean }) => {
            limit: (n: number) => Promise<{ data: MarketListing[] | null; error: unknown }>;
          };
        };
      };
    };
    const { data, error } = await client
      .from('market_listings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(120);
    if (error) {
      if (isMissingMarketTable(error)) {
        return { listings: readLocalListings(), isLocalFallback: true };
      }
      throw error;
    }
    return { listings: data ?? [], isLocalFallback: false };
  } catch {
    return { listings: readLocalListings(), isLocalFallback: true };
  }
}

export async function createMarketListingRecord(
  payload: Omit<MarketListing, 'id' | 'status' | 'buyer_id' | 'buyer_nickname' | 'created_at' | 'sold_at'>,
  useCloud: boolean,
): Promise<{ ok: boolean; listing?: MarketListing }> {
  if (useCloud) {
    try {
      const client = supabase as unknown as {
        from: (t: string) => {
          insert: (row: Record<string, unknown>) => {
            select: (cols: string) => {
              single: () => Promise<{ data: MarketListing | null; error: unknown }>;
            };
          };
        };
      };
      const { data, error } = await client
        .from('market_listings')
        .insert({ ...payload, status: 'active' })
        .select('*')
        .single();
      if (!error && data) return { ok: true, listing: data };
      if (!isMissingMarketTable(error)) return { ok: false };
    } catch {
      // fall through to local board if table unmigrated
    }
  }
  const localRow: MarketListing = {
    ...payload,
    id: `local-${crypto.randomUUID()}`,
    status: 'active',
    buyer_id: null,
    buyer_nickname: null,
    created_at: new Date().toISOString(),
    sold_at: null,
  };
  const next = [localRow, ...readLocalListings()];
  writeLocalListings(next);
  return { ok: true, listing: localRow };
}

export async function atomicBuyMarketListing(
  listingId: string,
  buyerId: string,
  buyerNickname: string,
  useCloud: boolean,
): Promise<{ ok: boolean; listing?: MarketListing; reason?: string }> {
  if (useCloud && !listingId.startsWith('local-') && !listingId.startsWith('seed-')) {
    try {
      const client = supabase as unknown as {
        rpc: (fn: string, args: Record<string, unknown>) => Promise<{
          data: { ok?: boolean; listing?: MarketListing; reason?: string } | null;
          error: unknown;
        }>;
      };
      const { data, error } = await client.rpc('purchase_market_listing', {
        p_listing_id: listingId,
        p_buyer_nickname: buyerNickname,
      });
      if (!error && data) {
        return { ok: !!data.ok, listing: data.listing, reason: data.reason };
      }
      if (!isMissingMarketTable(error)) {
        return { ok: false, reason: 'NETWORK_ERROR' };
      }
    } catch {
      return { ok: false, reason: 'NETWORK_ERROR' };
    }
  }

  const rows = readLocalListings();
  const idx = rows.findIndex((r) => r.id === listingId && r.status === 'active' && r.seller_id !== buyerId);
  if (idx === -1) return { ok: false, reason: 'ALREADY_SOLD_OR_OWN_LISTING' };
  const updated: MarketListing = {
    ...rows[idx],
    status: 'sold_unclaimed',
    buyer_id: buyerId,
    buyer_nickname: buyerNickname,
    sold_at: new Date().toISOString(),
  };
  rows[idx] = updated;
  writeLocalListings(rows);
  return { ok: true, listing: updated };
}

export async function updateSellerListingStatus(
  listingId: string,
  sellerId: string,
  nextStatus: 'claimed' | 'cancelled',
  useCloud: boolean,
): Promise<boolean> {
  if (useCloud && !listingId.startsWith('local-') && !listingId.startsWith('seed-')) {
    try {
      const client = supabase as unknown as {
        from: (t: string) => {
          update: (vals: Record<string, unknown>) => {
            eq: (c: string, v: string) => {
              eq: (c2: string, v2: string) => Promise<{ error: unknown }>;
            };
          };
        };
      };
      const { error } = await client
        .from('market_listings')
        .update({ status: nextStatus })
        .eq('id', listingId)
        .eq('seller_id', sellerId);
      if (!error) return true;
      if (!isMissingMarketTable(error)) return false;
    } catch {
      return false;
    }
  }
  const rows = readLocalListings();
  const idx = rows.findIndex((r) => r.id === listingId && r.seller_id === sellerId);
  if (idx === -1) return false;
  rows[idx] = { ...rows[idx], status: nextStatus };
  writeLocalListings(rows);
  return true;
}

export function stackSummary(stacks: Stack[]): string {
  return stacks.map((s) => `${s.itemId}×${s.count}`).join(', ');
}
