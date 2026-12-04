import { useState } from 'react';
import { Archive, Check, Hammer, Hourglass, Landmark, LockKeyhole, Sparkles, Wheat, Coins, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ERA_ARTIFACTS, ERA_BUILDINGS, HISTORICAL_ERAS, type BaseYields } from '@/data/eraTechTree';
import { aggregateBaseYields, artifactResearchCost, eraBenefits, eraBuildingCost, type EraProgress } from '@/lib/survival/eraProgression';
import { ITEMS } from '@/lib/survival/items';
import { addStacks, countOf, hasAll } from '@/lib/survival/inventory';
import type { Stack } from '@/lib/survival/types';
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
const YIELD_TYPES = [ ['production',Hammer,'생산력'],['food',Wheat,'식량'],['divinity',Sparkles,'신성'],['currency',Coins,'재화'] ] as const;
function YieldLine({yields}:{yields:Partial<BaseYields>}) { return <div className="flex flex-wrap gap-x-3 gap-y-1 text-primary">{YIELD_TYPES.map(([id,Icon,label]) => yields[id] ? <span key={id} title={label} aria-label={`${label} +${yields[id]}`} className="flex items-center gap-1 font-bold tabular-nums"><Icon className="h-4 w-4"/>+{yields[id]}</span> : null)}</div>; }
export default function EraCivilizationModal({open,onClose,progress,storage,backpack,ready,onDevelop,onBuild}:Props) {
  const [tab,setTab]=useState<'artifacts'|'buildings'>('artifacts');
  const [banner,setBanner]=useState<string|null>(null);
  const [busy,setBusy]=useState<string|null>(null);
  if (!open) return null;
  const era=HISTORICAL_ERAS.find(e => e.id===progress.currentEra) ?? HISTORICAL_ERAS[0];
  const pool=addStacks(storage,backpack);
  const benefits=eraBenefits(progress);
  const done=era.artifacts.filter(id => progress.developedArtifacts.includes(id)).length;
  const costs=(cost:Stack[]) => <div className="flex flex-wrap gap-x-2 gap-y-1 text-[10px] leading-relaxed">{cost.map(s => <span key={s.itemId} className={countOf(pool,s.itemId)>=s.count ? 'text-muted-foreground' : 'text-destructive'}>{ITEMS[s.itemId].name} {countOf(pool,s.itemId)}/{s.count}</span>)}</div>;
  const run=(id:string,build:boolean) => {
    setBusy(id);
    try {
      if (build) onBuild(id);
      else if (onDevelop(id) && done===era.artifacts.length-1) setBanner(era.id===5 ? '초기 철기 · 주술사 문명 과제 완수' : `${HISTORICAL_ERAS[era.id]?.name} 시대 개막`);
    } finally { setBusy(null); }
  };
  return <div role="dialog" aria-label="부족 문명 발전" aria-modal="true" className="era-civilization fixed inset-0 z-[1200] flex flex-col bg-background text-foreground font-pixel pt-[env(safe-area-inset-top)]">
    <header className="flex items-center justify-between gap-2 border-b-2 border-border bg-card px-3 py-3">
      <div className="min-w-0"><p className="text-[10px] text-primary">부족의 역사 · {era.id}/5</p><h2 className="text-base font-bold">{era.name}</h2></div>
      <Button variant="ghost" size="icon" onClick={onClose} aria-label="문명 발전 닫기" className="h-11 w-11 shrink-0"><X className="h-5 w-5"/></Button>
    </header>
    <div className="flex flex-wrap justify-between gap-2 border-b border-border bg-card px-3 py-3 text-xs"><YieldLine yields={aggregateBaseYields(progress)}/><span className="text-muted-foreground">거점 총 산출</span></div>
    <nav className="grid grid-cols-2 gap-2 border-b border-border p-3" aria-label="문명 연구 메뉴">
      <Button variant={tab==='artifacts' ? 'default':'outline'} className="h-11 gap-2" onClick={()=>setTab('artifacts')}><Archive className="h-4 w-4"/>유물 연구</Button>
      <Button variant={tab==='buildings' ? 'default':'outline'} className="h-11 gap-2" onClick={()=>setTab('buildings')}><Landmark className="h-4 w-4"/>건물 빌드</Button>
    </nav>
    <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {banner && <div role="status" className="my-3 flex items-center justify-between gap-2 border border-primary bg-primary/15 p-3 text-sm font-bold text-primary"><Sparkles className="h-5 w-5 shrink-0"/><span>{banner}</span><Button variant="ghost" size="icon" aria-label="시대 개막 알림 닫기" onClick={()=>setBanner(null)} className="h-11 w-11 shrink-0"><X className="h-4 w-4"/></Button></div>}
      {!ready && <p className="py-3 text-xs text-muted-foreground">거점에서 위치가 확인되면 연구·건설할 수 있습니다.</p>}
      {tab==='artifacts' ? <>
        <section className="border-b border-border py-4"><div className="flex justify-between gap-2 text-xs text-primary"><b>주술사 시대 과제</b><span>{done}/{era.artifacts.length}</span></div><h3 className="mt-2 text-sm font-bold">{era.quest}</h3><p className="mt-2 text-xs leading-relaxed text-muted-foreground">“{era.quote}”</p><p className="mt-2 text-[11px]">시대 핵심 유물 {era.artifacts.length}종 개발 {done===era.artifacts.length?'완료':'진행 중'}</p></section>
        {HISTORICAL_ERAS.map(e => <section key={e.id} className="py-3"><h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-primary">{e.id>era.id && <LockKeyhole className="h-3 w-3"/>}{e.id}. {e.name}</h3><div className="space-y-2">{ERA_ARTIFACTS.filter(a=>a.era===e.id).map(a=>{
          const developed=progress.developedArtifacts.includes(a.id), locked=a.era>era.id, cost=artifactResearchCost(progress,a.id);
          return <article key={a.id} className="rounded border border-border bg-card p-3"><div className="flex items-center justify-between gap-2"><h4 className="text-xs font-bold">{a.name}</h4>{developed && <Check className="h-4 w-4 shrink-0 text-primary"/>}</div><p className="my-2 text-[11px] text-muted-foreground">{a.blueprints.length ? a.blueprints.map(id=>ERA_BUILDINGS.find(b=>b.id===id)?.name).join(' · ')+' 설계도' : '주술사 시대 과제 · 부족 도감'}</p>{!developed && costs(cost)}<Button variant={developed?'outline':'default'} className="mt-2 min-h-11 w-full text-xs" disabled={developed||locked||!ready||!!busy||!hasAll(pool,cost)} onClick={()=>run(a.id,false)}>{developed?'도감 등록 완료':locked?'이전 시대 과제 필요':'개발'}</Button></article>;
        })}</div></section>)}
      </> : <>
        <div className="border-b border-border py-3 text-[11px] leading-relaxed text-muted-foreground">제작 ×{benefits.craftSpeed.toFixed(2)} · 숙련/연구 ×{benefits.masteryMult.toFixed(2)} · 식량 {benefits.foodPerHour}/시간 · 창고 {1000*benefits.storageMult}kg</div>
        {HISTORICAL_ERAS.map(e => <section key={e.id} className="py-3"><h3 className="mb-2 text-xs font-bold text-primary">{e.id}. {e.name}</h3><div className="space-y-2">{ERA_BUILDINGS.filter(b=>b.era===e.id).map(b=>{
          const level=progress.eraBuildings[b.id]?.level??0, locked=b.era>era.id||!progress.developedArtifacts.includes(b.artifact), cost=eraBuildingCost(b.id,level);
          return <article key={b.id} className="flex gap-3 rounded border border-border bg-card p-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-secondary"><img src={ART[b.art]} alt="" className="pixelated h-12 w-12 object-contain"/></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline gap-2"><h4 className="text-xs font-bold">{b.name}</h4>{level>0&&<span className="text-[10px] text-primary">Lv.{level}</span>}</div>
            <div className="my-1 text-xs"><YieldLine yields={Object.fromEntries(Object.entries(b.yields).map(([key, value]) => [key, (value ?? 0) * Math.max(1, level)]))}/></div><p className="text-[10px] leading-relaxed text-muted-foreground">{b.effect}</p>
            {b.timeless&&<span className="my-2 inline-flex items-center gap-1 border border-primary/40 bg-primary/10 px-1.5 py-1 text-[10px] font-bold text-primary"><Hourglass className="h-3 w-3"/>시대 초월</span>}
            {locked ? <p className="mt-2 text-[10px] text-muted-foreground">{ERA_ARTIFACTS.find(a=>a.id===b.artifact)?.name} 연구 필요</p> : level<3 && costs(cost)}
            <Button className="mt-2 min-h-11 w-full text-xs" variant={level===3?'outline':'default'} disabled={locked||level===3||!ready||!!busy||!hasAll(pool,cost)} onClick={()=>run(b.id,true)}>{level===3?'최대 Lv.3':level>0?'업그레이드':'건설'}</Button></div>
          </article>;
        })}</div></section>)}
      </>}
    </main>
  </div>;
}
