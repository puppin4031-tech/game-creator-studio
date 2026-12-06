import { useState } from 'react';
import { Archive, Check, Hammer, Hourglass, Landmark, LockKeyhole, Sparkles, Wheat, Coins, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ERA_ARTIFACTS, ERA_BUILDINGS, HISTORICAL_ERAS, type BaseYields } from '@/data/eraTechTree';
import { aggregateBaseYields, artifactResearchCost, eraBenefits, eraBuildingCost, type EraProgress } from '@/lib/survival/eraProgression';
import { ITEMS } from '@/lib/survival/items';
import { addStacks, countOf, hasAll } from '@/lib/survival/inventory';
import type { Stack } from '@/lib/survival/types';
import { useLanguage } from '@/i18n/LanguageContext';
import { useTracker } from '@/contexts/TrackerContext';
import { PinGoalButton } from '@/components/survival/PinGoalButton';
import hut from '@/assets/survival/base-hut.png';
import fire from '@/assets/survival/base-campfire.png';
import storageArt from '@/assets/survival/buildings/storage.png';
import workshop from '@/assets/survival/buildings/workshop.png';
import smoke from '@/assets/survival/buildings/smokehouse.png';
import barracks from '@/assets/survival/buildings/barracks.png';
import furnace from '@/assets/survival/buildings/smeltery.png';
import temple from '@/assets/survival/buildings/altar.png';
import tavern from '@/assets/survival/buildings/tavern.png';
import stone from '@/assets/survival/dolmen-shrine.png';

interface Props {
  open:boolean; onClose:()=>void; progress:EraProgress; storage:Stack[]; backpack:Stack[];
  ready:boolean; onDevelop:(id:string)=>boolean; onBuild:(id:string)=>boolean;
}
const ART: Record<string,string> = {tribe_shelter:hut,brazier:fire,primitive_storage:storageArt,build_workshop:workshop,smokehouse:smoke,expedition_barracks:barracks,stone_smeltery:furnace,ancient_altar:temple,primitive_tavern:tavern,stone_wall:stone};
const YIELD_TYPES = [
  ['production', Hammer, 'eraUi.yield.production'],
  ['food', Wheat, 'eraUi.yield.food'],
  ['divinity', Sparkles, 'eraUi.yield.divinity'],
  ['currency', Coins, 'eraUi.yield.currency'],
] as const;

function YieldLine({ yields, tContent }: { yields: Partial<BaseYields>; tContent: (k: string) => string }) {
  return (
    <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-primary">
      {YIELD_TYPES.map(([id, Icon, labelKey]) => {
        if (!yields[id]) return null;
        const label = tContent(labelKey);
        return (
          <span key={id} title={label} aria-label={`${label} +${yields[id]}`} className="flex items-center gap-1 font-bold tabular-nums whitespace-nowrap">
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="i18n-card-text">+{yields[id]}</span>
          </span>
        );
      })}
    </div>
  );
}

