import { useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, Play } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { STORY_TUTORIAL_SLIDES, StoryTutorialModal } from './StoryTutorial';
import { SURVIVAL_CONFIG as C } from '@/lib/survival/config';
import { AGGRO_RADIUS_M, LEASH_RADIUS_M } from '@/lib/survival/combat';
import { GPS_MAX_ACCURACY_M } from '@/lib/survival/gps';
import { VISION_BONUS_M, REACH_WITH_SKILL_M, AUTO_PICKUP_RADIUS_M, POCKET_BONUS_KG } from '@/lib/survival/utilitySkills';
import { MAX_TECH_LEVEL } from '@/lib/survival/techLevels';
import { SHRINE_AURA_M, FIRST_AWAKEN_SACRED, NETWORK_LINK_SACRED, SHRINES } from '@/lib/survival/sanctuaries';
import { LANDMARK_INFO, LANDMARK_COOLDOWN_MS, LANDMARK_DAILY_MAX } from '@/lib/survival/landmarks';
import { useLanguage } from '@/i18n/LanguageContext';

interface Section { id: string; title: string; body: string[] }

export default function GuideBook({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { tTut } = useLanguage();
  const [active, setActive] = useState<string | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);

  const sections = useMemo<Section[]>(() => [
    {
      id: 'intro',
      title: tTut('guide.sec.intro.title'),
      body: [tTut('guide.sec.intro.b1'), tTut('guide.sec.intro.b2'), tTut('guide.sec.intro.b3')],
    },
    {
      id: 'base',
      title: tTut('guide.sec.base.title'),
      body: [tTut('guide.sec.base.b1'), tTut('guide.sec.base.b2'), tTut('guide.sec.base.b3'), tTut('guide.sec.base.b4')],
    },
    {
      id: 'gps',
      title: tTut('guide.sec.gps.title'),
      body: [
        tTut('guide.sec.gps.b1', { acc: GPS_MAX_ACCURACY_M }),
        tTut('guide.sec.gps.b2', { base: C.interactRadiusM, reach: REACH_WITH_SKILL_M }),
        tTut('guide.sec.gps.b3'),
      ],
    },
    {
      id: 'gather',
      title: tTut('guide.sec.gather.title'),
      body: [
        tTut('guide.sec.gather.b1'),
        tTut('guide.sec.gather.b2'),
        tTut('guide.sec.gather.b3'),
        tTut('guide.sec.gather.b4', { min: POCKET_BONUS_KG[1], max: POCKET_BONUS_KG[3] }),
      ],
    },
    {
      id: 'combat',
      title: tTut('guide.sec.combat.title'),
      body: [
        tTut('guide.sec.combat.b1', { aggro: AGGRO_RADIUS_M, leash: LEASH_RADIUS_M }),
        tTut('guide.sec.combat.b2'),
        tTut('guide.sec.combat.b3'),
        tTut('guide.sec.combat.b4'),
      ],
    },
    {
      id: 'research',
      title: tTut('guide.sec.research.title'),
      body: [
        tTut('guide.sec.research.b1'),
        tTut('guide.sec.research.b2'),
        tTut('guide.sec.research.b3', { maxLv: MAX_TECH_LEVEL }),
        tTut('guide.sec.research.b4', { vision: VISION_BONUS_M }),
      ],
    },
    {
      id: 'level',
      title: tTut('guide.sec.level.title'),
      body: [tTut('guide.sec.level.b1'), tTut('guide.sec.level.b2')],
    },
    {
      id: 'gear',
      title: tTut('guide.sec.gear.title'),
      body: [tTut('guide.sec.gear.b1'), tTut('guide.sec.gear.b2')],
    },
    {
      id: 'pet',
      title: tTut('guide.sec.pet.title'),
      body: [tTut('guide.sec.pet.b1'), tTut('guide.sec.pet.b2'), tTut('guide.sec.pet.b3')],
    },
    {
      id: 'npc',
      title: tTut('guide.sec.npc.title'),
      body: [
        ...Object.entries(LANDMARK_INFO).map(([k, v]) => {
          const hintKey = `guide.landmark.${k}`;
          const hint = tTut(hintKey) === hintKey ? tTut('guide.landmark.other') : tTut(hintKey);
          return `${v.name} — ${v.desc} (${hint})`;
        }),
        tTut('guide.sec.npc.cooldown', { mins: Math.round(LANDMARK_COOLDOWN_MS / 60000), max: LANDMARK_DAILY_MAX }),
      ],
    },
    {
      id: 'altar',
      title: tTut('guide.sec.altar.title'),
      body: [
        tTut('guide.sec.altar.b1'),
        tTut('guide.sec.altar.b2'),
        tTut('guide.sec.altar.b3'),
        tTut('guide.sec.altar.b4', { count: SHRINES.length }),
        tTut('guide.sec.altar.b5', { first: FIRST_AWAKEN_SACRED, link: NETWORK_LINK_SACRED }),
        tTut('guide.sec.altar.b6'),
        tTut('guide.sec.altar.b7', { aura: SHRINE_AURA_M }),
      ],
    },
    {
      id: 'home',
      title: tTut('guide.sec.home.title'),
      body: [
        tTut('guide.sec.home.b1'),
        tTut('guide.sec.home.b2'),
        tTut('guide.sec.home.b3', { pickup: AUTO_PICKUP_RADIUS_M }),
      ],
    },
  ], [tTut]);

  const section = sections.find((s) => s.id === active);
  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setActive(null); }}>
        <DialogContent className="flex max-h-[82dvh] flex-col font-pixel">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {section ? (
                <button type="button" aria-label={tTut('guide.backToList')} onClick={() => setActive(null)} className="pixel-btn flex h-8 w-8 items-center justify-center bg-card"><ChevronLeft className="!h-5 !w-5" /></button>
              ) : (
                <BookOpen className="!h-5 !w-5" />
              )}
              {section ? section.title : tTut('tut.guideHeader')}
            </DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {!section ? (
              <div className="grid gap-1.5">
                {sections.map((s) => (
                  <button key={s.id} type="button" onClick={() => setActive(s.id)}
                    className="pixel-btn min-h-11 bg-card px-3 text-left text-sm">{s.title}</button>
                ))}
              </div>
            ) : (
              <div className="space-y-4 pr-1">
                <ul className="space-y-3 text-sm leading-relaxed">
                  {section.body.map((line, i) => (
                    <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><span>{line}</span></li>
                  ))}
                </ul>

                {section.id === 'intro' && (
                  <div className="space-y-3 border-t-2 border-border pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-sm text-primary">{tTut('story.replayTitle')}</b>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setReplayOpen(true)}
                        className="pixel-btn h-auto min-h-0 gap-1 py-1.5 px-2.5 text-xs font-bold shrink-0"
                      >
                        <Play className="!h-3.5 !w-3.5 fill-current" />
                        {tTut('story.replayBtn')}
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {STORY_TUTORIAL_SLIDES.map((sl) => {
                        const slTitle = tTut(sl.titleKey);
                        return (
                          <div key={sl.step} className="pixel-frame overflow-hidden bg-card">
                            <img
                              src={sl.image}
                              alt={slTitle}
                              className="w-full object-cover"
                            />
                            <div className="space-y-1 p-2.5 text-xs leading-relaxed">
                              <b className="block text-primary">{slTitle}</b>
                              {sl.lineKeys.map((lk, idx) => (
                                <p key={idx} className="text-muted-foreground">{tTut(lk)}</p>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <StoryTutorialModal
        open={replayOpen}
        onComplete={() => setReplayOpen(false)}
        onSkip={() => setReplayOpen(false)}
        finishLabel={tTut('story.returnGuide')}
      />
    </>
  );
}
