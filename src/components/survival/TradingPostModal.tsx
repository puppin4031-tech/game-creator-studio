import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Search, Store, Users, X } from 'lucide-react';
import { ITEMS, ITEM_IDS, isGearItem, type ItemId } from '@/lib/survival/items';
import type { GearInstance, Stack } from '@/lib/survival/types';
import type { InventedItem } from '@/lib/survival/inventedItems';
import {
  MERCHANT_SHOP_POOL,
  atomicBuyMarketListing,
  classifyMarketCategory,
  createMarketListingRecord,
  fetchMarketListings,
  formatMerchantRefreshCountdown,
  getMerchantStockForEpoch,
  isUntradeableItem,
  merchantBuybackPrice,
  merchantEpoch,
  summarizeGearStats,
  updateSellerListingStatus,
  type CustomGearSnapshot,
  type MarketListing,
  type MarketPaymentType,
} from '@/lib/survival/tradingPost';
import { WANDERING_MERCHANT_PIXEL_ART_URL } from '@/assets/survival/tradingPostPixelArt';
import { useSpriteAnimations } from '@/hooks/useSpriteAnimations';
import SpriteAnimator from '@/components/survival/SpriteAnimator';
import { ItemIcon } from '@/components/survival/ItemIcon';
import { useLanguage } from '@/i18n/LanguageContext';
import { useTracker } from '@/contexts/TrackerContext';
import { toast } from 'sonner';

type MainTab = 'shop' | 'market';
type ShopSubTab = 'buy' | 'sell';
type MarketFilter = 'all' | 'gear' | 'custom' | 'material' | 'rare' | 'mine';

export interface TradingPostModalProps {
  open: boolean;
  onClose: () => void;
  userId?: string | null;
  playerNickname: string;
  backpack: Stack[];
  storage: Stack[];
  gear: GearInstance[];
  storedGear: GearInstance[];
  equippedUids: Set<string>;
  inventions: InventedItem[];
  shopPurchases?: Record<string, number>;
  onBuyFromShop: (itemId: ItemId, shellCost: number, epochKey: string) => boolean;
  onSellToShop: (itemId: ItemId, qty: number, shellEarned: number) => boolean;
  onEscrowForListing: (params: {
    kind: 'stack' | 'gear';
    itemId: ItemId;
    qty: number;
    gearUid?: string;
  }) => CustomGearSnapshot | boolean;
  onRestoreListingItem: (listing: MarketListing) => void;
  onCompleteBuyerPurchase: (listing: MarketListing) => boolean;
  onRefundBuyerPayment: (listing: MarketListing) => void;
  onClaimSellerPayout: (listing: MarketListing) => void;
}

