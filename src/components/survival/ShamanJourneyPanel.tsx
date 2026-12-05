import { Check, Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SHAMAN_JOURNEY_QUESTS, journeyQuestProgress, type ShamanJourney } from '@/lib/survival/shamanHiddenQuests';
import { VILLAGE_BUILDINGS, type VillageBuildingId } from '@/lib/survival/village';
import { ITEMS, type ItemId } from '@/lib/survival/items';
import { useLanguage } from '@/i18n/LanguageContext';

const labelFor = (label: string) => VILLAGE_BUILDINGS[label as VillageBuildingId]?.name ?? ITEMS[label as ItemId]?.name ?? label;

export default function ShamanJourneyPanel({ journey, onAccept, onClaim }: {
  journey: ShamanJourney; onAccept?: (id: string) => boolean; onClaim?: (id: string) => boolean;
}) {
  const { tContent } = useLanguage();
  const sections = ['레벨 각성', tContent('journeyUi.secCiv'), tContent('journeyUi.secEcho')];
  return (
    <div className="space-y-4 text-foreground">
      {sections.map((title, section) => (
        <section key={section} className="space-y-3">
          <h2 className="text-sm font-bold flex gap-2 items-center"><Sparkles className="h-4 w-4 text-primary shrink-0" />{title}</h2>
          {SHAMAN_JOURNEY_QUESTS.filter(q => section === 0 ? !!q.minLevel : !q.minLevel && !!q.affinity === (section === 2)).map(q => {
            const p = journeyQuestProgress(q, journey);
            if (!p.discovered) {
              return (
                <div key={q.id} className="border-b border-border py-3 flex gap-2 text-muted-foreground">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>{q.minLevel ? `Lv.${q.minLevel} · ${q.previous ? '이전 각성 완료' : '언어 퀘스트 완료'}` : section === 2 ? tContent('journeyUi.lockedEcho') : tContent('journeyUi.lockedCiv')}</span>
                </div>
              );
            }
            return (
              <div key={q.id} className="border border-border rounded p-3 bg-card space-y-2">
                <div className="flex justify-between gap-2">
                  <b className="min-w-0 break-words">{q.minLevel ? q.title : tContent(`journey.${q.id}.title`)}</b>
                  <span className="text-primary shrink-0 whitespace-nowrap text-xs">
                    {p.record === 'claimed'
                      ? tContent('journeyUi.statusClaimed')
                      : p.ready
                        ? tContent('journeyUi.statusReady')
                        : p.record
                          ? tContent('journeyUi.statusActive')
                          : tContent('journeyUi.statusNew')}
                  </span>
                </div>
                <p className="i18n-card-text leading-relaxed text-xs">“{q.minLevel ? q.quote : tContent(`journey.${q.id}.quote`)}”</p>
                <ul className="text-xs space-y-1">
                  {p.requirements.map(r => (
                    <li key={r.label} className="flex gap-2">
                      <Check className={`h-4 w-4 shrink-0 ${r.done ? 'text-primary' : 'text-muted-foreground opacity-30'}`} />
                      <span>{labelFor(r.label)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {q.reward.stats ? [q.reward.stats.maxHpBonus && `최대 체력 +${q.reward.stats.maxHpBonus}`, q.reward.stats.atkBonus && `공격력 +${q.reward.stats.atkBonus}`, q.reward.stats.defBonus && `방어력 +${q.reward.stats.defBonus}`, q.reward.stats.carryBonus && `배낭 +${q.reward.stats.carryBonus}kg`, q.reward.stats.critBonus && `치명타 확률 +${Math.round(q.reward.stats.critBonus * 100)}%`].filter(Boolean).join(' · ') : <>{tContent('journeyUi.reward', { xp: q.reward.xp })} · {q.reward.stacks.map(x => `${ITEMS[x.itemId].name} ${x.count}`).join(' · ')}</>}
                </p>
                {p.record !== 'claimed' && (
                  <Button className="pixel-btn min-h-11 w-full whitespace-normal" disabled={!!p.record && !p.ready} onClick={() => p.record ? onClaim?.(q.id) : onAccept?.(q.id)}>
                    {p.record ? q.cost ? '약초 조제 · 각성' : tContent('journeyUi.claim') : tContent('journeyUi.accept')}
                  </Button>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
