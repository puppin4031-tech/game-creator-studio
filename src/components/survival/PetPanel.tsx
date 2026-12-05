import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Egg, Drumstick, Lock, LockOpen, Merge, Shield, Swords } from 'lucide-react';
import { ContextualHelpButton } from './ContextualHelpButton';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { fusionPartner, PET_DAILY_LOOT_CAP, PET_DAILY_AUTO_HUNT_LIMIT, PET_GUARD_SLOTS, PET_MAX_LEVEL, petDay, petStats, petRole, PET_ROLE_LABEL, PET_HUNT_MS, PET_DEFENSE, PET_FOLLOW_ATK, type PetRole, type OwnedPet, type PetDefense } from '@/lib/survival/pets';
import { petById } from '@/lib/survival/dinoEggs';
import PetSprite from './PetSprite';
import { HpBar } from './HitFeedback';
import { eggArt } from './eggArt';
import { fusionSpecies } from '@/lib/survival/pets';
import { abilitiesFor, abilityText } from '@/lib/survival/petAbilities';
import PetFusionModal, { type PetFusionResult } from './PetFusionModal';
import { useLanguage } from '@/i18n/LanguageContext';

export default function PetPanel({ growthMult = 1, pets, defense, ready, now, onFuse, onDeploy, onLock, onRole, onFeed, onOpenDinoExpedition, eggs = [], onHatch, autoHuntUsed = 0, autoHuntLimit = PET_DAILY_AUTO_HUNT_LIMIT }: {
  growthMult?: number;
  onFeed?: (uid: string) => void;
  onOpenDinoExpedition?: () => void;
  eggs?: { id: string; name: string; walked: number; need: number; ready: boolean }[]; onHatch?: (id: string) => void;
  pets: OwnedPet[]; defense?: PetDefense; ready: boolean; now: number;
  autoHuntUsed?: number; autoHuntLimit?: number;
  onFuse: (first: string, second: string) => OwnedPet | boolean | null; onDeploy: (uid: string) => void; onLock: (uid: string) => void; onRole?: (uid: string, role: PetRole) => void;
}) {
  const { tTut, tFac, tPet } = useLanguage();
  const [pair, setPair] = useState<[string, string] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [eggsCollapsed, setEggsCollapsed] = useState(false);
  const [fusionResult, setFusionResult] = useState<PetFusionResult | null>(null);
  // Sort eggs fastest-to-hatch first: ready eggs first, then smallest remaining distance (need - walked)
  const sortedEggs = useMemo(() => {
    return [...eggs].sort((a, b) => {
      if (a.ready !== b.ready) return a.ready ? -1 : 1;
      const remA = Math.max(0, a.need - a.walked);
      const remB = Math.max(0, b.need - b.walked);
      if (remA !== remB) return remA - remB;
      const pctA = a.need > 0 ? a.walked / a.need : 1;
      const pctB = b.need > 0 ? b.walked / b.need : 1;
      return pctB - pctA;
    });
  }, [eggs]);
  const readyEggCount = sortedEggs.filter(e => e.ready).length;
  const fastestEgg = sortedEggs[0] ?? null;
  const autoHuntExhausted = autoHuntUsed >= autoHuntLimit;
  const effect: Record<PetRole, string> = { guard: '거점에 다가오는 맹수 자동 퇴치 · 전리품 창고로', hunt: `${PET_HUNT_MS / 60000}분 후 전리품 귀환 (오늘 자동사냥 ${autoHuntUsed}/${autoHuntLimit}회 · 완료 시 자동 휴식)`, follow: `함께 걸으며 공격 +${PET_FOLLOW_ATK}`, idle: '거점에서 휴식' };
  const first = pets.find(p => p.uid === pair?.[0]), second = pets.find(p => p.uid === pair?.[1]);
  const name = (p: OwnedPet) => tPet(p.speciesId, petById(p.speciesId)?.name ?? p.name);
  return <section className="space-y-3" aria-label="거점 펫">
    {onOpenDinoExpedition && (
      <div className="pixel-frame flex flex-wrap items-center justify-between gap-2 bg-primary/15 p-2.5 text-xs">
        <div className="space-y-0.5">
          <b className="block text-sm text-primary">🦖 공룡 탐험대 (직접 플레이 · 횟수 무제한)</b>
          <span className="text-[11px] text-muted-foreground">
            보유 공룡 최대 3마리를 직접 지휘해 숲속 자원·공룡 알·전리품을 횟수 제한 없이 획득하세요!
          </span>
        </div>
        <Button
          type="button"
          disabled={!pets.length}
          onClick={onOpenDinoExpedition}
          className="pixel-btn min-h-10 gap-1.5 bg-primary px-3 text-xs font-extrabold text-primary-foreground"
        >
          <Swords className="!h-4 !w-4" />
          🦖 공룡 사냥 내보내기
        </Button>
      </div>
    )}
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 text-xs">
      <b className="flex items-center gap-1 text-sm"><Shield className="!h-4 !w-4" />{tFac('petUi.guardCount', { cur: pets.filter(p => p.deployed).length, max: PET_GUARD_SLOTS })}</b>
      <div className="flex items-center gap-2 flex-wrap">
        <span className={autoHuntExhausted ? 'font-bold text-destructive' : 'font-semibold text-primary'}>
          {tFac('petUi.autoHunt', { used: autoHuntUsed, limit: autoHuntLimit })}
        </span>
        <span>· {tFac('petUi.guardLoot', { cur: defense?.day === petDay(now) ? defense.claims : 0, max: PET_DAILY_LOOT_CAP })}</span>
        <ContextualHelpButton
          title={tTut('help.pet.title')}
          bullets={[tTut('help.pet.b1'), tTut('help.pet.b2'), tTut('help.pet.b3')]}
        />
      </div>
    </div>
    {sortedEggs.length > 0 && (
      <div className="pixel-frame space-y-2 bg-card/60 p-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setEggsCollapsed(v => !v)}
            aria-expanded={!eggsCollapsed}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          >
            <Egg className="!h-4 !w-4 shrink-0 text-amber-500" />
            <b className="truncate text-sm">{tFac('petUi.ownedEggs', { count: sortedEggs.length })}</b>
            {eggsCollapsed && fastestEgg && (
              <span className="ml-1 truncate rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                {readyEggCount > 0
                  ? `${tFac('petUi.eggReady')} (${readyEggCount})`
                  : `${Math.min(100, Math.round((fastestEgg.walked / Math.max(1, fastestEgg.need)) * 100))}% · ${Math.max(0, Math.ceil(fastestEgg.need - fastestEgg.walked))}m`}
              </span>
            )}
          </button>
          <div className="flex shrink-0 items-center gap-1.5">
            {!eggsCollapsed && sortedEggs.length > 1 && (
              <span className="text-[10px] text-muted-foreground whitespace-nowrap">← 스와이프 →</span>
            )}
            <button
              type="button"
              onClick={() => setEggsCollapsed(v => !v)}
              aria-label={eggsCollapsed ? '공룡알 펼치기' : '공룡알 접기'}
              className="flex h-7 w-7 items-center justify-center rounded border border-border bg-background/80 text-muted-foreground hover:text-foreground"
            >
              {eggsCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {!eggsCollapsed && (
          <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {sortedEggs.map((e, idx) => {
              const pct = Math.min(100, Math.round((e.walked / Math.max(1, e.need)) * 100));
              return (
                <div
                  key={`${e.id}:${idx}`}
                  className={`pixel-frame flex shrink-0 snap-start items-center gap-2 bg-card p-2 text-xs ${
                    sortedEggs.length === 1 ? 'w-full' : 'w-[248px]'
                  } ${e.ready ? 'border-primary ring-1 ring-primary/50' : ''}`}
                >
                  <div className="relative shrink-0">
                    <img src={eggArt(e.id)} alt="egg" className="pixelated h-11 w-11 object-contain" />
                    {idx === 0 && (
                      <span className="absolute -left-1 -top-1 rounded bg-primary px-1 text-[9px] font-extrabold text-primary-foreground">
                        #1
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <b className="truncate text-xs">{e.name}</b>
                      <span className="shrink-0 text-[10px] font-bold text-primary">{pct}%</span>
                    </div>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {e.ready ? tFac('petUi.eggReady') : tFac('petUi.eggWalk', { cur: Math.floor(e.walked), need: e.need })}
                    </span>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="min-h-10 shrink-0 px-2.5 text-xs"
                    disabled={!e.ready || !onHatch}
                    onClick={() => onHatch?.(e.id)}
                  >
                    <Egg className="!h-3.5 !w-3.5" />
                    {tFac('petUi.hatchBtn')}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    )}
    {!pets.length && <p className="py-6 text-center text-sm text-muted-foreground">{tFac('petUi.empty')}</p>}
    {pets.map(p => {
      const partner = fusionPartner(pets, p), stats = petStats(p.level, growthMult);
      const resting = p.restUntil > now;
      const same = pets.filter(q => fusionSpecies(q.speciesId) === fusionSpecies(p.speciesId) && q.level === p.level).length;
      return <article key={p.uid} data-pet-uid={p.uid} className="pixel-frame space-y-2 bg-card p-2">
        <div className="flex items-center gap-2">
          <button type="button" className="shrink-0" aria-expanded={open === p.uid} aria-label={`${name(p)} 상세 보기`} onClick={() => setOpen(o => o === p.uid ? null : p.uid)}><PetSprite speciesId={p.speciesId} name={name(p)} height={52} /></button>
          <div className="min-w-0 flex-1 text-xs">
            <b className="block break-words text-sm">{name(p)} <span className="text-primary">Lv.{p.level}</span></b>
            <span>{resting ? `휴식 ${Math.ceil((p.restUntil - now) / 1000)}초` : PET_ROLE_LABEL[petRole(p)]}{petRole(p) === 'hunt' && p.huntAt ? ` · ${Math.max(0, Math.ceil((p.huntAt + PET_HUNT_MS - now) / 60000))}분 뒤 귀환` : ''} · 같은 펫 {same}마리</span>
            <div className="mt-1 flex items-center gap-1"><HpBar value={p.hp} max={stats.maxHp} /><span>{p.hp}/{stats.maxHp}</span></div>
            <span>{tFac('petUi.atk', { val: stats.attack })}{p.level === PET_MAX_LEVEL ? ` · ${tFac('petUi.maxLv')}` : ''}</span>
            {abilitiesFor(p.speciesId).map(a => <span key={a.key} className="block font-semibold text-primary">{abilityText(a, p.level)}{a.desc ? ` · ${a.desc}` : ''}</span>)}
          </div>
          <Button size="icon" variant="ghost" disabled={!ready} className="h-11 w-11 shrink-0" title={p.locked ? '합체 잠금 해제' : '합체 잠금'} aria-label={`${name(p)} ${p.locked ? '합체 잠금 해제' : '합체 잠금'}`} aria-pressed={p.locked} onClick={() => onLock(p.uid)}>{p.locked ? <Lock /> : <LockOpen />}</Button>
        </div>
        {open === p.uid && <div className="pixel-box space-y-1.5 bg-muted/40 p-2 text-xs">
          <div className="grid grid-cols-2 gap-1"><span>{tFac('petUi.power')} <b>{Math.round(stats.attack)}</b></span><span>{tFac('petUi.def')} <b>{PET_DEFENSE}</b></span></div>
          <p>{effect[petRole(p)]}</p>
          <Button className="min-h-11 w-full text-xs" disabled={!onFeed || p.hp >= stats.maxHp} onClick={() => onFeed?.(p.uid)}><Drumstick className="!h-4 !w-4" />{tFac('petUi.feedBtn')}</Button>
        </div>}
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2 grid grid-cols-4 gap-1" role="radiogroup">
            {(['guard', 'hunt', 'follow', 'idle'] as PetRole[]).map(r => <Button key={r} role="radio" aria-checked={petRole(p) === r} variant={petRole(p) === r ? 'default' : 'outline'} className="min-h-11 px-1 text-[11px]" disabled={!ready || (r === 'hunt' && autoHuntExhausted && petRole(p) !== 'hunt')} onClick={() => onRole ? onRole(p.uid, r) : r === 'guard' || petRole(p) === 'guard' ? onDeploy(p.uid) : undefined}>{r === 'hunt' && autoHuntExhausted ? tFac('petUi.huntDone') : tFac(`petUi.role.${r}`)}</Button>)}
          </div>
          <Button className="col-span-2 min-h-11 text-xs" disabled={!ready || !partner} onClick={() => { if (partner) setPair([p.uid, partner.uid]); }}><Merge className="!h-4 !w-4" />{p.level >= PET_MAX_LEVEL ? tFac('petUi.maxLv') : tFac('petUi.fuseLv', { lv: p.level + 1 })}</Button>
          {p.locked && <p className="col-span-2 text-xs text-muted-foreground">합체 잠금 중 · 자물쇠를 눌러 해제</p>}
        </div>
      </article>;
    })}
    {!!defense?.logs.length && <div className="border-t border-border pt-3"><b className="text-sm">{tFac('petUi.recentLogs')}</b><ul className="mt-2 space-y-2 text-xs text-muted-foreground">{[...defense.logs].reverse().map((log, i) => <li key={`${log.at}:${i}`}>{log.text}</li>)}</ul></div>}
    <AlertDialog open={!!first && !!second} onOpenChange={open => { if (!open) setPair(null); }}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader><AlertDialogTitle>{tFac('petUi.fuseTitle', { lv: first ? first.level + 1 : 2 })}</AlertDialogTitle><AlertDialogDescription>{first && `${name(first)} Lv.${first.level} ×2`}</AlertDialogDescription></AlertDialogHeader>
        {first && second && <div className="flex items-center justify-center gap-3 py-2"><PetSprite speciesId={first.speciesId} name={name(first)} height={64} /><Merge className="text-primary" /><PetSprite speciesId={second.speciesId} name={name(second)} height={64} /></div>}
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">{tFac('petUi.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={!ready}
            className="min-h-11"
            onClick={() => {
              if (pair && first && second) {
                const fused = onFuse(pair[0], pair[1]);
                if (fused) {
                  const pet = typeof fused === 'object' ? fused : { ...first, level: first.level + 1 };
                  setFusionResult({
                    pet,
                    prevLevel: first.level,
                    firstPet: first,
                    secondPet: second,
                  });
                }
              }
              setPair(null);
            }}
          >
            {tFac('petUi.fuseBtn')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <PetFusionModal
      result={fusionResult}
      onClose={() => setFusionResult(null)}
    />
  </section>;
}