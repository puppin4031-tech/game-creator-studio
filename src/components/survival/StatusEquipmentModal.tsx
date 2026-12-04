import { useState } from 'react';
import {
  X,
  Shield,
  Swords,
  Pickaxe,
  Sparkles,
  Backpack,
  Heart,
  Zap,
  Trash2,
  Archive,
  Check,
  ChevronRight,
  LogOut,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ITEMS, type ItemId } from '@/lib/survival/items';
import { bundledSpriteUrl } from '@/hooks/useItemCatalog';
import {
  GEAR_SLOTS,
  slotUnlocked,
  type GearSlot,
  type Loadout,
} from '@/lib/survival/equipment';
import { gearMult } from '@/lib/survival/upgrade';
import type { GearInstance, Stack } from '@/lib/survival/types';
import type { ActiveFoodBuff } from '@/lib/survival/culinary';
import type { OwnedPet } from '@/lib/survival/pets';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';

interface Props {
  open: boolean;
  onClose: () => void;
  level: number;
  nickname?: string;
  email?: string | null;
  onLogout?: () => Promise<void> | void;
  gear: GearInstance[];
  storedGear?: GearInstance[];
  loadout: Loadout;
  activeBuffs?: ActiveFoodBuff[];
  pets?: OwnedPet[];
  permanentStats?: {
    maxHpBonus?: number;
    atkBonus?: number;
    defBonus?: number;
    carryBonus?: number;
  };
  onEquip: (slot: GearSlot, uid: string | null) => void;
  onDropGear?: (uid: string) => void;
  onStoreGear?: (uid: string) => void;
  onRetrieveGear?: (uid: string) => void;
  canStoreInBase?: boolean;
  onOpenSaveEditor?: () => void;
}