export default function EraCivilizationModal({ open, onClose, progress, storage, backpack, ready, onDevelop, onBuild }: Props) {
  const { t, tContent, tItem } = useLanguage();
  const { inspectMaterial } = useTracker();
  const [tab, setTab] = useState<'artifacts' | 'buildings'>('artifacts');
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  if (!open) return null;
  const era = HISTORICAL_ERAS.find(e => e.id === progress.currentEra) ?? HISTORICAL_ERAS[0];
  const pool = addStacks(storage, backpack);
  const benefits = eraBenefits(progress);
  const done = era.artifacts.filter(id => progress.developedArtifacts.includes(id)).length;
  const eraName = (id: number) => tContent(`era.${id}.name`);
  const artName = (id: string) => tContent(`artifact.${id}`);
  const bldName = (id: string) => tContent(`building.${id}.name`);
  const bldEffect = (id: string) => tContent(`building.${id}.effect`);
  const costs = (cost: Stack[]) => (
    <div className="flex flex-wrap gap-1.5 text-[10px] leading-relaxed">
      {cost.map(s => (
        <button
          key={s.itemId}
          type="button"
          onClick={() => inspectMaterial(s.itemId)}
          className={`rounded border px-1.5 py-0.5 underline-offset-2 hover:underline ${
            countOf(pool, s.itemId) >= s.count
              ? 'border-border bg-secondary/40 text-muted-foreground'
              : 'border-destructive/40 bg-destructive/10 text-destructive font-bold'
          }`}
        >
          {tItem(s.itemId, ITEMS[s.itemId].name)} {countOf(pool, s.itemId)}/{s.count}
        </button>
      ))}
    </div>
  );
  const run = (id: string, build: boolean) => {
    setBusy(id);
    try {
      if (build) onBuild(id);
      else if (onDevelop(id) && done === era.artifacts.length - 1) {
        setBanner(
          era.id === 5
            ? tContent('eraUi.eraCompleteBanner')
            : tContent('eraUi.eraOpenBanner', { name: eraName(era.id + 1) })
        );
      }
    } finally {
      setBusy(null);
    }
  };
  return (
    <div role="dialog" aria-label={tContent('eraUi.dialogAria')} aria-modal="true" className="era-civilization fixed inset-0 z-[1200] flex flex-col bg-background text-foreground font-pixel pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between gap-2 border-b-2 border-border bg-card px-3 py-3">
        <div className="min-w-0">
          <p className="text-[10px] text-primary whitespace-nowrap">{tContent('eraUi.history', { era: era.id })}</p>
          <h2 className="text-base font-bold truncate">{eraName(era.id)}</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label={t('dock.close')} className="h-11 w-11 shrink-0"><X className="h-5 w-5" /></Button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 text-xs">
        <YieldLine yields={aggregateBaseYields(progress)} tContent={tContent} />
        <span className="text-muted-foreground whitespace-nowrap">{tContent('eraUi.totalYields')}</span>
      </div>
      <nav className="grid grid-cols-2 gap-2 border-b border-border p-3" aria-label={tContent('eraUi.dialogAria')}>
        <Button variant={tab === 'artifacts' ? 'default' : 'outline'} className="h-11 gap-2 whitespace-nowrap truncate" onClick={() => setTab('artifacts')}>
          <Archive className="h-4 w-4 shrink-0" />{tContent('eraUi.tabArtifacts')}
        </Button>
        <Button variant={tab === 'buildings' ? 'default' : 'outline'} className="h-11 gap-2 whitespace-nowrap truncate" onClick={() => setTab('buildings')}>
          <Landmark className="h-4 w-4 shrink-0" />{tContent('eraUi.tabBuildings')}
        </Button>
      </nav>
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {banner && (
          <div role="status" className="my-3 flex items-center justify-between gap-2 border border-primary bg-primary/15 p-3 text-sm font-bold text-primary">
            <Sparkles className="h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1">{banner}</span>
            <Button variant="ghost" size="icon" aria-label={t('dock.close')} onClick={() => setBanner(null)} className="h-11 w-11 shrink-0"><X className="h-4 w-4" /></Button>
          </div>
        )}
        {!ready && <p className="py-3 text-xs text-muted-foreground">{tContent('eraUi.inBaseHint')}</p>}
        {tab === 'artifacts' ? <>
          <section className="border-b border-border py-4">
            <div className="flex justify-between gap-2 text-xs text-primary">
              <b>{tContent('eraUi.shamanTask')}</b>
              <span>{done}/{era.artifacts.length}</span>
            </div>
            <h3 className="mt-2 text-sm font-bold">{tContent(`era.${era.id}.quest`)}</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">“{tContent(`era.${era.id}.quote`)}”</p>
            <p className="mt-2 text-[11px]">{tContent('eraUi.coreProgress', { count: era.artifacts.length, status: done === era.artifacts.length ? tContent('eraUi.done') : tContent('eraUi.inProgress') })}</p>
          </section>
          {HISTORICAL_ERAS.map(e => (
            <section key={e.id} className="py-3">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-primary">
                {e.id > era.id && <LockKeyhole className="h-3 w-3 shrink-0" />}
                {e.id}. {eraName(e.id)}
              </h3>
              <div className="space-y-2">
                {ERA_ARTIFACTS.filter(a => a.era === e.id).map(a => {
                  const developed = progress.developedArtifacts.includes(a.id), locked = a.era > era.id, cost = artifactResearchCost(progress, a.id);
                  return (
                    <article key={a.id} className="rounded border border-border bg-card p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="i18n-card-text text-xs font-bold line-clamp-2">{artName(a.id)}</h4>
                        <div className="flex items-center gap-1 shrink-0">
                          {!developed && !locked && (
                            <PinGoalButton
                              goal={{
                                id: `eraArt:${a.id}`,
                                title: artName(a.id),
                                target: 'era',
                                ingredients: cost,
                              }}
                            />
                          )}
                          {developed && <Check className="h-4 w-4 shrink-0 text-primary" />}
                        </div>
                      </div>
                      <p className="my-2 text-[11px] text-muted-foreground leading-snug">
                        {a.blueprints.length
                          ? tContent('eraUi.blueprintSuffix', { names: a.blueprints.map(id => bldName(id)).join(' · ') })
                          : tContent('eraUi.codexOnly')}
                      </p>
                      {!developed && costs(cost)}
                      <Button variant={developed ? 'outline' : 'default'} className="mt-2 min-h-11 w-full text-xs whitespace-nowrap" disabled={developed || locked || !ready || !!busy || !hasAll(pool, cost)} onClick={() => run(a.id, false)}>
                        {developed ? tContent('eraUi.developed') : locked ? tContent('eraUi.prevEraNeeded') : tContent('eraUi.develop')}
                      </Button>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </> : <>
          <div className="border-b border-border py-3 text-[11px] leading-relaxed text-muted-foreground">
            {tContent('eraUi.statsBar', {
              craft: benefits.craftSpeed.toFixed(2),
              mastery: benefits.masteryMult.toFixed(2),
              food: benefits.foodPerHour,
              storage: 1000 * benefits.storageMult,
            })}
          </div>
          {HISTORICAL_ERAS.map(e => (
            <section key={e.id} className="py-3">
              <h3 className="mb-2 text-xs font-bold text-primary">{e.id}. {eraName(e.id)}</h3>
              <div className="space-y-2">
                {ERA_BUILDINGS.filter(b => b.era === e.id).map(b => {
                  const level = progress.eraBuildings[b.id]?.level ?? 0, locked = b.era > era.id || !progress.developedArtifacts.includes(b.artifact), cost = eraBuildingCost(b.id, level);
                  return (
                    <article key={b.id} className="flex gap-3 rounded border border-border bg-card p-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-secondary">
                        <img src={ART[b.art]} alt="" className="pixelated h-12 w-12 object-contain" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
                            <h4 className="i18n-card-text text-xs font-bold truncate">{bldName(b.id)}</h4>
                            {level > 0 && <span className="text-[10px] text-primary whitespace-nowrap">Lv.{level}</span>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!locked && level < 3 && (
                              <PinGoalButton
                                compact
                                goal={{
                                  id: `eraBld:${b.id}:lv${level + 1}`,
                                  title: bldName(b.id),
                                  target: 'era',
                                  ingredients: cost,
                                }}
                              />
                            )}
                            {b.timeless && (
                              <span className="shrink-0 inline-flex items-center gap-1 border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary whitespace-nowrap">
                                <Hourglass className="h-3 w-3 shrink-0" />{tContent('eraUi.timeless')}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="my-1 text-xs">
                          <YieldLine yields={Object.fromEntries(Object.entries(b.yields).map(([key, value]) => [key, (value ?? 0) * Math.max(1, level)]))} tContent={tContent} />
                        </div>
                        <p className="i18n-card-text text-[10px] leading-snug text-muted-foreground line-clamp-2">{bldEffect(b.id)}</p>
                        {locked ? <p className="mt-2 text-[10px] text-muted-foreground">{tContent('eraUi.needResearch', { name: artName(b.artifact) })}</p> : level < 3 && costs(cost)}
                        <Button className="mt-2 min-h-11 w-full text-xs whitespace-nowrap" variant={level === 3 ? 'outline' : 'default'} disabled={locked || level === 3 || !ready || !!busy || !hasAll(pool, cost)} onClick={() => run(b.id, true)}>
                          {level === 3 ? tContent('eraUi.maxLv') : level > 0 ? tContent('eraUi.upgrade') : tContent('eraUi.build')}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </>}
      </main>
    </div>
  );
}
