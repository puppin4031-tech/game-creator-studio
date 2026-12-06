import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ITEMS } from '@/lib/survival/items';
import type { Stack } from '@/lib/survival/types';
import { ELECTRIC_GADGETS, MYSTERIOUS_ALTAR_COST, MYSTERIOUS_RECIPES, type ElectricGadgetId, type MysteriousRelicId } from '@/data/mysteriousTechItems';
import { MAX_ELECTRIC_CHARGE } from '@/lib/survival/mysteriousAltar';
import SpriteAnimator from '@/components/survival/SpriteAnimator';
import altarArt from '@/assets/mysterious/mysterious-altar.webp.asset.json';
import { useSpriteAnimations } from '@/hooks/useSpriteAnimations';
import { useLanguage } from '@/i18n/LanguageContext';
import { useTracker } from '@/contexts/TrackerContext';
import { PinGoalButton } from '@/components/survival/PinGoalButton';

const RUST = { bg: '#2c1e1a', rust: '#5e3222', iron: '#3a3a3c', spark: '#38bdf8' };

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  built: boolean;
  engineering: number;
  engineeringRequired: number;
  owned: Stack[];
  relics: MysteriousRelicId[];
  activeGadgets: ElectricGadgetId[];
  charge: number;
  musketArmed: boolean;
  onBuild: () => boolean;
  onCraft: (id: string) => boolean;
  onCrank: () => boolean;
  onToggleGadget: (id: ElectricGadgetId) => void;
  onToggleMusket: () => void;
}

const have = (owned: Stack[], id: string) => owned.filter(s => s.itemId === id).reduce((n, s) => n + s.count, 0);

function Rivets() {
  return (
    <>
      {['left-1 top-1', 'right-1 top-1', 'left-1 bottom-1', 'right-1 bottom-1'].map(p => (
        <span key={p} className={`absolute ${p} h-1.5 w-1.5 rounded-full`} style={{ background: '#8a6a5a', boxShadow: 'inset -1px -1px 0 #1a1210' }} />
      ))}
    </>
  );
}

function CostLine({ cost, owned, tContent, tItem }: { cost: Stack[]; owned: Stack[]; tContent: (k: string) => string; tItem: (id: string, fallback?: string) => string }) {
  const { inspectMaterial } = useTracker();
  return (
    <div className="flex flex-wrap gap-1">
      {cost.map(c => {
        const n = have(owned, c.itemId);
        const itemLabel =
          c.itemId === 'unknown_artifact_fragment'
            ? tContent('mysterious.item.unknown_artifact_fragment')
            : c.itemId === 'mystic_stone'
              ? tContent('mysterious.recipe.mystic_stone.name')
              : tItem(c.itemId, ITEMS[c.itemId]?.name ?? c.itemId);
        return (
          <button
            key={c.itemId}
            type="button"
            onClick={() => inspectMaterial(c.itemId)}
            className={`rounded-sm px-1.5 py-0.5 text-[10px] underline-offset-2 hover:underline ${n >= c.count ? 'text-stone-200' : 'text-red-300'}`}
            style={{ background: RUST.iron }}
          >
            {itemLabel} {n}/{c.count}
          </button>
        );
      })}
    </div>
  );
}

/** Corroded structure art; admin upload (building_mysterious_altar) wins over the inline drawing. */
export function MysteriousAltarArt({ size = 96 }: { size?: number }) {
  const { data } = useSpriteAnimations('building_mysterious_altar');
  const idle = data?.idle;
  if (idle?.url && !idle.url.startsWith('local://')) {
    return <SpriteAnimator url={idle.url} frames={idle.frame_count} fps={idle.fps} height={size} />;
  }
  if (altarArt.url) return <img src={altarArt.url} alt="신비한 제단" height={size} style={{ height: size, width: 'auto', imageRendering: 'pixelated' }} />;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" shapeRendering="crispEdges" aria-label="신비한 제단">
      <rect x="5" y="26" width="22" height="4" fill="#3a3a3c" />
      <rect x="7" y="12" width="18" height="14" fill="#5e3222" />
      <rect x="7" y="12" width="18" height="2" fill="#7a4430" />
      <rect x="9" y="16" width="4" height="6" fill="#2c1e1a" />
      <rect x="19" y="15" width="4" height="3" fill="#3a3a3c" />
      <rect x="14" y="18" width="4" height="4" fill="#38bdf8" opacity="0.8" />
      <rect x="10" y="4" width="1" height="9" fill="#6b6b6e" />
      <rect x="11" y="4" width="3" height="1" fill="#6b6b6e" />
      <rect x="21" y="6" width="1" height="7" fill="#6b6b6e" />
      <rect x="22" y="6" width="2" height="1" fill="#6b6b6e" />
      <rect x="16" y="8" width="1" height="5" fill="#6b6b6e" />
      <rect x="12" y="24" width="3" height="2" fill="#8c4a2f" />
      <rect x="22" y="20" width="2" height="3" fill="#8c4a2f" />
      <motion.g animate={{ opacity: [0, 1, 0, 0, 1, 0] }} transition={{ duration: 2.4, repeat: Infinity }}>
        <rect x="13" y="3" width="1" height="1" fill="#38bdf8" />
        <rect x="14" y="2" width="1" height="1" fill="#e0f2fe" />
        <rect x="24" y="5" width="1" height="1" fill="#38bdf8" />
        <rect x="17" y="6" width="1" height="1" fill="#38bdf8" />
      </motion.g>
    </svg>
  );
}

