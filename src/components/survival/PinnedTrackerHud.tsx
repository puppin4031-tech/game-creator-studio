import React from 'react';
import { ChevronDown, ChevronUp, Pin, X } from 'lucide-react';
import { ITEMS } from '@/lib/survival/items';
import { useTracker } from '@/contexts/TrackerContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { ItemIcon } from '@/components/survival/ItemIcon';

/**
 * Collapsible Pinned Goal & Material Tracker HUD (`📌 목표 추적`).
 * Anchored upper-right directly beneath the collapsible `v` menu (`top-[64px] right-3 max-w-[185px] z-[1020]`),
 * strictly avoiding Top-Left HP Card, Right-Lower Wooden Skill Drawer, and Bottom Stone Dock on 360px screens.
 */
export const PinnedTrackerHud: React.FC = () => {
  const {
    pinnedGoal,
    collapsed,
    setCollapsed,
    unpinGoal,
    getOwnedCount,
    inspectMaterial,
    navigateToGoal,
  } = useTracker();
  const { t, tItem } = useLanguage();

  if (!pinnedGoal || pinnedGoal.ingredients.length === 0) return null;

  const rows = pinnedGoal.ingredients.map((ing) => {
    const owned = getOwnedCount(ing.itemId);
    const remaining = Math.max(0, ing.count - owned);
    return {
      ...ing,
      owned,
      remaining,
      done: remaining === 0,
    };
  });

  const satisfiedCount = rows.filter((r) => r.done).length;
  const allReady = satisfiedCount === rows.length;

  // Collapsed slim pill
  if (collapsed) {
    return (
      <div className="pointer-events-auto fixed top-[calc(max(0.6rem,env(safe-area-inset-top))+52px)] right-3 z-[1020] max-w-[185px] select-none font-pixel">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label={t('tracker.expand')}
          className={`pixelated flex items-center gap-1.5 rounded-xl border-2 border-[#2b1d14] px-2.5 py-1 text-[10px] font-bold shadow-[2px_2px_0_0_#2b1d14] transition-all active:translate-y-[1px] ${
            allReady
              ? 'bg-emerald-700/95 text-amber-200 ring-1 ring-amber-300/70'
              : 'bg-[#5c3a1d]/95 text-amber-100 hover:bg-[#734824]'
          }`}
        >
          <Pin className="h-3 w-3 shrink-0 fill-current text-amber-300" />
          <span className="tabular-nums">
            {allReady ? t('tracker.ready') : `${satisfiedCount}/${rows.length}`}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-85" />
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto fixed top-[calc(max(0.6rem,env(safe-area-inset-top))+52px)] right-3 z-[1020] w-[182px] max-w-[185px] select-none font-pixel">
      <div
        className={`pixelated overflow-hidden rounded-xl border-3 border-[#2b1d14] shadow-[3px_3px_0_0_#1a110b] transition-colors ${
          allReady
            ? 'bg-[#1c3b2c]/95 ring-1 ring-amber-300/80'
            : 'bg-[#3a2518]/95'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex items-center justify-between gap-1 border-b-2 border-[#2b1d14] px-2 py-1 ${
            allReady ? 'bg-emerald-700/90 text-amber-100' : 'bg-[#8b5a2b] text-amber-50'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1">
            <Pin className="h-3 w-3 shrink-0 fill-current text-amber-300" />
            <span className="truncate text-[10px] font-extrabold leading-tight">
              {pinnedGoal.title}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label={t('tracker.collapse')}
              className="flex h-5 w-5 items-center justify-center rounded bg-[#2b1d14]/45 hover:bg-[#2b1d14]/75"
            >
              <ChevronUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={unpinGoal}
              aria-label={t('tracker.unpin')}
              className="flex h-5 w-5 items-center justify-center rounded bg-[#2b1d14]/45 hover:bg-rose-800/80"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Live Ingredient Rows (each tappable for Material Source Guide) */}
        <div className="space-y-1 p-1.5">
          {rows.map((r) => {
            const def = ITEMS[r.itemId];
            return (
              <button
                key={r.itemId}
                type="button"
                onClick={() => inspectMaterial(r.itemId)}
                className="flex w-full items-center justify-between gap-1 rounded-md border border-[#2b1d14]/70 bg-[#2b1d14]/60 px-1.5 py-0.5 text-left text-[10px] transition-colors hover:bg-[#4c301e]"
                title={t('guide.title')}
              >
                <span className="flex min-w-0 items-center gap-1">
                  {def && <ItemIcon k={def.sprite} size={14} />}
                  <span className="truncate text-amber-100">
                    {tItem(r.itemId, def?.name ?? r.itemId)}
                  </span>
                </span>
                <span
                  className={`shrink-0 tabular-nums font-bold ${
                    r.done ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {r.owned}/{r.count}{' '}
                  {r.done ? '✅' : `(${t('tracker.remaining', { n: r.remaining })})`}
                </span>
              </button>
            );
          })}

          {allReady && (
            <button
              type="button"
              onClick={() => navigateToGoal(pinnedGoal.target)}
              className="pixelated mt-1 flex w-full items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-gradient-to-r from-amber-400 to-emerald-400 py-1 text-[10px] font-extrabold text-[#1a110b] shadow-[1px_1px_0_0_#1a110b] hover:brightness-110 active:translate-y-[1px]"
            >
              {t('tracker.ready')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
