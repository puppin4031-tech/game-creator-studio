import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { ContextualHelpButton } from './ContextualHelpButton';
import melchizedek from '@/assets/survival/melchizedek.png';
import { ITEMS } from '@/lib/survival/items';
import { countOf } from '@/lib/survival/inventory';
import { MELCHIZEDEK_WORDS, RITES, SHRINES, canBless, nearestUnfound, type Shrine, type ShrineState } from '@/lib/survival/sanctuaries';
import type { LatLng, Stack } from '@/lib/survival/types';
import { useLanguage } from '@/i18n/LanguageContext';

interface Props {
  shrine: Shrine;
  state: ShrineState;
  pos: LatLng;
  inRange: boolean;
  backpack: Stack[];
  words: string | null;
  onAwaken: () => void;
  onRite: (riteId: string) => void;
  onBless: () => void;
  onClose: () => void;
}

const km = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`);

export default function ShrineSheet({ shrine, state, pos, inRange, backpack, words, onAwaken, onRite, onBless, onClose }: Props) {
  const { t, tTut, tFac, tItem } = useLanguage();
  const awakened = state.found.includes(shrine.id);
  const bless = canBless(state, shrine.id, Date.now());
  const next = nearestUnfound(pos, state);
  const line = words ?? (awakened ? MELCHIZEDEK_WORDS[shrine.id.length % MELCHIZEDEK_WORDS.length] : '…낯선 이여, 이 돌들은 아직 잠들어 있다. 손을 얹어 깨워 보겠는가?');
  return (
    <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 26, stiffness: 260 }}
      className="fixed inset-x-0 bottom-0 z-[1100] flex max-h-[80dvh] flex-col border-t-4 border-primary bg-background">
      <div className="flex items-center justify-between border-b-2 border-foreground px-3 py-2">
        <div className="min-w-0 flex-1"><b className="text-lg">{shrine.name}</b>
          <p className="text-[11px] text-muted-foreground">{tFac('shrine.network', { found: state.found.length, total: SHRINES.length, sacred: state.sacred })}</p></div>
        <div className="flex items-center gap-1.5">
          <ContextualHelpButton
            title={tTut('help.shrine.title')}
            bullets={[tTut('help.shrine.b1'), tTut('help.shrine.b2'), tTut('help.shrine.b3')]}
          />
          <button type="button" aria-label={t('dock.close')} onClick={onClose} className="flex h-11 w-11 items-center justify-center"><X className="!h-7 !w-7" /></button>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm">
        <div className="flex items-end gap-2">
          <img src={melchizedek} alt={tFac('shrine.priest')} width={48} height={100} className="h-24 w-auto shrink-0 [image-rendering:pixelated]" />
          <div className="pixel-frame flex-1 whitespace-pre-line bg-accent p-2 text-xs"><b className="block text-primary">{tFac('shrine.priest')}</b>{line}</div>
        </div>
        {!inRange && <p className="pixel-frame bg-muted p-2 text-xs">{tFac('shrine.outOfRange')}</p>}
        {!awakened ? (
          <button type="button" disabled={!inRange} onClick={onAwaken} className="pixel-btn flex min-h-11 w-full items-center justify-center gap-2 bg-primary text-primary-foreground disabled:opacity-50">
            <Sparkles className="!h-5 !w-5" /> {tFac('shrine.awakenBtn')}
          </button>
        ) : (
          <>
            <button type="button" disabled={!inRange || !bless.ok} onClick={onBless} className="pixel-btn min-h-11 w-full bg-primary text-primary-foreground disabled:opacity-50">
              {bless.ok ? tFac('shrine.blessBtn') : tFac('shrine.blessWait', { hrs: Math.ceil((bless as { waitMs: number }).waitMs / 3_600_000) })}
            </button>
            <div className="space-y-2">
              <b className="text-xs">{tFac('shrine.ritesTitle')}</b>
              {RITES.map((r) => {
                const ok = r.cost.every((c) => countOf(backpack, c.itemId) >= c.count);
                return (
                  <div key={r.id} className="pixel-frame flex items-center gap-2 p-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{r.name} <span className="text-primary">+{r.sacred}</span></p>
                      <p className="text-[11px] text-muted-foreground">{r.cost.map((c) => `${tItem(c.itemId, ITEMS[c.itemId]?.name ?? c.itemId)} ${countOf(backpack, c.itemId)}/${c.count}`).join(' · ')}{r.reward ? ` → ${r.reward.map((x) => `${tItem(x.itemId, ITEMS[x.itemId]?.name ?? x.itemId)}×${x.count}`).join(', ')}` : ''}</p>
                    </div>
                    <button type="button" disabled={!inRange || !ok} onClick={() => onRite(r.id)} className="pixel-btn min-h-11 shrink-0 px-3 disabled:opacity-50">{tFac('shrine.offerBtn')}</button>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {next && <p className="text-[11px] text-muted-foreground">{tFac('shrine.nearest', { dist: km(next.distanceM) })}</p>}
      </div>
    </motion.div>
  );
}
