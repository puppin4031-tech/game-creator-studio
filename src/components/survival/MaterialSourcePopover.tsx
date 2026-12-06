import React from 'react';
import { Pin, X } from 'lucide-react';
import { ITEMS, type ItemId } from '@/lib/survival/items';
import { resolveMaterialSources, type CraftFacilityKind } from '@/data/materialSourceGuide';
import { useTracker } from '@/contexts/TrackerContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { ItemIcon } from '@/components/survival/ItemIcon';

const FACILITY_KEY: Record<CraftFacilityKind, 'guide.facility.campfire' | 'guide.facility.hut' | 'guide.facility.cave' | 'guide.facility.altar'> = {
  campfire: 'guide.facility.campfire',
  hut: 'guide.facility.hut',
  cave: 'guide.facility.cave',
  altar: 'guide.facility.altar',
};

/**
 * Interactive carved-wood Material Acquisition Guide Popover ("어디서 구하나요?").
 * Opens whenever the user taps any material icon/name in the HUD, Crafting, Mercenaries,
 * Era Tech, Quests, or Bag.
 */
export const MaterialSourcePopover: React.FC = () => {
  const { inspectedItemId, closeInspector, inspectMaterial, getOwnedCount, pinGoal } = useTracker();
  const { t, tItem, tMob, tWorld } = useLanguage();

  if (!inspectedItemId || !(inspectedItemId in ITEMS)) return null;

  const item = ITEMS[inspectedItemId];
  const owned = getOwnedCount(inspectedItemId);
  const sources = resolveMaterialSources(inspectedItemId);
  const localizedName = tItem(inspectedItemId, item.name);

  return (
    <div
      className="fixed inset-0 z-[2500] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
      onClick={closeInspector}
      role="dialog"
      aria-modal="true"
      aria-label={`${localizedName} ${t('guide.title')}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pixelated w-full max-w-[330px] rounded-2xl border-4 border-[#2b1d14] bg-[#3a2518] text-amber-100 shadow-[4px_4px_0_0_#1a110b] overflow-hidden font-pixel"
      >
        {/* Carved-wood header */}
        <div className="flex items-center justify-between gap-2 border-b-3 border-[#2b1d14] bg-[#8b5a2b] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#2b1d14]/70">
              <ItemIcon k={item.sprite} size={26} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-amber-50">{localizedName}</div>
              <div className="text-[10px] font-bold text-amber-200/90">
                {t('guide.title')} · {t('guide.owned', { count: owned })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeInspector}
            aria-label={t('guide.close')}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#5c3a1d] text-amber-100 hover:bg-[#734824]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Acquisition channels */}
        <div className="max-h-[60dvh] space-y-2.5 overflow-y-auto p-3 text-[11px]">
          {/* 1. Shaman Exclusive Hidden Quest */}
          {sources.shamanOnly && (
            <div className="rounded-xl border-2 border-purple-400/60 bg-purple-950/60 p-2.5 space-y-1">
              <div className="font-bold text-purple-200">{t('guide.shamanOnly')}</div>
              <p className="text-[10px] text-purple-100/90 leading-snug">{t('guide.shamanNoWild')}</p>
              <div className="text-[10px] font-bold text-amber-300">
                「{sources.shamanOnly.questTitle}」 ({sources.shamanOnly.energy} ≥ {sources.shamanOnly.threshold})
              </div>
            </div>
          )}

          {/* 2. World Gathering Nodes */}
          {sources.gather.length > 0 && (
            <div className="rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14]/70 p-2 space-y-1">
              <div className="font-bold text-emerald-300">{t('guide.gather')}</div>
              <div className="flex flex-wrap gap-1">
                {sources.gather.map((g) => (
                  <span
                    key={g.nodeId}
                    className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-950/60 px-1.5 py-0.5 text-[10px] text-emerald-100"
                  >
                    <span>{tWorld(`node.${g.nodeId}` as Parameters<typeof tWorld>[0]) || g.nodeName}</span>
                    {g.minPlayerLevel > 1 && (
                      <span className="text-[9px] text-amber-300">Lv.{g.minPlayerLevel}+</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 3. Mob Drops */}
          {sources.hunt.length > 0 && (
            <div className="rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14]/70 p-2 space-y-1">
              <div className="font-bold text-rose-300">{t('guide.hunt')}</div>
              <div className="flex flex-wrap gap-1">
                {sources.hunt.map((h) => (
                  <span
                    key={h.mobId}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] ${
                      h.boss
                        ? 'border-amber-400/60 bg-amber-950/60 text-amber-200 font-bold'
                        : 'border-rose-400/40 bg-rose-950/50 text-rose-100'
                    }`}
                  >
                    <span>{tMob(h.mobId, h.mobName)}</span>
                    <span className="text-[9px] opacity-80">T{h.tier}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 4. Crafting / Smelting / Altar Sub-Recipes */}
          {sources.craft.length > 0 && (
            <div className="rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14]/70 p-2 space-y-2">
              <div className="font-bold text-amber-300">{t('guide.craft')}</div>
              {sources.craft.map((c) => (
                <div key={c.recipeId} className="space-y-1.5 rounded-lg border border-[#5c3a1d] bg-[#3a2518]/80 p-2">
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className="font-bold text-amber-200">
                      {t(FACILITY_KEY[c.facility])}
                      {c.minLevel && c.minLevel > 1 ? ` · Lv.${c.minLevel}+` : ''}
                    </span>
                    <span className="text-emerald-300 font-bold">→ ×{c.outputCount}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {c.ingredients.map((ing) => {
                      const subDef = ITEMS[ing.itemId];
                      const subOwned = getOwnedCount(ing.itemId);
                      const ok = subOwned >= ing.count;
                      return (
                        <button
                          key={ing.itemId}
                          type="button"
                          onClick={() => inspectMaterial(ing.itemId)}
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] transition-colors hover:brightness-110 ${
                            ok
                              ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                              : 'border-amber-500/40 bg-[#2b1d14] text-amber-100'
                          }`}
                        >
                          {subDef && <ItemIcon k={subDef.sprite} size={14} />}
                          <span>{tItem(ing.itemId, subDef?.name ?? ing.itemId)}</span>
                          <b className="tabular-nums">
                            {subOwned}/{ing.count}
                          </b>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      pinGoal({
                        id: `sub:${c.recipeId}`,
                        title: localizedName,
                        target: c.facility === 'altar' ? 'altar' : 'craft',
                        ingredients: c.ingredients,
                      });
                      closeInspector();
                    }}
                    className="pixelated inline-flex w-full items-center justify-center gap-1 rounded-lg border-2 border-[#2b1d14] bg-[#8b5a2b] px-2 py-1 text-[10px] font-bold text-amber-50 shadow-[1px_1px_0_0_#1a110b] hover:bg-[#9e6738]"
                  >
                    <Pin className="h-3 w-3" />
                    <span>{t('tracker.pinSubRecipe')}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 5. Special Sources (Merchant Shop / Trade / Era Buildings) */}
          {(sources.merchantShopPrice != null || sources.special.length > 0) && (
            <div className="rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14]/70 p-2 space-y-1">
              {sources.merchantShopPrice != null && (
                <div className="text-[10px] font-bold text-amber-300">
                  {t('guide.merchantShop', { shells: sources.merchantShopPrice })}
                </div>
              )}
              {sources.special.includes('trade') && (
                <div className="text-[10px] font-bold text-sky-200">{t('guide.trade')}</div>
              )}
              {sources.special.includes('era_building') && (
                <div className="text-[10px] font-bold text-amber-200">{t('guide.eraBuilding')}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
