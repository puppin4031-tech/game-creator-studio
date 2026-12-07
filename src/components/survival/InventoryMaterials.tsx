import { useState, useMemo, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, BookOpen, Coins, HelpCircle, Minus, Plus, Shield, Swords, Trash2, Utensils, Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ITEMS, type ItemId, type ItemDef } from '@/lib/survival/items';
import type { GearInstance, Stack } from '@/lib/survival/types';
import type { GearSlot, Loadout } from '@/lib/survival/equipment';
import { sellPrice } from '@/lib/survival/landmarks';
import { useLanguage } from '@/i18n/LanguageContext';
import { useTracker } from '@/contexts/TrackerContext';

export interface InventoryMaterialsProps {
  stacks: Stack[];
  gear?: GearInstance[];
  loadout?: Loadout;
  location: 'backpack' | 'storage';
  canTransfer: boolean;
  ready: boolean;
  onTransfer: (id: ItemId, count?: number) => void;
  onTransferGear?: (uid: string) => void;
  onDrop?: (drops: Stack[]) => void;
  onDropGear?: (uid: string) => void;
  onUse: (id: ItemId, count?: number) => void;
  onEquip?: (slot: GearSlot, uid: string | null) => void;
  onSell?: (id: ItemId, uid?: string) => void;
  icon: (id: ItemId) => ReactNode;
}

/**
 * Unified inventory & storage interface:
 * - Clean top `[재료 | 장비]` sub-tabs so players don't scroll endlessly.
 * - Zero auto-popup numeric keyboard: starts at `[ 1 ]` with `+` / `-` buttons;
 *   only opens direct numeric input when tapping the `[ n ]` badge itself.
 * - Single unified horizontal action bar: `옮기기 | 먹기 (식용만) | 버리기`.
 */
