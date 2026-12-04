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
  const sections = [tContent('journeyUi.secCiv'), tContent('journeyUi.secEcho')];
  return (
    <div className="space-y-4 text-foreground">
      {sections.map((title, section) => (
        <section key={section} className="space-y-3">
          <h2 className="text-sm font-bold flex gap-2 items-center"><Sparkles className="h-4 w-4 text-primary shrink-0" />{title}</h2>
          {SHAMAN_JOURNEY_QUESTS.filter(q => !!q.affinity === !!section).map(q => {
            const p = journeyQuestProgress(q, journey);
            if (!p.discovered) {
              return (
                <div key={q.id} className="border-b border-border py-3 flex gap-2 text-muted-foreground">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>{section ? tContent('journeyUi.lockedEcho') : tContent('journeyUi.lockedCiv')}</span>
                </div>
              );
            }
            return (
              <div key={q.id} className="border border-border rounded p-3 bg-card space-y-2">
                <div className="flex justify-between gap-2">
                  <b className="min-w-0 truncate">{tContent(`journey.${q.id}.title`)}</b>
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
                <p className="i18n-card-text leading-relaxed text-xs">“{tContent(`journey.${q.id}.quote`)}”</p>
                <ul className="text-xs space-y-1">
                  {p.requirements.map(r => (
                    <li key={r.label} className="flex gap-2">
                      <Check className={`h-4 w-4 shrink-0 ${r.done ? 'text-primary' : 'text-muted-foreground opacity-30'}`} />
                      <span>{labelFor(r.label)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {tContent('journeyUi.reward', { xp: q.reward.xp })} · {q.reward.stacks.map(x => `${ITEMS[x.itemId].name} ${x.count}`).join(' · ')}
                </p>
                {p.record !== 'claimed' && (
                  <Button className="pixel-btn min-h-11 w-full whitespace-normal" disabled={!!p.record && !p.ready} onClick={() => p.record ? onClaim?.(q.id) : onAccept?.(q.id)}>
                    {p.record ? tContent('journeyUi.claim') : tContent('journeyUi.accept')}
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