export const TradingPostModal: React.FC<TradingPostModalProps> = ({
  open,
  onClose,
  userId,
  playerNickname,
  backpack,
  storage,
  gear,
  storedGear,
  equippedUids,
  inventions,
  shopPurchases,
  onBuyFromShop,
  onSellToShop,
  onEscrowForListing,
  onRestoreListingItem,
  onCompleteBuyerPurchase,
  onRefundBuyerPayment,
  onClaimSellerPayout,
}) => {
  const { t, tItem } = useLanguage();
  const { inspectMaterial } = useTracker();
  const { data: npcAnim } = useSpriteAnimations('npc_wandering_merchant');

  const [tab, setTab] = useState<MainTab>('shop');
  const [shopSub, setShopSub] = useState<ShopSubTab>('buy');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [quipIndex, setQuipIndex] = useState(0);

  // Market state
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loadingMarket, setLoadingMarket] = useState(false);
  const [isLocalFallback, setIsLocalFallback] = useState(false);
  const [filter, setFilter] = useState<MarketFilter>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // List-item modal state
  const [showCreate, setShowCreate] = useState(false);
  const [listMode, setListMode] = useState<'stack' | 'gear'>('stack');
  const [selStackItem, setSelStackItem] = useState<ItemId | ''>('');
  const [selStackQty, setSelStackQty] = useState(1);
  const [selGearUid, setSelGearUid] = useState<string>('');
  const [paymentType, setPaymentType] = useState<MarketPaymentType>('shell');
  const [askShells, setAskShells] = useState(10);
  const [barterItemId, setBarterItemId] = useState<ItemId>('flint');
  const [barterQty, setBarterQty] = useState(5);

  const selfSellerId = userId || 'local-guest-self';

  useEffect(() => {
    if (!open) return;
    setQuipIndex((q) => (q + 1) % 3);
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  const loadMarket = useCallback(async () => {
    setLoadingMarket(true);
    try {
      const res = await fetchMarketListings(userId);
      setListings(res.listings);
      setIsLocalFallback(res.isLocalFallback);
    } finally {
      setLoadingMarket(false);
    }
  }, [userId]);

  useEffect(() => {
    if (open && tab === 'market') {
      void loadMarket();
    }
  }, [open, tab, loadMarket]);

  // Combined owned counts (backpack + storage)
  const ownedMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of backpack) m.set(s.itemId, (m.get(s.itemId) ?? 0) + s.count);
    for (const s of storage) m.set(s.itemId, (m.get(s.itemId) ?? 0) + s.count);
    return m;
  }, [backpack, storage]);

  const shellBalance = ownedMap.get('shell') ?? 0;
  const epoch = merchantEpoch(nowMs);
  const countdown = formatMerchantRefreshCountdown(nowMs);

  // Sellable stack items owned by player (strictly excluding shells & Shaman quest items)
  const sellableStacks = useMemo(() => {
    const out: { itemId: ItemId; count: number; unitShells: number }[] = [];
    for (const [id, cnt] of ownedMap.entries()) {
      if (cnt <= 0 || isUntradeableItem(id)) continue;
      if (!(id in ITEMS)) continue;
      const unitShells = merchantBuybackPrice(id);
      if (unitShells > 0) {
        out.push({ itemId: id as ItemId, count: cnt, unitShells });
      }
    }
    return out.sort((a, b) => b.count - a.count);
  }, [ownedMap]);

  // Unequipped gear pieces (both standard & AI/custom crafted weapons)
  const unequippedGear = useMemo(() => {
    const all = [...gear, ...storedGear];
    const seen = new Set<string>();
    return all.filter((g) => {
      if (equippedUids.has(g.uid) || seen.has(g.uid)) return false;
      if (isUntradeableItem(g.itemId)) return false;
      seen.add(g.uid);
      return true;
    });
  }, [gear, storedGear, equippedUids]);

  // Catalog of valid barter request materials
  const barterCatalog = useMemo(
    () =>
      ITEM_IDS.filter(
        (id) =>
          !isUntradeableItem(id) &&
          !isGearItem(id) &&
          (ITEMS[id].category === 'material' ||
            ITEMS[id].category === 'ore' ||
            ITEMS[id].category === 'processed' ||
            ITEMS[id].category === 'food'),
      ),
    [],
  );

  const unclaimedSoldCount = useMemo(
    () => listings.filter((l) => l.seller_id === selfSellerId && l.status === 'sold_unclaimed').length,
    [listings, selfSellerId],
  );

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      if (filter === 'mine') {
        if (l.seller_id !== selfSellerId) return false;
        if (l.status === 'cancelled' || l.status === 'claimed') return false;
      } else {
        if (l.status !== 'active') return false;
        if (filter !== 'all' && l.item_category !== filter) return false;
      }
      if (!q) return true;
      const locName =
        l.item_id in ITEMS
          ? tItem(l.item_id as ItemId, l.item_name).toLowerCase()
          : l.item_name.toLowerCase();
      return (
        locName.includes(q) ||
        l.item_name.toLowerCase().includes(q) ||
        l.seller_nickname.toLowerCase().includes(q)
      );
    });
  }, [listings, filter, search, selfSellerId, tItem]);

  if (!open) return null;

  const npcSheet = npcAnim?.idle;
  const quipKeys = ['market.quip1', 'market.quip2', 'market.quip3'] as const;

  const handleCreateListing = async () => {
    if (listMode === 'stack') {
      if (!selStackItem || isUntradeableItem(selStackItem)) {
        toast.warning(t('market.errUntradeable'));
        return;
      }
      const maxOwned = ownedMap.get(selStackItem) ?? 0;
      const qty = Math.max(1, Math.min(maxOwned, Math.floor(selStackQty) || 1));
      if (maxOwned < qty) {
        toast.error(t('market.errNotEnoughItem'));
        return;
      }
      const def = ITEMS[selStackItem];
      const okEscrow = onEscrowForListing({ kind: 'stack', itemId: selStackItem, qty });
      if (!okEscrow) return;

      const res = await createMarketListingRecord(
        {
          seller_id: selfSellerId,
          seller_nickname: playerNickname || '원시인',
          item_id: selStackItem,
          item_name: def?.name ?? selStackItem,
          quantity: qty,
          item_category: classifyMarketCategory(selStackItem),
          rarity: def?.rarity ?? 'common',
          stats_summary: null,
          custom_item_json: null,
          payment_type: paymentType,
          price_shells: paymentType === 'shell' ? Math.max(1, Math.floor(askShells) || 1) : null,
          barter_item_id: paymentType === 'barter' ? barterItemId : null,
          barter_quantity: paymentType === 'barter' ? Math.max(1, Math.floor(barterQty) || 1) : null,
        },
        !!userId && !isLocalFallback,
      );

      if (!res.ok || !res.listing) {
        onRestoreListingItem({
          id: 'rollback',
          seller_id: selfSellerId,
          seller_nickname: playerNickname,
          item_id: selStackItem,
          item_name: def?.name ?? selStackItem,
          quantity: qty,
          item_category: classifyMarketCategory(selStackItem),
          rarity: def?.rarity ?? 'common',
          stats_summary: null,
          custom_item_json: null,
          payment_type: paymentType,
          price_shells: null,
          barter_item_id: null,
          barter_quantity: null,
          status: 'cancelled',
          buyer_id: null,
          buyer_nickname: null,
          created_at: '',
          sold_at: null,
        });
        toast.error(t('market.errListFailed'));
        return;
      }
      setShowCreate(false);
      toast.success(t('market.listedSuccess'));
      void loadMarket();
    } else {
      const gPiece = unequippedGear.find((g) => g.uid === selGearUid);
      if (!gPiece || isUntradeableItem(gPiece.itemId)) {
        toast.warning(t('market.errSelectGear'));
        return;
      }
      const snap = onEscrowForListing({
        kind: 'gear',
        itemId: gPiece.itemId,
        qty: 1,
        gearUid: gPiece.uid,
      });
      if (!snap || typeof snap === 'boolean') return;

      const inv = inventions.find((i) => i.id === gPiece.itemId);
      const def = ITEMS[gPiece.itemId];
      const itemName = inv?.name ?? def?.name ?? gPiece.itemId;
      const statsText = summarizeGearStats(gPiece.itemId, snap);

      const res = await createMarketListingRecord(
        {
          seller_id: selfSellerId,
          seller_nickname: playerNickname || '원시인',
          item_id: gPiece.itemId,
          item_name: itemName,
          quantity: 1,
          item_category: inv ? 'custom' : 'gear',
          rarity: def?.rarity ?? 'rare',
          stats_summary: statsText,
          custom_item_json: snap,
          payment_type: paymentType,
          price_shells: paymentType === 'shell' ? Math.max(1, Math.floor(askShells) || 1) : null,
          barter_item_id: paymentType === 'barter' ? barterItemId : null,
          barter_quantity: paymentType === 'barter' ? Math.max(1, Math.floor(barterQty) || 1) : null,
        },
        !!userId && !isLocalFallback,
      );

      if (!res.ok || !res.listing) {
        onRestoreListingItem({
          id: 'rollback-gear',
          seller_id: selfSellerId,
          seller_nickname: playerNickname,
          item_id: gPiece.itemId,
          item_name: itemName,
          quantity: 1,
          item_category: inv ? 'custom' : 'gear',
          rarity: def?.rarity ?? 'rare',
          stats_summary: statsText,
          custom_item_json: snap,
          payment_type: paymentType,
          price_shells: null,
          barter_item_id: null,
          barter_quantity: null,
          status: 'cancelled',
          buyer_id: null,
          buyer_nickname: null,
          created_at: '',
          sold_at: null,
        });
        toast.error(t('market.errListFailed'));
        return;
      }
      setShowCreate(false);
      toast.success(t('market.listedSuccess'));
      void loadMarket();
    }
  };

  const handleBuyListing = async (listing: MarketListing) => {
    if (listing.seller_id === selfSellerId) return;
    if (listing.payment_type === 'shell') {
      const need = listing.price_shells ?? 1;
      if (shellBalance < need) {
        toast.error(t('market.errNotEnoughShells', { need }));
        return;
      }
    } else if (listing.barter_item_id) {
      const need = listing.barter_quantity ?? 1;
      const haveCnt = ownedMap.get(listing.barter_item_id) ?? 0;
      if (haveCnt < need) {
        const bName = tItem(listing.barter_item_id, ITEMS[listing.barter_item_id]?.name ?? listing.barter_item_id);
        toast.error(t('market.errNotEnoughBarter', { item: bName, need }));
        return;
      }
    }

    setBusyId(listing.id);
    try {
      // Deduct buyer payment & grant item locally first after atomic DB lock
      const res = await atomicBuyMarketListing(
        listing.id,
        selfSellerId,
        playerNickname || '원시인',
        !!userId && !isLocalFallback,
      );
      if (!res.ok) {
        toast.error(t('market.errAlreadySold'));
        void loadMarket();
        return;
      }
      const paidOk = onCompleteBuyerPurchase(res.listing ?? listing);
      if (!paidOk) {
        onRefundBuyerPayment(listing);
        return;
      }
      toast.success(t('market.buySuccess', { name: listing.item_name }));
      void loadMarket();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelListing = async (listing: MarketListing) => {
    setBusyId(listing.id);
    try {
      const ok = await updateSellerListingStatus(
        listing.id,
        selfSellerId,
        'cancelled',
        !!userId && !isLocalFallback,
      );
      if (!ok) {
        toast.error(t('market.errActionFailed'));
        return;
      }
      onRestoreListingItem(listing);
      toast.success(t('market.cancelSuccess'));
      void loadMarket();
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimPayout = async (listing: MarketListing) => {
    setBusyId(listing.id);
    try {
      const ok = await updateSellerListingStatus(
        listing.id,
        selfSellerId,
        'claimed',
        !!userId && !isLocalFallback,
      );
      if (!ok) {
        toast.error(t('market.errActionFailed'));
        return;
      }
      onClaimSellerPayout(listing);
      toast.success(t('market.claimSuccess'));
      void loadMarket();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1400] flex flex-col bg-[#1f140d] text-amber-100 font-pixel pt-[env(safe-area-inset-top)]"
      role="dialog"
      aria-modal="true"
      aria-label={t('market.modalTitle')}
    >
      {/* Top Carved-Wood Header */}
      <header className="flex items-center justify-between gap-2 border-b-4 border-[#2b1d14] bg-[#8b5a2b] px-3 py-2.5 shadow-md">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-lg leading-none">🐚</span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-amber-50">
              {t('market.modalTitle')}
            </h2>
            <p className="truncate text-[10px] text-amber-200/90">
              {t('market.networkSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Shell Currency Pill */}
          <div className="pixelated flex items-center gap-1 rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14] px-2.5 py-1 text-xs font-extrabold text-amber-300 shadow-inner">
            <ItemIcon k="item-shell" size={15} />
            <span className="tabular-nums">{shellBalance}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dock.close')}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2b1d14] bg-[#5c3a1d] text-amber-100 hover:bg-[#734824]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Dual Primary Tabs: [ 상점 | 장터 ] */}
      <div className="grid grid-cols-2 gap-2 border-b-2 border-[#2b1d14] bg-[#2b1d14] p-2">
        <button
          type="button"
          onClick={() => setTab('shop')}
          className={`pixelated flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-xs font-extrabold whitespace-nowrap transition-all ${
            tab === 'shop'
              ? 'border-[#1a110b] bg-[#9e6738] text-amber-50 shadow-[2px_2px_0_0_#1a110b]'
              : 'border-[#3a2518] bg-[#3a2518] text-amber-200/75 hover:text-amber-100'
          }`}
        >
          <Store className="h-4 w-4 shrink-0" />
          <span>{t('market.tabShop')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('market')}
          className={`pixelated relative flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-xs font-extrabold whitespace-nowrap transition-all ${
            tab === 'market'
              ? 'border-[#1a110b] bg-[#9e6738] text-amber-50 shadow-[2px_2px_0_0_#1a110b]'
              : 'border-[#3a2518] bg-[#3a2518] text-amber-200/75 hover:text-amber-100'
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span>{t('market.tabMarket')}</span>
          {unclaimedSoldCount > 0 && (
            <span className="ml-1 rounded-full bg-emerald-500 px-1.5 py-0.2 text-[9px] font-black text-[#1a110b]">
              {unclaimedSoldCount}
            </span>
          )}
        </button>
      </div>

      {/* Main Content */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {/* ══════════════════ TAB 1: CHEEKY NPC SHOP ══════════════════ */}
        {tab === 'shop' && (
          <div className="space-y-3">
            {/* Merchant Banner + Quip + Countdown */}
            <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#8b5a2b] bg-[#2b1d14] p-2.5">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border-2 border-[#8b5a2b] bg-[#4a2e19]">
                {npcSheet?.url ? (
                  <SpriteAnimator
                    url={npcSheet.url}
                    frames={npcSheet.frame_count}
                    fps={npcSheet.fps}
                    height={44}
                    fallback={<img src={WANDERING_MERCHANT_PIXEL_ART_URL} alt="" className="pixelated h-11 w-11 object-contain" />}
                  />
                ) : (
                  <img src={WANDERING_MERCHANT_PIXEL_ART_URL} alt="" className="pixelated h-11 w-11 object-contain" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <b className="truncate text-xs text-amber-300">{t('market.merchantName')}</b>
                  <span className="shrink-0 rounded bg-[#3a2518] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-300 whitespace-nowrap">
                    🔄 {countdown}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-amber-100/95">
                  “{t(quipKeys[quipIndex])}”
                </p>
              </div>
            </div>

            {/* Buy / Sell Sub-Switch */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setShopSub('buy')}
                className={`pixelated min-h-9 rounded-lg border-2 border-[#2b1d14] px-2 text-xs font-bold whitespace-nowrap ${
                  shopSub === 'buy'
                    ? 'bg-amber-500 text-[#1a110b]'
                    : 'bg-[#3a2518] text-amber-200'
                }`}
              >
                {t('market.shopBuyTab')} (20)
              </button>
              <button
                type="button"
                onClick={() => setShopSub('sell')}
                className={`pixelated min-h-9 rounded-lg border-2 border-[#2b1d14] px-2 text-xs font-bold whitespace-nowrap ${
                  shopSub === 'sell'
                    ? 'bg-amber-500 text-[#1a110b]'
                    : 'bg-[#3a2518] text-amber-200'
                }`}
              >
                {t('market.shopSellTab')} ({sellableStacks.length})
              </button>
            </div>

            {/* NPC Shop: Buy 20 Rotating Materials */}
            {shopSub === 'buy' ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {MERCHANT_SHOP_POOL.map((entry) => {
                  const def = ITEMS[entry.itemId];
                  const { maxStock, remaining } = getMerchantStockForEpoch(entry, epoch, shopPurchases);
                  const ownedCnt = ownedMap.get(entry.itemId) ?? 0;
                  const canBuy = remaining > 0 && shellBalance >= entry.buyFromNpcShells;
                  return (
                    <div
                      key={entry.itemId}
                      className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#2b1d14] bg-[#3a2518] p-2.5 shadow-[2px_2px_0_0_#1a110b]"
                    >
                      <button
                        type="button"
                        onClick={() => inspectMaterial(entry.itemId)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#5c3a1d] bg-[#2b1d14]">
                          {def && <ItemIcon k={def.sprite} size={24} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-amber-50">
                            {tItem(entry.itemId, def?.name ?? entry.itemId)}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-amber-200/80">
                            <span>
                              {t('market.stock')}: <b className={remaining > 0 ? 'text-emerald-300' : 'text-rose-400'}>{remaining}/{maxStock}</b>
                            </span>
                            <span>{t('guide.owned', { count: ownedCnt })}</span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() =>
                          onBuyFromShop(entry.itemId, entry.buyFromNpcShells, `${epoch}:${entry.itemId}`)
                        }
                        className="pixelated flex min-h-10 shrink-0 items-center gap-1 rounded-lg border-2 border-[#2b1d14] bg-[#8b5a2b] px-2.5 py-1.5 text-xs font-extrabold text-amber-50 shadow-[1px_1px_0_0_#1a110b] hover:bg-[#9e6738] disabled:opacity-40 whitespace-nowrap"
                      >
                        <span>🐚 {entry.buyFromNpcShells}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* NPC Shop: Sell Player Items for Shells */
              <div className="space-y-2">
                <p className="rounded-lg border border-[#5c3a1d] bg-[#2b1d14]/70 px-2.5 py-1.5 text-[10px] text-amber-200/85">
                  {t('market.sellHint')}
                </p>
                {sellableStacks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-amber-200/60">{t('market.emptySellable')}</p>
                ) : (
                  sellableStacks.map((row) => {
                    const def = ITEMS[row.itemId];
                    return (
                      <div
                        key={row.itemId}
                        className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#2b1d14] bg-[#3a2518] p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#5c3a1d] bg-[#2b1d14]">
                            {def && <ItemIcon k={def.sprite} size={22} />}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-amber-50">
                              {tItem(row.itemId, def?.name ?? row.itemId)} ×{row.count}
                            </div>
                            <div className="text-[10px] text-emerald-300">
                              1개당 +{row.unitShells} 🐚
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSellToShop(row.itemId, 1, row.unitShells)}
                            className="pixelated min-h-9 rounded-lg border-2 border-[#2b1d14] bg-[#6e4626] px-2 text-[11px] font-bold text-amber-100 hover:bg-[#8b5a2b] whitespace-nowrap"
                          >
                            ×1 (+{row.unitShells}🐚)
                          </button>
                          {row.count >= 5 && (
                            <button
                              type="button"
                              onClick={() => onSellToShop(row.itemId, 5, row.unitShells * 5)}
                              className="pixelated min-h-9 rounded-lg border-2 border-[#2b1d14] bg-[#8b5a2b] px-2 text-[11px] font-extrabold text-amber-50 hover:bg-[#9e6738] whitespace-nowrap"
                            >
                              ×5 (+{row.unitShells * 5}🐚)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════ TAB 2: P2P MARKETPLACE ══════════════════ */}
        {tab === 'market' && (
          <div className="space-y-2.5">
            {isLocalFallback && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-2.5 py-1.5 text-[10px] text-amber-200">
                {t('market.localFallbackNotice')}
              </div>
            )}

            {/* Top Action Row: Search + Refresh + List Item */}
            <div className="flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-300/60" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('market.searchPlaceholder')}
                  className="h-9 w-full rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] pl-8 pr-2 text-xs text-amber-100 placeholder:text-amber-200/45 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
              <button
                type="button"
                onClick={() => void loadMarket()}
                aria-label="Refresh"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#5c3a1d] text-amber-100 hover:bg-[#734824]"
              >
                <RefreshCw className={`h-4 w-4 ${loadingMarket ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selStackItem && sellableStacks[0]) setSelStackItem(sellableStacks[0].itemId);
                  if (!selGearUid && unequippedGear[0]) setSelGearUid(unequippedGear[0].uid);
                  setShowCreate(true);
                }}
                className="pixelated flex h-9 shrink-0 items-center gap-1 rounded-lg border-2 border-[#2b1d14] bg-amber-500 px-2.5 text-xs font-extrabold text-[#1a110b] shadow-[1px_1px_0_0_#1a110b] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('market.listItemBtn')}</span>
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
              {(
                [
                  ['all', t('market.filter.all')],
                  ['gear', t('market.filter.gear')],
                  ['custom', t('market.filter.custom')],
                  ['material', t('market.filter.material')],
                  ['rare', t('market.filter.rare')],
                  ['mine', `${t('market.filter.mine')}${unclaimedSoldCount > 0 ? ` (${unclaimedSoldCount})` : ''}`],
                ] as [MarketFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`pixelated shrink-0 rounded-lg border-2 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                    filter === key
                      ? 'border-[#1a110b] bg-[#8b5a2b] text-amber-50'
                      : 'border-[#2b1d14] bg-[#2b1d14] text-amber-200/75'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Listings Feed */}
            <div className="space-y-2">
              {filteredListings.length === 0 ? (
                <div className="rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14]/60 py-10 text-center text-xs text-amber-200/65">
                  {t('market.emptyListings')}
                </div>
              ) : (
                filteredListings.map((l) => {
                  const def = ITEMS[l.item_id as ItemId];
                  const spriteKey =
                    def?.sprite ??
                    (l.item_category === 'custom' ? 'item-obsidian-spear' : 'item-flint');
                  const displayName =
                    l.item_id in ITEMS
                      ? tItem(l.item_id as ItemId, l.item_name)
                      : l.item_name;
                  const isMine = l.seller_id === selfSellerId;
                  const barterDef = l.barter_item_id ? ITEMS[l.barter_item_id] : undefined;

                  return (
                    <div
                      key={l.id}
                      className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#2b1d14] bg-[#3a2518] p-2.5 shadow-[2px_2px_0_0_#1a110b]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#5c3a1d] bg-[#2b1d14]">
                          <ItemIcon k={spriteKey} size={26} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <b className="truncate text-xs text-amber-50">
                              {displayName} ×{l.quantity}
                            </b>
                            {l.item_category === 'custom' && (
                              <span className="rounded bg-purple-700/80 px-1 py-0.2 text-[9px] font-bold text-purple-100 whitespace-nowrap">
                                AI
                              </span>
                            )}
                          </div>
                          {l.stats_summary && (
                            <div className="truncate text-[10px] font-bold text-emerald-300">
                              {l.stats_summary}
                            </div>
                          )}
                          <div className="truncate text-[10px] text-amber-200/70">
                            {l.seller_nickname}
                            {l.status === 'sold_unclaimed' && l.buyer_nickname
                              ? ` → ${l.buyer_nickname}`
                              : ''}
                          </div>
                        </div>
                      </div>

                      {/* Price + Action Column */}
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {/* Requested Payment Badge */}
                        {l.payment_type === 'shell' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2 py-0.5 text-xs font-extrabold text-amber-300 whitespace-nowrap">
                            🐚 {l.price_shells}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2 py-0.5 text-[11px] font-extrabold text-sky-200 whitespace-nowrap">
                            {barterDef && <ItemIcon k={barterDef.sprite} size={13} />}
                            <span>
                              {l.barter_item_id
                                ? tItem(l.barter_item_id, barterDef?.name ?? l.barter_item_id)
                                : ''}{' '}
                              ×{l.barter_quantity}
                            </span>
                          </span>
                        )}

                        {isMine ? (
                          l.status === 'sold_unclaimed' ? (
                            <button
                              type="button"
                              disabled={busyId === l.id}
                              onClick={() => void handleClaimPayout(l)}
                              className="pixelated rounded-lg border-2 border-[#2b1d14] bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-[#1a110b] whitespace-nowrap"
                            >
                              {t('market.claimBtn')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === l.id}
                              onClick={() => void handleCancelListing(l)}
                              className="pixelated rounded-lg border-2 border-[#2b1d14] bg-rose-800 px-2 py-1 text-[10px] font-bold text-rose-100 whitespace-nowrap"
                            >
                              {t('market.cancelBtn')}
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === l.id}
                            onClick={() => void handleBuyListing(l)}
                            className="pixelated rounded-lg border-2 border-[#2b1d14] bg-[#8b5a2b] px-2.5 py-1 text-[11px] font-extrabold text-amber-50 hover:bg-[#9e6738] disabled:opacity-40 whitespace-nowrap"
                          >
                            {t('market.tradeBtn')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════ CREATE LISTING DIALOG ══════════════════ */}
      {showCreate && (
        <div
          className="fixed inset-0 z-[1500] flex items-center justify-center bg-black/65 p-3"
          onClick={() => setShowCreate(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pixelated w-full max-w-[340px] overflow-hidden rounded-2xl border-4 border-[#2b1d14] bg-[#3a2518] text-amber-100 shadow-[4px_4px_0_0_#1a110b]"
          >
            <div className="flex items-center justify-between border-b-3 border-[#2b1d14] bg-[#8b5a2b] px-3.5 py-2">
              <b className="text-xs text-amber-50">{t('market.listModalTitle')}</b>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="flex h-6 w-6 items-center justify-center rounded bg-[#2b1d14]/50 text-amber-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-3 p-3.5 text-xs">
              {/* Item Type Switch: Materials vs Gear/Custom Weapons */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setListMode('stack')}
                  className={`rounded-lg border-2 border-[#2b1d14] py-1.5 text-[11px] font-bold ${
                    listMode === 'stack' ? 'bg-amber-500 text-[#1a110b]' : 'bg-[#2b1d14] text-amber-200'
                  }`}
                >
                  {t('market.filter.material')} ({sellableStacks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setListMode('gear')}
                  className={`rounded-lg border-2 border-[#2b1d14] py-1.5 text-[11px] font-bold ${
                    listMode === 'gear' ? 'bg-amber-500 text-[#1a110b]' : 'bg-[#2b1d14] text-amber-200'
                  }`}
                >
                  {t('market.filter.gear')} ({unequippedGear.length})
                </button>
              </div>

              {listMode === 'stack' ? (
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-amber-200">
                    {t('market.selectItem')}
                  </label>
                  <select
                    value={selStackItem}
                    onChange={(e) => {
                      setSelStackItem(e.target.value as ItemId);
                      setSelStackQty(1);
                    }}
                    className="h-9 w-full rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] px-2 text-xs text-amber-100"
                  >
                    {sellableStacks.map((s) => (
                      <option key={s.itemId} value={s.itemId}>
                        {tItem(s.itemId, ITEMS[s.itemId]?.name ?? s.itemId)} (×{s.count})
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-200">{t('market.quantity')}</span>
                    <input
                      type="number"
                      min={1}
                      max={selStackItem ? ownedMap.get(selStackItem) ?? 1 : 1}
                      value={selStackQty}
                      onChange={(e) => setSelStackQty(Math.max(1, Number(e.target.value) || 1))}
                      className="h-8 w-24 rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] px-2 text-right text-xs text-amber-100"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-amber-200">
                    {t('market.selectGear')}
                  </label>
                  <select
                    value={selGearUid}
                    onChange={(e) => setSelGearUid(e.target.value)}
                    className="h-9 w-full rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] px-2 text-xs text-amber-100"
                  >
                    {unequippedGear.map((g) => {
                      const inv = inventions.find((i) => i.id === g.itemId);
                      const label = inv
                        ? `[AI] ${inv.name}`
                        : tItem(g.itemId, ITEMS[g.itemId]?.name ?? g.itemId);
                      return (
                        <option key={g.uid} value={g.uid}>
                          {label} {g.plus ? `+${g.plus}` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Requested Payment Type: Shells OR Barter */}
              <div className="space-y-2 border-t border-[#5c3a1d] pt-2.5">
                <label className="block text-[11px] font-bold text-amber-200">
                  {t('market.paymentMethod')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentType('shell')}
                    className={`rounded-lg border-2 border-[#2b1d14] py-1.5 text-[11px] font-bold ${
                      paymentType === 'shell' ? 'bg-amber-400 text-[#1a110b]' : 'bg-[#2b1d14] text-amber-200'
                    }`}
                  >
                    🐚 {t('market.payShell')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentType('barter')}
                    className={`rounded-lg border-2 border-[#2b1d14] py-1.5 text-[11px] font-bold ${
                      paymentType === 'barter' ? 'bg-sky-400 text-[#1a110b]' : 'bg-[#2b1d14] text-amber-200'
                    }`}
                  >
                    ⇄ {t('market.payBarter')}
                  </button>
                </div>

                {paymentType === 'shell' ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-200">{t('market.askShells')}</span>
                    <input
                      type="number"
                      min={1}
                      max={99999}
                      value={askShells}
                      onChange={(e) => setAskShells(Math.max(1, Number(e.target.value) || 1))}
                      className="h-8 w-28 rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] px-2 text-right text-xs text-amber-300 font-bold"
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <select
                      value={barterItemId}
                      onChange={(e) => setBarterItemId(e.target.value as ItemId)}
                      className="h-9 w-full rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] px-2 text-xs text-amber-100"
                    >
                      {barterCatalog.map((id) => (
                        <option key={id} value={id}>
                          {tItem(id, ITEMS[id].name)}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-amber-200">{t('market.askBarterQty')}</span>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        value={barterQty}
                        onChange={(e) => setBarterQty(Math.max(1, Number(e.target.value) || 1))}
                        className="h-8 w-24 rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14] px-2 text-right text-xs text-sky-200 font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={
                  (listMode === 'stack' && (!selStackItem || sellableStacks.length === 0)) ||
                  (listMode === 'gear' && (!selGearUid || unequippedGear.length === 0))
                }
                onClick={() => void handleCreateListing()}
                className="pixelated min-h-10 w-full rounded-xl border-2 border-[#2b1d14] bg-emerald-500 py-2 text-xs font-extrabold text-[#1a110b] shadow-[2px_2px_0_0_#1a110b] disabled:opacity-40"
              >
                {t('market.confirmListBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