export default function InventoryMaterials({
  stacks,
  gear = [],
  loadout,
  location,
  canTransfer,
  ready,
  onTransfer,
  onTransferGear,
  onDrop,
  onDropGear,
  onUse,
  onEquip,
  onSell,
  icon,
}: InventoryMaterialsProps) {
  const { t, tWorld, tItem } = useLanguage();
  const { inspectMaterial } = useTracker();
  const [subTab, setSubTab] = useState<'materials' | 'gear'>('materials');
  const [selected, setSelected] = useState<
    | { type: 'stack'; itemId: ItemId }
    | { type: 'gear'; uid: string }
    | null
  >(null);
  const [qty, setQty] = useState<number>(1);
  const [editingQty, setEditingQty] = useState<boolean>(false);
  const [draftQty, setDraftQty] = useState<string>('1');

  const inBag = location === 'backpack';

  const selectedStack = selected?.type === 'stack' ? stacks.find(s => s.itemId === selected.itemId) : undefined;
  const selectedGear = selected?.type === 'gear' ? gear.find(g => g.uid === selected.uid) : undefined;

  const activeItemId: ItemId | undefined = selectedStack?.itemId ?? selectedGear?.itemId;
  const item: ItemDef | undefined = activeItemId ? ITEMS[activeItemId] : undefined;

  const equippedUids = useMemo(
    () =>
      new Set(
        Object.values(loadout ?? {})
          .filter((g): g is GearInstance => !!g)
          .map(g => g.uid)
      ),
    [loadout]
  );

  const isGearEquipped = selectedGear ? (inBag && equippedUids.has(selectedGear.uid)) : false;

  const equippedSlot = useMemo(() => {
    if (!selectedGear || !loadout || !inBag) return undefined;
    const entry = (Object.entries(loadout) as [GearSlot, GearInstance | null][]).find(
      ([_, g]) => g?.uid === selectedGear.uid
    );
    return entry?.[0];
  }, [selectedGear, loadout, inBag]);

  const getTargetSlot = (it: ItemDef): GearSlot => {
    if (it.weapon) return 'weapon';
    if (it.armor) return 'armor';
    if (it.trinket) return 'trinket';
    if (it.tool) {
      if (!loadout?.tool1) return 'tool1';
      if (!loadout?.tool2) return 'tool2';
      return 'tool1';
    }
    return 'extra';
  };

  const maxStackCount = selectedStack?.count ?? 1;
  const clampedQty = Math.max(1, Math.min(maxStackCount, qty));
  const isConsumable = Boolean(item && (item.food || item.heal || item.book));
  const price = activeItemId ? sellPrice(activeItemId) : 0;

  const commitDraftQty = () => {
    const parsed = Math.floor(Number(draftQty));
    if (Number.isFinite(parsed) && parsed >= 1) {
      setQty(Math.min(maxStackCount, parsed));
    } else {
      setQty(1);
    }
    setEditingQty(false);
  };

  return (
    <div className="space-y-2.5">
      {/* Top [재료 | 장비] Switcher */}
      <div className="grid grid-cols-2 gap-1.5 font-pixel">
        <button
          type="button"
          onClick={() => setSubTab('materials')}
          className={`pixelated flex min-h-10 items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1d14] px-2.5 py-1.5 text-xs font-extrabold transition-all whitespace-nowrap ${
            subTab === 'materials'
              ? 'bg-[#8b5a2b] text-amber-50 shadow-[2px_2px_0_0_#2b1d14]'
              : 'bg-card text-muted-foreground hover:text-foreground'
          }`}
        >
          <Boxes className="h-3.5 w-3.5 shrink-0" />
          <span>{t('bag.tabMaterials')} ({stacks.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('gear')}
          className={`pixelated flex min-h-10 items-center justify-center gap-1.5 rounded-lg border-2 border-[#2b1d14] px-2.5 py-1.5 text-xs font-extrabold transition-all whitespace-nowrap ${
            subTab === 'gear'
              ? 'bg-[#8b5a2b] text-amber-50 shadow-[2px_2px_0_0_#2b1d14]'
              : 'bg-card text-muted-foreground hover:text-foreground'
          }`}
        >
          <Swords className="h-3.5 w-3.5 shrink-0" />
          <span>{t('bag.tabGear')} ({gear.length})</span>
        </button>
      </div>

      {/* Tab 1: Materials & Consumables */}
      {subTab === 'materials' ? (
        stacks.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {stacks.map(s => {
              const it = ITEMS[s.itemId];
              if (!it) return null;
              return (
                <Button
                  key={`stack-${s.itemId}`}
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelected({ type: 'stack', itemId: s.itemId });
                    setQty(1);
                    setDraftQty('1');
                    setEditingQty(false);
                  }}
                  className="pixel-frame h-auto min-h-11 max-w-full gap-1.5 bg-card px-2 py-1 text-xs"
                >
                  {icon(s.itemId)}
                  <span className="whitespace-normal text-left">{tItem(s.itemId, it.name)}</span>
                  <b className="shrink-0 text-muted-foreground">×{s.count}</b>
                </Button>
              );
            })}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {inBag ? tWorld('inv.emptyBag') : tWorld('inv.emptyStorage')}
          </p>
        )
      ) : (
        /* Tab 2: Equipment & Tools */
        gear.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {gear.map(g => {
              const it = ITEMS[g.itemId];
              if (!it) return null;
              const isEquipped = inBag && equippedUids.has(g.uid);
              return (
                <Button
                  key={`gear-${g.uid}`}
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelected({ type: 'gear', uid: g.uid });
                    setEditingQty(false);
                  }}
                  className={`pixel-frame h-auto min-h-11 max-w-full gap-1.5 bg-card px-2 py-1 text-xs relative ${
                    isEquipped ? 'border-primary/80 ring-1 ring-primary/40' : ''
                  }`}
                >
                  {icon(g.itemId)}
                  <span className="whitespace-normal text-left">
                    {tItem(g.itemId, it.name)}
                    {g.plus ? <span className="text-amber-500 font-mono font-bold"> +{g.plus}</span> : null}
                  </span>
                  {isEquipped ? (
                    <span className="shrink-0 text-[10px] font-bold text-primary bg-primary/10 px-1 py-0.5 rounded border border-primary/30 whitespace-nowrap">
                      {tWorld('inv.equipped')}
                    </span>
                  ) : (
                    <span className="shrink-0 text-[10px] text-muted-foreground font-mono whitespace-nowrap">
                      {tWorld('inv.durability', { cur: g.durability, max: g.maxDurability })}
                    </span>
                  )}
                </Button>
              );
            })}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {inBag ? tWorld('inv.emptyBag') : tWorld('inv.emptyStorage')}
          </p>
        )
      )}

      {/* Action Dialog for Selected Item (suppresses auto-focus so mobile numeric keyboard NEVER pops up automatically) */}
      <Dialog
        open={!!selected && !!item}
        onOpenChange={open => {
          if (!open) {
            setSelected(null);
            setEditingQty(false);
          }
        }}
      >
        <DialogContent
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="pixel-panel max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto bg-background"
        >
          {item && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between gap-2 pr-6">
                  <span className="flex items-center gap-2 min-w-0">
                    {activeItemId && icon(activeItemId)}
                    <span className="truncate">
                      {activeItemId ? tItem(activeItemId, item.name) : item.name}
                      {selectedGear?.plus ? ` +${selectedGear.plus}` : ''}
                    </span>
                  </span>
                  {activeItemId && activeItemId in ITEMS && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = activeItemId;
                        setSelected(null);
                        inspectMaterial(targetId);
                      }}
                      title={t('guide.title')}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-card text-muted-foreground hover:text-primary"
                    >
                      <HelpCircle className="h-4 w-4" />
                    </button>
                  )}
                </DialogTitle>
                <DialogDescription>
                  {inBag ? t('dock.bag') : t('sheet.tabStorage')} ·{' '}
                  {selectedGear ? (
                    <span>
                      {tWorld('inv.durability', { cur: selectedGear.durability, max: selectedGear.maxDurability })}
                      {isGearEquipped ? ` (${tWorld('inv.equipped')})` : ''}
                    </span>
                  ) : (
                    <span>×{selectedStack?.count ?? 0}</span>
                  )}
                </DialogDescription>
              </DialogHeader>

              {/* Item Details / Stats */}
              <div className="rounded border border-border/60 bg-muted/30 p-2 space-y-1 text-xs">
                <p className="text-muted-foreground">{item.desc}</p>
                {item.weapon && (
                  <p className="font-mono text-amber-500 font-bold">
                    ⚔️ 공격력 +{item.weapon.atk}{item.weapon.ranged ? ' (원거리 사격 가능)' : ' (근접 무기)'}
                  </p>
                )}
                {item.armor && (
                  <p className="font-mono text-sky-400 font-bold">
                    🛡️ 방어력 +{item.armor.def} (피해 감소)
                  </p>
                )}
                {item.tool && (
                  <p className="font-mono text-emerald-400 font-bold">
                    ⛏️ 도구 위력 +{item.tool.power} (벌목 +{item.tool.chop}, 채광 +{item.tool.mine})
                  </p>
                )}
                {item.trinket && (
                  <p className="font-mono text-purple-400 font-bold">
                    ✨ 전리품 보너스 +{item.trinket.lootBonus} · 경험치 +{item.trinket.xpBonus}
                  </p>
                )}
              </div>

              {/* ── STACK ITEMS: Unified `[ n ] + -` + `옮기기 | 먹기(식용만) | 버리기` ── */}
              {selectedStack && (
                <div className="space-y-2.5 pt-1 font-pixel">
                  {/* Row 1: `[ n ]` (tap to edit) + `+` + `-` + `MAX` */}
                  <div className="flex items-center justify-center gap-1.5">
                    {editingQty ? (
                      <input
                        type="number"
                        inputMode="numeric"
                        autoFocus
                        min={1}
                        max={maxStackCount}
                        value={draftQty}
                        onChange={(e) => setDraftQty(e.target.value)}
                        onBlur={commitDraftQty}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitDraftQty();
                        }}
                        className="h-11 w-24 rounded-lg border-2 border-primary bg-card px-2 text-center text-base font-extrabold tabular-nums text-foreground focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setDraftQty(String(clampedQty));
                          setEditingQty(true);
                        }}
                        title={t('bag.tapToEditQty')}
                        className="pixelated flex h-11 min-w-[76px] items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-card px-3 text-base font-extrabold tabular-nums text-foreground shadow-[2px_2px_0_0_#2b1d14] hover:border-primary"
                      >
                        [ {clampedQty} ]
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label="수량 증가"
                      disabled={clampedQty >= maxStackCount}
                      onClick={() => {
                        const next = Math.min(maxStackCount, clampedQty + 1);
                        setQty(next);
                        setDraftQty(String(next));
                      }}
                      className="pixelated flex h-11 w-11 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#8b5a2b] text-amber-50 shadow-[2px_2px_0_0_#2b1d14] active:translate-y-[1px] disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      aria-label="수량 감소"
                      disabled={clampedQty <= 1}
                      onClick={() => {
                        const next = Math.max(1, clampedQty - 1);
                        setQty(next);
                        setDraftQty(String(next));
                      }}
                      className="pixelated flex h-11 w-11 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#5c4432] text-amber-100 shadow-[2px_2px_0_0_#2b1d14] active:translate-y-[1px] disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    {maxStackCount > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setQty(maxStackCount);
                          setDraftQty(String(maxStackCount));
                          setEditingQty(false);
                        }}
                        className="pixelated h-11 rounded-lg border-2 border-[#2b1d14] bg-muted px-2.5 text-[11px] font-bold text-foreground hover:bg-accent"
                      >
                        MAX
                      </button>
                    )}
                  </div>

                  {/* Row 2: Unified Horizontal Action Bar: `옮기기 | 먹기 (식용만) | 버리기` */}
                  <div className="flex items-stretch gap-1.5">
                    {selectedStack.itemId !== 'shell' && (
                      <Button
                        type="button"
                        variant="outline"
                        className="pixel-btn min-h-11 flex-1 gap-1 px-2 text-xs font-bold whitespace-nowrap"
                        disabled={!canTransfer || !ready}
                        onClick={() => {
                          onTransfer(selectedStack.itemId, clampedQty);
                          setSelected(null);
                        }}
                      >
                        {inBag ? <ArrowDownToLine className="h-3.5 w-3.5 shrink-0" /> : <ArrowUpFromLine className="h-3.5 w-3.5 shrink-0" />}
                        <span>{t('bag.moveBtn')}</span>
                      </Button>
                    )}

                    {isConsumable && (
                      <Button
                        type="button"
                        className="pixel-btn min-h-11 flex-1 gap-1 px-2 text-xs font-bold whitespace-nowrap"
                        disabled={!ready || (!inBag && !canTransfer)}
                        onClick={() => {
                          onUse(selectedStack.itemId, item.book ? 1 : clampedQty);
                          setSelected(null);
                        }}
                      >
                        {item.book ? <BookOpen className="h-3.5 w-3.5 shrink-0" /> : <Utensils className="h-3.5 w-3.5 shrink-0" />}
                        <span>{item.book ? tWorld('inv.useBtn') : t('bag.eatBtn')}</span>
                      </Button>
                    )}

                    {inBag && onDrop && (
                      <Button
                        type="button"
                        variant="destructive"
                        className="pixel-btn min-h-11 flex-1 gap-1 px-2 text-xs font-bold whitespace-nowrap"
                        onClick={() => {
                          onDrop([{ itemId: selectedStack.itemId, count: clampedQty }]);
                          setSelected(null);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{t('bag.discardBtn')}</span>
                      </Button>
                    )}
                  </div>

                  {/* Optional Quick Sell to Peddler */}
                  {inBag && onSell && price > 0 && selectedStack.itemId !== 'shell' && (
                    <Button
                      type="button"
                      variant="outline"
                      className="pixel-btn min-h-10 w-full border-amber-500/40 text-xs text-amber-400 hover:bg-amber-500/10"
                      disabled={!ready}
                      onClick={() => {
                        onSell(selectedStack.itemId);
                        setSelected(null);
                      }}
                    >
                      <Coins className="mr-1.5 h-3.5 w-3.5 text-amber-400" />
                      {tWorld('inv.sellBtn')} (+{price} 🐚)
                    </Button>
                  )}
                </div>
              )}

              {/* ── GEAR ITEMS: Equip / Move / Sell / Discard ── */}
              {selectedGear && (
                <div className="flex flex-col gap-2 pt-1">
                  {inBag && onEquip && (
                    isGearEquipped ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="pixel-btn min-h-11 w-full border-amber-500/50 text-amber-400 hover:bg-amber-500/10"
                        onClick={() => {
                          if (equippedSlot) onEquip(equippedSlot, null);
                          setSelected(null);
                        }}
                      >
                        <Shield className="mr-1.5 h-4 w-4" />
                        {tWorld('inv.unequipBtn')}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        className="pixel-btn min-h-11 w-full"
                        onClick={() => {
                          const slot = getTargetSlot(item);
                          onEquip(slot, selectedGear.uid);
                          setSelected(null);
                        }}
                      >
                        <Shield className="mr-1.5 h-4 w-4 text-primary" />
                        {tWorld('inv.equipBtn')}
                      </Button>
                    )
                  )}

                  <div className="flex items-stretch gap-1.5">
                    {onTransferGear && (
                      <Button
                        type="button"
                        variant="outline"
                        className="pixel-btn min-h-11 flex-1 gap-1 text-xs"
                        disabled={!ready || (inBag && !canTransfer)}
                        onClick={() => {
                          onTransferGear(selectedGear.uid);
                          setSelected(null);
                        }}
                      >
                        {inBag ? <ArrowDownToLine className="h-3.5 w-3.5" /> : <ArrowUpFromLine className="h-3.5 w-3.5" />}
                        <span>{t('bag.moveBtn')}</span>
                      </Button>
                    )}

                    {inBag && onDropGear && (
                      <Button
                        type="button"
                        variant="destructive"
                        className="pixel-btn min-h-11 flex-1 gap-1 text-xs"
                        disabled={isGearEquipped}
                        onClick={() => {
                          onDropGear(selectedGear.uid);
                          setSelected(null);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isGearEquipped ? tWorld('inv.equipped') : t('bag.discardBtn')}</span>
                      </Button>
                    )}
                  </div>

                  {inBag && onSell && price > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      className="pixel-btn min-h-10 w-full border-amber-500/40 text-xs text-amber-400 hover:bg-amber-500/10"
                      disabled={!ready || isGearEquipped}
                      onClick={() => {
                        onSell(selectedGear.itemId, selectedGear.uid);
                        setSelected(null);
                      }}
                    >
                      <Coins className="mr-1.5 h-3.5 w-3.5 text-amber-400" />
                      {isGearEquipped ? tWorld('inv.equipped') : `${tWorld('inv.sellBtn')} (+${price} 🐚)`}
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