export default function MysteriousAltarModal(p: Props) {
  const { t, tContent, tItem } = useLanguage();
  const [busy, setBusy] = useState(false);
  const hasDynamo = p.relics.includes('dynamo_cell');
  const pct = Math.round((p.charge / MAX_ELECTRIC_CHARGE) * 100);
  const run = (fn: () => unknown) => { if (busy) return; setBusy(true); try { fn(); } finally { setBusy(false); } };
  const btn = 'min-h-11 rounded-sm px-3 text-xs font-bold text-stone-100 disabled:opacity-40 border border-black/50 whitespace-nowrap';
  const btnStyle = { background: `linear-gradient(180deg, #6b4433, ${RUST.rust})`, boxShadow: 'inset 0 1px 0 #9a6a50, inset 0 -2px 0 #2c1e1a' };

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="max-h-[88dvh] w-[94vw] max-w-md overflow-y-auto border-0 p-0 [&>button]:hidden" style={{ background: RUST.bg }}>
        <div className="relative p-3 text-stone-200" style={{ borderTop: '6px solid', borderImage: 'repeating-linear-gradient(135deg,#d4a843 0 8px,#2c1e1a 8px 16px) 6' }}>
          <Rivets />
          <div className="mb-2 flex items-center justify-between">
            <DialogTitle className="font-pixel text-base truncate" style={{ color: '#e9b892' }}>{tContent('mysterious.altarTitle')}</DialogTitle>
            <button type="button" aria-label={t('dock.close')} onClick={() => p.onOpenChange(false)} className="flex h-11 w-11 items-center justify-center text-stone-300"><X className="!h-5 !w-5" /></button>
          </div>

          <div className="relative mb-3 flex items-center gap-3 rounded-sm p-2" style={{ background: RUST.iron }}>
            <Rivets />
            <MysteriousAltarArt size={72} />
            <div className="flex-1 min-w-0">
              <p className="i18n-card-text text-[11px] text-stone-300 leading-snug">{tContent('mysterious.altarLore')}</p>
              {hasDynamo && (
                <div className="mt-2">
                  <div className="flex justify-between text-[11px] font-bold" style={{ color: RUST.spark }}>
                    <span>{tContent('mysterious.electricEnergy')}</span>
                    <span>{p.charge} / {MAX_ELECTRIC_CHARGE}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-sm bg-black/60">
                    <motion.div className="h-full" style={{ background: RUST.spark, boxShadow: `0 0 8px ${RUST.spark}` }} animate={{ width: `${pct}%` }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {!p.built ? (
            <div className="space-y-2">
              <p className="text-xs font-bold" style={{ color: '#e9b892' }}>{tContent('mysterious.questTitle')}</p>
              <p className="i18n-card-text text-[11px] text-stone-300 leading-snug">{tContent('mysterious.questDesc', { cur: p.engineering, req: p.engineeringRequired })}</p>
              <CostLine cost={MYSTERIOUS_ALTAR_COST} owned={p.owned} tContent={tContent} tItem={tItem} />
              <button type="button" className={`${btn} w-full`} style={btnStyle} onClick={() => run(p.onBuild)}>{tContent('mysterious.buildBtn')}</button>
            </div>
          ) : (
            <div className="space-y-2">
              {hasDynamo && (
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={btn} style={{ ...btnStyle, color: RUST.spark }} onClick={() => run(p.onCrank)}>{tContent('mysterious.crankBtn')}</button>
                  {ELECTRIC_GADGETS.filter(g => p.relics.includes(g)).map(g => (
                    <button key={g} type="button" className={btn} style={p.activeGadgets.includes(g) ? { ...btnStyle, outline: `2px solid ${RUST.spark}`, color: RUST.spark } : btnStyle} onClick={() => p.onToggleGadget(g)}>
                      {tContent(`mysterious.recipe.${g}.name`)} {p.activeGadgets.includes(g) ? tContent('mysterious.on') : tContent('mysterious.off')}
                    </button>
                  ))}
                </div>
              )}
              {have(p.owned, 'mystic_musket') > 0 && (
                <button type="button" className={btn} style={p.musketArmed ? { ...btnStyle, outline: '2px solid #f97316' } : btnStyle} onClick={p.onToggleMusket}>
                  {tContent('mysterious.recipe.mystic_musket.name')} {p.musketArmed ? tContent('mysterious.armed') : tContent('mysterious.arm')} ({tContent('mysterious.shots', { count: have(p.owned, 'mystic_musket') })})
                </button>
              )}
              {MYSTERIOUS_RECIPES.map(r => {
                const done = 'relic' in r.output && p.relics.includes(r.output.relic);
                const locked = r.requiresDynamo && !hasDynamo;
                return (
                  <div key={r.id} className="relative rounded-sm p-2" style={{ background: RUST.iron, borderLeft: `3px solid ${RUST.rust}` }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="i18n-card-text text-sm font-bold text-stone-100 truncate">{tContent(`mysterious.recipe.${r.id}.name`)}</p>
                        <p className="i18n-card-text text-[11px] text-stone-400 leading-snug line-clamp-2">{tContent(`mysterious.recipe.${r.id}.desc`)}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!done && (
                          <PinGoalButton
                            compact
                            goal={{
                              id: `myst:${r.id}`,
                              title: tContent(`mysterious.recipe.${r.id}.name`),
                              target: 'altar',
                              ingredients: r.cost,
                            }}
                          />
                        )}
                        <button type="button" disabled={done || locked} className={`${btn} shrink-0`} style={btnStyle} onClick={() => run(() => p.onCraft(r.id))}>
                          {done ? tContent('mysterious.owned') : locked ? '🔒' : tContent('mysterious.assemble')}
                        </button>
                      </div>
                    </div>
                    {!done && <div className="mt-1"><CostLine cost={r.cost} owned={p.owned} tContent={tContent} tItem={tItem} /></div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
