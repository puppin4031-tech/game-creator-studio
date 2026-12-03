import { Check, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SHAMAN_JOURNEY_QUESTS, journeyQuestProgress, type ShamanJourney } from '@/lib/survival/shamanHiddenQuests';
import { VILLAGE_BUILDINGS, type VillageBuildingId } from '@/lib/survival/village';
import { ITEMS, type ItemId } from '@/lib/survival/items';
const labelFor = (label: string) => VILLAGE_BUILDINGS[label as VillageBuildingId]?.name ?? ITEMS[label as ItemId]?.name ?? label;
export default function ShamanJourneyPanel({ journey, onAccept, onClaim }: {
  journey: ShamanJourney; onAccept?: (id: string) => boolean; onClaim?: (id: string) => boolean;
}) {
  return <div className="space-y-4 text-foreground">
    {['문명의 발자취', '기운의 메아리'].map((title, section) => <section key={title} className="space-y-3">
      <h2 className="text-sm font-bold flex gap-2 items-center"><Sparkles className="h-4 w-4 text-primary" />{title}</h2>
      {SHAMAN_JOURNEY_QUESTS.filter(q => !!q.affinity === !!section).map(q => {
        const p = journeyQuestProgress(q, journey);
        if (!p.discovered) return <div key={q.id} className="border-b border-border py-3 flex gap-2 text-muted-foreground"><Lock className="h-4 w-4 shrink-0" /><span>{section ? '아직 감지되지 않은 기운' : '다음 문명의 과제'}</span></div>;
        return <div key={q.id} className="border border-border rounded p-3 bg-card space-y-2">
          <div className="flex justify-between gap-2"><b>{q.title}</b><span className="text-primary shrink-0">{p.record === 'claimed' ? '완료' : p.ready ? '보고 가능' : p.record ? '진행 중' : '새 과제'}</span></div>
          <p className="leading-relaxed">“{q.quote}”</p>
          <ul className="text-xs space-y-1">{p.requirements.map(r => <li key={r.label} className="flex gap-2"><Check className={`h-4 w-4 shrink-0 ${r.done ? 'text-primary' : 'text-muted-foreground opacity-30'}`} />{labelFor(r.label)}{!r.label.includes('/') && (r.done ? ' 완료' : ' 필요')}</li>)}</ul>
          <p className="text-xs text-muted-foreground">보상: 경험치 {q.reward.xp} · {q.reward.stacks.map(x => `${ITEMS[x.itemId].name} ${x.count}`).join(' · ')}</p>
          {p.record !== 'claimed' && <Button className="pixel-btn min-h-11 w-full whitespace-normal" disabled={!!p.record && !p.ready} onClick={() => p.record ? onClaim?.(q.id) : onAccept?.(q.id)}>{p.record ? '완료 보고 · 보상 받기' : '주술사 과제 받기'}</Button>}
        </div>;
      })}
    </section>)}
  </div>;
}