export default function StatusEquipmentModal({
  open,
  onClose,
  level,
  nickname,
  email,
  onLogout,
  gear = [],
  storedGear = [],
  loadout,
  activeBuffs = [],
  pets = [],
  permanentStats = {},
  onEquip,
  onDropGear,
  onStoreGear,
  onRetrieveGear,
  canStoreInBase = true,
  onOpenSaveEditor,
}: Props) {
  const { t, tFac, tItem } = useLanguage();
  const [selectedGear, setSelectedGear] = useState<GearInstance | null>(null);
  const [targetSlot, setTargetSlot] = useState<GearSlot | null>(null);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!open) return null;

  // 1. Calculate Base Gear Stats
  let gearAtk = 0;
  let gearDef = 0;
  let gearGather = 0;
  let gearLootBonus = 0;
  let gearXpBonus = 0;
  const specialEffects: string[] = [];

  for (const [slotKey, g] of Object.entries(loadout) as [GearSlot, GearInstance | null][]) {
    if (!g) continue;
    const it = ITEMS[g.itemId];
    if (!it) continue;
    const m = gearMult(g);

    if (it.weapon) {
      const atk = Math.round(it.weapon.atk * m);
      gearAtk += atk;
      if (it.weapon.ranged) specialEffects.push(tFac('status.rangedSnipe'));
    }
    if (it.armor) {
      const def = Math.round(it.armor.def * m);
      gearDef += def;
    }
    if (it.tool) {
      const pow = Math.round(it.tool.power * m * 10) / 10;
      gearGather = Math.max(gearGather, pow);
      if (it.tool.chop) specialEffects.push(tFac('status.chopTier', { tier: it.tool.chop }));
      if (it.tool.mine) specialEffects.push(tFac('status.mineTier', { tier: it.tool.mine }));
    }
    if (it.trinket) {
      gearLootBonus += it.trinket.lootBonus;
      gearXpBonus += it.trinket.xpBonus;
      if (it.trinket.lootBonus > 0) specialEffects.push(tFac('status.lootPct', { pct: Math.round(it.trinket.lootBonus * 100) }));
      if (it.trinket.xpBonus > 0) specialEffects.push(tFac('status.xpPct', { pct: Math.round(it.trinket.xpBonus * 100) }));
    }
    if (g.quality === 'MASTERWORK') specialEffects.push(tFac('status.masterworkEff'));
  }

  // 2. Extra bonus stats from buffs, pets, permanent stats
  let buffAtk = permanentStats.atkBonus ?? 0;
  let buffDef = permanentStats.defBonus ?? 0;
  let buffHp = permanentStats.maxHpBonus ?? 0;

  // Buffs
  for (const b of activeBuffs) {
    if (b.effects.atkBonusPct) {
      buffAtk += Math.round(gearAtk * b.effects.atkBonusPct / 100);
      specialEffects.push(`식사 버프: ${b.name}`);
    }
    if (b.effects.defBonusPct) {
      buffDef += Math.round(gearDef * b.effects.defBonusPct / 100);
      specialEffects.push(`식사 버프: ${b.name}`);
    }
  }

  // Pets
  for (const p of pets) {
    if (p.level >= 2) {
      buffAtk += Math.floor(p.level * 0.5);
      buffDef += Math.floor(p.level * 0.3);
    }
  }

  const wornUids = new Set(
    Object.values(loadout)
      .filter((g): g is GearInstance => !!g)
      .map(g => g.uid)
  );

  // Carried spare gear in backpack
  const carriedGear = gear.filter(g => !wornUids.has(g.uid));

  const handleOpenActionPopup = (g: GearInstance, slot?: GearSlot) => {
    setSelectedGear(g);
    setTargetSlot(slot ?? null);
  };

  const handleEquipItem = (g: GearInstance) => {
    const it = ITEMS[g.itemId];
    if (!it) return;

    // Find suitable slot
    let slot: GearSlot = 'weapon';
    if (it.category === 'weapon') slot = 'weapon';
    else if (it.category === 'armor') slot = 'armor';
    else if (it.category === 'trinket') slot = 'trinket';
    else if (it.category === 'tool') {
      slot = !loadout.tool1 ? 'tool1' : 'tool2';
    } else {
      slot = 'extra';
    }

    onEquip(slot, g.uid);
    toast.success(`${it.name}을(를) 착용했습니다.`);
    setSelectedGear(null);
  };

  const handleUnequipItem = (slot: GearSlot) => {
    onEquip(slot, null);
    toast.info('장비를 해제했습니다.');
    setSelectedGear(null);
  };

  const handleDropItem = (uid: string) => {
    if (onDropGear) {
      onDropGear(uid);
      toast.warning('장비를 바닥에 버렸습니다.');
    }
    setSelectedGear(null);
  };

  const handleStoreItem = (uid: string) => {
    if (!canStoreInBase) {
      toast.warning('거점 안에서만 창고에 보관할 수 있습니다.');
      return;
    }
    if (targetSlot) {
      onEquip(targetSlot, null);
    }
    if (onStoreGear) {
      onStoreGear(uid);
      toast.success('거점 창고에 장비를 보관했습니다.');
    }
    setSelectedGear(null);
  };

  return (
    <div
      role="dialog"
      aria-label="유저 캐릭터 상태창"
      className="fixed inset-0 z-[1100] flex flex-col bg-stone-950/98 text-stone-100 font-pixel text-xs"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between border-b-4 border-stone-800 bg-stone-900 px-3.5 py-2.5 gap-2">
        {/* Left: User Info (Nickname | Email) + Lv */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-400">
            <Shield className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-sm text-amber-300 truncate max-w-[120px] sm:max-w-[180px]">
                {nickname || tFac('status.member')}
              </span>
              <span className="text-stone-500 text-xs">|</span>
              <span className="text-[11px] text-stone-300 truncate max-w-[140px] sm:max-w-[220px]">
                {email || tFac('status.guest')}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold border border-amber-500/40 shrink-0">
                Lv.{level}
              </span>
            </div>
            <p className="text-[10px] text-stone-400 truncate">
              {tFac('status.subtitle')}
            </p>
          </div>
        </div>

        {/* Right: Save Editor, Logout & Close Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenSaveEditor && (
            <button
              type="button"
              onClick={onOpenSaveEditor}
              className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded border border-amber-600/80 bg-amber-950/80 text-amber-200 hover:bg-amber-900 hover:text-white transition-colors shadow-sm"
            >
              <Wrench className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-[10px] font-bold">{tFac('status.saveEditor')}</span>
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={() => setConfirmLogoutOpen(true)}
              className="pixel-btn flex items-center gap-1 px-2 py-1.5 rounded border border-rose-800/80 bg-rose-950/70 text-rose-300 hover:bg-rose-900 hover:text-white transition-colors"
              aria-label={tFac('status.logout')}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="text-[10px] font-bold hidden sm:inline">{tFac('status.logout')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn flex h-8 w-8 items-center justify-center rounded border border-stone-700 bg-stone-800 p-1 text-stone-200 hover:text-white"
            aria-label={t('dock.close')}
          >
            <X className="!h-4 !w-4" />
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {/* 1. 장비 능력치 (종합 스탯 + 초록색 추가치 + 특수효과) */}
        <div className="rounded-lg border-2 border-stone-700 bg-stone-900/90 p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
            <span className="font-bold text-xs flex items-center gap-1 text-amber-400">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>{tFac('status.statsTitle')}</span>
            </span>
            <span className="text-[10px] text-stone-400 font-mono">
              {tFac('status.greenHint')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {/* 공격력 */}
            <div className="rounded border border-stone-800 bg-stone-950/80 p-2 space-y-0.5">
              <span className="text-[10px] text-stone-400 flex items-center gap-1">
                <Swords className="h-3 w-3 text-amber-500" />
                <span>{tFac('status.atk')}</span>
              </span>
              <div className="flex items-baseline gap-1 font-bold">
                <span className="text-sm text-stone-100">{gearAtk}</span>
                {buffAtk > 0 && (
                  <span className="text-xs text-emerald-400 font-mono font-bold">
                    (+{buffAtk})
                  </span>
                )}
              </div>
            </div>

            {/* 방어력 */}
            <div className="rounded border border-stone-800 bg-stone-950/80 p-2 space-y-0.5">
              <span className="text-[10px] text-stone-400 flex items-center gap-1">
                <Shield className="h-3 w-3 text-sky-400" />
                <span>{tFac('status.def')}</span>
              </span>
              <div className="flex items-baseline gap-1 font-bold">
                <span className="text-sm text-stone-100">{gearDef}</span>
                {buffDef > 0 && (
                  <span className="text-xs text-emerald-400 font-mono font-bold">
                    (+{buffDef})
                  </span>
                )}
              </div>
            </div>

            {/* 채집 속도 */}
            <div className="rounded border border-stone-800 bg-stone-950/80 p-2 space-y-0.5">
              <span className="text-[10px] text-stone-400 flex items-center gap-1">
                <Pickaxe className="h-3 w-3 text-emerald-400" />
                <span>{tFac('status.gatherSpeed')}</span>
              </span>
              <div className="flex items-baseline gap-1 font-bold">
                <span className="text-sm text-stone-100">+{gearGather.toFixed(1)}</span>
              </div>
            </div>

            {/* 체력 보너스 */}
            <div className="rounded border border-stone-800 bg-stone-950/80 p-2 space-y-0.5">
              <span className="text-[10px] text-stone-400 flex items-center gap-1">
                <Heart className="h-3 w-3 text-red-500" />
                <span>{tFac('status.bonusHp')}</span>
              </span>
              <div className="flex items-baseline gap-1 font-bold">
                <span className="text-sm text-emerald-400 font-mono">
                  {buffHp > 0 ? `+${buffHp}` : tFac('status.baseVal')}
                </span>
              </div>
            </div>
          </div>

          {/* 특수 효과 표기 */}
          <div className="rounded bg-stone-950/60 p-2 text-[11px] space-y-1 border border-stone-800">
            <span className="font-bold text-stone-400 block text-[10px]">
              {tFac('status.effectsTitle')}
            </span>
            {specialEffects.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {specialEffects.map((eff, i) => (
                  <span
                    key={i}
                    className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-amber-300 font-medium"
                  >
                    {eff}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-stone-500">{tFac('status.noEffects')}</span>
            )}
          </div>
        </div>

        {/* 2. 장비 목록 6슬롯 */}
        <div className="rounded-lg border-2 border-stone-700 bg-stone-900/90 p-3 space-y-2">
          <span className="font-bold text-xs flex items-center gap-1.5 text-amber-400">
            <span>🛡️</span>
            <span>{tFac('status.equippedList')}</span>
          </span>

          <div className="grid grid-cols-2 gap-2">
            {GEAR_SLOTS.map(slot => {
              const g = loadout[slot.id];
              const it = g ? ITEMS[g.itemId] : null;

              return (
                <div
                  key={slot.id}
                  onClick={() => {
                    if (g) handleOpenActionPopup(g, slot.id);
                  }}
                  className={`flex items-center gap-2 p-2 rounded-lg border-2 transition-all cursor-pointer ${
                    g
                      ? 'border-amber-500/60 bg-stone-950/80 hover:bg-stone-850 hover:border-amber-400 active:scale-[0.98]'
                      : 'border-dashed border-stone-700 bg-stone-950/30 text-stone-500'
                  }`}
                >
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-stone-900 border-2 border-stone-700 shadow-inner">
                    {it && g ? (
                      <>
                        <img
                          src={bundledSpriteUrl(it.sprite) ?? it.sprite}
                          alt={tItem(g.itemId, it.name)}
                          className="pixelated h-8 w-8 object-contain drop-shadow"
                        />
                        {g?.plus ? (
                          <span className="absolute -bottom-1 -right-1 rounded bg-black/90 px-1 text-[9px] font-bold text-amber-400 border border-amber-500/40 font-mono">
                            +{g.plus}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-base opacity-35 select-none">
                        {slot.id === 'weapon'
                          ? '⚔️'
                          : slot.id === 'armor'
                          ? '🛡️'
                          : slot.id === 'trinket'
                          ? '🧿'
                          : slot.id === 'extra'
                          ? '💍'
                          : '⛏️'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-stone-400 block">
                      {tFac(`status.slot.${slot.id}`)}
                    </span>
                    {it && g ? (
                      <div>
                        <b className="text-xs text-stone-100 truncate block">
                          {tItem(g.itemId, it.name)}{g?.plus ? ` +${g.plus}` : ''}
                        </b>
                        <span className="text-[10px] text-amber-400 block truncate font-mono">
                          {it.weapon ? tFac('status.statAtk', { val: it.weapon.atk }) : it.armor ? tFac('status.statDef', { val: it.armor.def }) : it.tool ? tFac('status.statGather', { val: it.tool.power }) : tFac('status.statSpecial')}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-stone-500 italic">{tFac('status.emptySlot')}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. 장비가능한 품목 */}
        <div className="rounded-lg border-2 border-stone-700 bg-stone-900/90 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs flex items-center gap-1.5 text-stone-200">
              <Backpack className="h-4 w-4 text-emerald-400" />
              <span>{tFac('status.spareGear')}</span>
            </span>
            <span className="text-[10px] text-stone-400 font-mono">
              {tFac('status.ownedCount', { count: carriedGear.length })}
            </span>
          </div>

          {carriedGear.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {carriedGear.map(g => {
                const it = ITEMS[g.itemId];
                if (!it) return null;

                return (
                  <button
                    key={g.uid}
                    type="button"
                    onClick={() => handleOpenActionPopup(g)}
                    className="flex items-center gap-2 rounded-md border border-stone-700 bg-stone-950/80 p-2 text-left hover:border-amber-500 hover:bg-stone-900 transition-all active:scale-95 shadow-sm"
                  >
                    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded bg-stone-900 border border-stone-700">
                      <img
                        src={bundledSpriteUrl(it.sprite) ?? it.sprite}
                        alt={tItem(g.itemId, it.name)}
                        className="pixelated h-6 w-6 object-contain drop-shadow"
                      />
                      {g.plus ? (
                        <span className="absolute -bottom-1 -right-1 rounded bg-black/90 px-0.5 text-[8px] font-bold text-amber-400 font-mono">
                          +{g.plus}
                        </span>
                      ) : null}
                    </div>
                    <span className="font-bold text-xs text-stone-200 truncate flex-1">
                      {tItem(g.itemId, it.name)}{g.plus ? ` +${g.plus}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-stone-500 italic py-2 text-center">
              {tFac('status.noSpare')}
            </p>
          )}
        </div>

        {/* 4. 거점 창고 보관 장비 */}
        {storedGear && storedGear.length > 0 && (
          <div className="rounded-lg border border-stone-700 bg-stone-900/60 p-3 space-y-2">
            <span className="font-bold text-xs flex items-center gap-1.5 text-stone-300">
              <Archive className="h-4 w-4 text-amber-500" />
              <span>{tFac('status.storedGear')}</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {storedGear.map(g => {
                const it = ITEMS[g.itemId];
                if (!it) return null;

                return (
                  <button
                    key={g.uid}
                    type="button"
                    onClick={() => {
                      if (onRetrieveGear) {
                        onRetrieveGear(g.uid);
                        toast.success(`${it.name}을(를) 배낭으로 꺼냈습니다.`);
                      }
                    }}
                    className="flex items-center gap-2 rounded border border-stone-700 bg-stone-950 p-1.5 text-left hover:border-amber-500 text-xs"
                  >
                    <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded bg-stone-900 border border-stone-800">
                      <img
                        src={bundledSpriteUrl(it.sprite) ?? it.sprite}
                        alt={it.name}
                        className="pixelated h-5 w-5 object-contain drop-shadow"
                      />
                    </div>
                    <span className="truncate text-stone-300">{it.name}{g.plus ? ` +${g.plus}` : ''}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 장비 클릭 시 액션 팝업: [장비 착용 / 해제] [버리기] [창고에 보관] */}
      {selectedGear && (() => {
        const it = ITEMS[selectedGear.itemId];
        const isWorn = wornUids.has(selectedGear.uid);

        return (
          <div className="fixed inset-0 z-[1150] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
            <div className="pixel-frame w-full max-w-xs bg-stone-900 p-4 space-y-3 border-2 border-amber-500 shadow-2xl">
              <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-stone-950 border-2 border-stone-700">
                    {it && (
                      <img
                        src={bundledSpriteUrl(it.sprite) ?? it.sprite}
                        alt={it.name}
                        className="pixelated h-9 w-9 object-contain drop-shadow"
                      />
                    )}
                    {selectedGear.plus ? (
                      <span className="absolute -bottom-1 -right-1 rounded bg-black/90 px-1 text-[9px] font-bold text-amber-400 border border-amber-500/40 font-mono">
                        +{selectedGear.plus}
                      </span>
                    ) : null}
                  </div>
                  <div>
                    <b className="text-sm text-stone-100">
                      {it?.name}{selectedGear.plus ? ` +${selectedGear.plus}` : ''}
                    </b>
                    <span className="text-[10px] text-stone-400 block font-mono">
                      내구도: {selectedGear.durability}/{selectedGear.maxDurability}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGear(null)}
                  className="pixel-btn p-1 text-stone-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-[11px] text-stone-300 leading-relaxed bg-stone-950/60 p-2 rounded border border-stone-800">
                {it?.desc}
              </p>

              <div className="space-y-1.5 pt-1">
                {isWorn ? (
                  <Button
                    type="button"
                    onClick={() => {
                      if (targetSlot) handleUnequipItem(targetSlot);
                    }}
                    className="pixel-btn w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-2"
                  >
                    장비 해제
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => handleEquipItem(selectedGear)}
                    className="pixel-btn w-full bg-primary text-primary-foreground font-bold text-xs py-2 shadow"
                  >
                    장비 착용
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleStoreItem(selectedGear.uid)}
                  className="pixel-btn w-full text-xs py-2 flex items-center justify-center gap-1.5 border-stone-700 text-stone-200"
                >
                  <Archive className="h-3.5 w-3.5 text-amber-500" />
                  <span>창고에 보관</span>
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => handleDropItem(selectedGear.uid)}
                  className="pixel-btn w-full text-xs py-2 flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>버리기</span>
                </Button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Logout Confirmation Dialog */}
      <Dialog open={confirmLogoutOpen} onOpenChange={setConfirmLogoutOpen}>
        <DialogContent className="max-w-xs border-2 border-[#5c3a1e] bg-[#2b1d14] text-stone-100 font-pixel p-4 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
              <LogOut className="h-4 w-4 text-rose-400" />
              로그아웃 확인
            </DialogTitle>
          </DialogHeader>
          <div className="py-2 text-xs text-stone-300 space-y-1">
            <p>로그아웃 하시겠습니까?</p>
            <p className="text-[10px] text-stone-400">
              진행 중인 데이터가 안전하게 저장된 후 메인 화면으로 이동합니다.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#5c3a1e]/60">
            <Button
              variant="outline"
              size="sm"
              disabled={isLoggingOut}
              onClick={() => setConfirmLogoutOpen(false)}
              className="border-stone-600 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs h-8"
            >
              아니오 (N)
            </Button>
            <Button
              size="sm"
              disabled={isLoggingOut}
              onClick={async () => {
                setIsLoggingOut(true);
                try {
                  await onLogout?.();
                } finally {
                  setIsLoggingOut(false);
                  setConfirmLogoutOpen(false);
                }
              }}
              className="bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs h-8 px-3"
            >
              {isLoggingOut ? '저장 및 로그아웃 중...' : '예 (Y)'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
