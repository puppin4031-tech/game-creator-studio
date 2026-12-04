import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import shamanArt from '@/assets/survival/npc-shaman.png';
import mercArt from '@/assets/survival/npc-mercenary.png';
import TribeSprite from './TribeSprite';
import { TutorialDialogue } from './TutorialDialogue';
import { toast } from 'sonner';
import type { LatLng } from '@/lib/survival/types';
import { useLanguage } from '@/i18n/LanguageContext';

export const TUTORIAL_COMPLETED_KEY = 'colonion.tutorialCompleted.v2';

export interface TutorialGroundBranch {
  id: string;
  lat: number;
  lng: number;
}

export function generateTutorialGroundBranches(center: LatLng): TutorialGroundBranch[] {
  // Spread ~2-4 meters around the player
  const dLat = 0.000028;
  const dLng = 0.000032;
  return [
    { id: 'tut-branch-1', lat: center.lat + dLat, lng: center.lng + dLng * 0.3 },
    { id: 'tut-branch-2', lat: center.lat - dLat * 0.7, lng: center.lng + dLng * 0.9 },
    { id: 'tut-branch-3', lat: center.lat - dLat * 0.6, lng: center.lng - dLng * 0.8 },
  ];
}

const TOUR_SLIDES = [
  { icon: '🔥', titleKey: 'tut.tour.0.title', textKey: 'tut.tour.0.text' },
  { icon: '🎒', titleKey: 'tut.tour.1.title', textKey: 'tut.tour.1.text' },
  { icon: '🔨', titleKey: 'tut.tour.2.title', textKey: 'tut.tour.2.text' },
  { icon: '🔮', titleKey: 'tut.tour.3.title', textKey: 'tut.tour.3.text' },
  { icon: '🧭', titleKey: 'tut.tour.4.title', textKey: 'tut.tour.4.text' },
  { icon: '🦕', titleKey: 'tut.tour.5.title', textKey: 'tut.tour.5.text' },
];

export type TutorialStep =
  | 'phase1_meet'
  | 'phase1_mute'
  | 'phase1_intro'
  | 'phase1_gather'
  | 'phase1_explain'
  | 'phase2_huhakacha'
  | 'phase2_ambacho_enter'
  | 'phase2_ambacho_talk'
  | 'phase2_celebration'
  | 'phase3_tour_intro'
  | 'phase3_tour'
  | 'completed';

interface Props {
  open: boolean;
  step: TutorialStep;
  collectedBranches: number;
  onSetStep: (step: TutorialStep) => void;
  onEnsureStarterCamp: () => void;
  onRecruitAmbacho: () => void;
  onCompleteTutorial: () => void;
}

export function SurvivalTutorialOverlay({
  open,
  step,
  collectedBranches,
  onSetStep,
  onEnsureStarterCamp,
  onRecruitAmbacho,
  onCompleteTutorial,
}: Props) {
  const { tWorld, tTut } = useLanguage();
  const [tourIndex, setTourIndex] = useState(0);

  // During phase1_meet, phase1_mute, or phase1_intro, automatically plant starter campfire
  useEffect(() => {
    if (step === 'phase1_meet' || step === 'phase1_mute' || step === 'phase1_intro') {
      onEnsureStarterCamp();
    }
  }, [step, onEnsureStarterCamp]);

  // When 3 branches collected, transition from gather to explain
  useEffect(() => {
    if (step === 'phase1_gather' && collectedBranches >= 3) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate([100, 50, 100]);
      toast.success(tWorld('tut.collectedAll'));
      onSetStep('phase1_explain');
    }
  }, [step, collectedBranches, onSetStep, tWorld]);

  if (!open) return null;

  // Floating top guide during branch gathering on the map
  if (step === 'phase1_gather') {
    return (
      <aside aria-label={tWorld('tut.gatherBannerTitle')} className="pointer-events-none fixed top-4 inset-x-2 z-[1200] flex justify-center">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="pointer-events-auto pixel-box bg-background/95 p-3 shadow-2xl border-2 border-emerald-500 flex items-center gap-3 max-w-sm w-full"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-950/40 border border-emerald-500">
            <span className="text-xl animate-bounce">🌿</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-xs text-emerald-400 truncate">{tWorld('tut.gatherBannerTitle')}</p>
            <p className="i18n-card-text text-[11px] text-foreground leading-tight">
              {tWorld('tut.gatherBannerDesc')}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="rounded bg-emerald-900/60 border border-emerald-500 px-2 py-0.5 text-xs font-bold text-emerald-300">
              {collectedBranches} / 3
            </div>
            <button
              type="button"
              onClick={() => {
                onCompleteTutorial();
                toast.info(tWorld('tut.skipped'));
              }}
              className="text-[9px] text-muted-foreground hover:text-foreground underline decoration-dotted whitespace-nowrap"
            >
              {tWorld('tut.skip')}
            </button>
          </div>
        </motion.div>
      </aside>
    );
  }

  const isModalOpen = (step as string) !== 'phase1_gather' && step !== 'completed';

  const pixelBtn =
    'w-full rounded-none border-2 border-foreground py-2 px-3 text-xs font-bold shadow-[2px_2px_0_0_hsl(var(--foreground)/0.6)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-transform';

  return (
    <Dialog open={isModalOpen} onOpenChange={() => {}}>
      <DialogContent
        className="pixel-panel !bg-background/90 text-foreground max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto p-4 [&>button]:hidden"
        onClick={e => e.stopPropagation()}
        onPointerDownOutside={e => e.preventDefault()}
      >
        <DialogDescription className="sr-only">{tTut('tut.guideHeader')}</DialogDescription>

        {/* Top Header with Skip Button */}
        <div className="flex items-center justify-between pb-1 -mt-1 border-b border-border/30">
          <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
            <span>📜</span>
            <span>{tTut('tut.guideHeader')}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              onCompleteTutorial();
              toast.info(tTut('tut.skipped'));
            }}
            className="text-[10px] text-muted-foreground hover:text-foreground underline decoration-dotted px-1 py-0.5 active:translate-y-0.5 transition-colors"
          >
            {tTut('tut.skipArrow')}
          </button>
        </div>

        {step === 'phase1_meet' && (
          <TutorialDialogue key={step} phase={step} onFinish={() => onSetStep('phase1_mute')} />
        )}
        {step === 'phase1_mute' && (
          <TutorialDialogue key={step} phase={step} onFinish={() => onSetStep('phase1_intro')} />
        )}

        {/* Phase 1: Intro */}
        {step === 'phase1_intro' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base text-primary">
                <span>🔮</span>
                <span>{tTut('tut.phase1Intro.title')}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-end gap-3 pt-2">
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={shamanArt}
                alt={tTut('speaker.shaman')}
                className="pixelated h-28 w-auto shrink-0 drop-shadow-md"
              />
              <div className="pixel-box flex-1 bg-background/90 p-3 text-xs leading-relaxed border border-border">
                <p className="font-bold text-amber-400 mb-1">{tTut('speaker.shaman')}</p>
                <p className="text-foreground">{tTut('tut.phase1Intro.quote')}</p>
              </div>
            </div>

            <div className="rounded bg-muted border border-border p-2.5 text-sm text-foreground">
              {tTut('tut.phase1Intro.tip')}
            </div>

            <Button
              className={`${pixelBtn} bg-emerald-600 hover:bg-emerald-500 text-white`}
              onClick={() => onSetStep('phase1_gather')}
            >
              {tTut('tut.phase1Intro.btn')}
            </Button>
          </div>
        )}

        {/* Phase 1: Base Relocation Explanation */}
        {step === 'phase1_explain' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base text-emerald-400">
                <span>🌿</span>
                <span>{tTut('tut.phase1Explain.title')}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-end gap-3 pt-2">
              <img
                src={shamanArt}
                alt={tTut('speaker.shaman')}
                className="pixelated h-28 w-auto shrink-0 drop-shadow-md"
              />
              <div className="pixel-box flex-1 bg-background/90 p-3 text-xs leading-relaxed border border-border">
                <p className="font-bold text-amber-400 mb-1">{tTut('speaker.shaman')}</p>
                <p className="text-foreground">{tTut('tut.phase1Explain.quote')}</p>
              </div>
            </div>

            <div className="rounded bg-primary/10 border border-primary/30 p-2 text-[11px] text-muted-foreground">
              {tTut('tut.phase1Explain.tip')}
            </div>

            <Button
              className={`${pixelBtn} bg-primary text-primary-foreground`}
              onClick={() => onSetStep('phase2_huhakacha')}
            >
              {tTut('tut.nextStory')}
            </Button>
          </div>
        )}

        {step === 'phase2_huhakacha' && (
          <TutorialDialogue key={step} phase={step} onFinish={() => onSetStep('phase2_ambacho_enter')} />
        )}

        {/* Phase 2: Ambacho Enters */}
        {step === 'phase2_ambacho_enter' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base text-emerald-400">
                <span>🎒</span>
                <span>{tTut('tut.ambachoEnter.title')}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-end gap-3 pt-2">
              <motion.div
                initial={{ scale: 0.5, y: 20, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: 'spring', bounce: 0.5 }}
                className="flex flex-col items-center justify-center rounded border-2 border-emerald-500 bg-emerald-950/30 p-2 shrink-0"
              >
                <TribeSprite action="walk" tribeClass="gatherer" height={68} />
                <span className="mt-1 text-[10px] font-bold text-emerald-400">{tTut('speaker.ambacho')}</span>
              </motion.div>

              <div className="pixel-box flex-1 bg-background/90 p-3 text-xs leading-relaxed border border-border">
                <p className="font-bold text-amber-500 mb-1">{tTut('speaker.huhakacha')}</p>
                <p className="text-foreground">{tTut('tut.ambachoEnter.quote')}</p>
              </div>
            </div>

            <Button
              className={`${pixelBtn} bg-emerald-600 hover:bg-emerald-500 text-white`}
              onClick={() => onSetStep('phase2_ambacho_talk')}
            >
              {tTut('tut.ambachoEnter.btn')}
            </Button>
          </div>
        )}

        {/* Phase 2: Ambacho Greets */}
        {step === 'phase2_ambacho_talk' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base text-emerald-400">
                <span>🫡</span>
                <span>{tTut('tut.ambachoTalk.title')}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-end gap-3 pt-2">
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 1.2 }}
                className="flex flex-col items-center justify-center rounded border-2 border-emerald-500 bg-emerald-950/40 p-2 shrink-0"
              >
                <TribeSprite action="gather" tribeClass="gatherer" height={72} />
                <span className="mt-1 text-[10px] font-bold text-emerald-400 animate-pulse">{tTut('speaker.salute')}</span>
              </motion.div>

              <div className="pixel-box flex-1 bg-background/90 p-3 text-xs leading-relaxed border border-border">
                <p className="font-bold text-emerald-400 mb-1">{tTut('speaker.ambachoRole')}</p>
                <p className="text-foreground text-sm font-bold">{tTut('tut.ambachoTalk.quote')}</p>
              </div>
            </div>

            <Button
              className={`${pixelBtn} bg-emerald-600 hover:bg-emerald-500 text-white`}
              onClick={() => onSetStep('phase2_celebration')}
            >
              {tTut('tut.ambachoTalk.btn')}
            </Button>
          </div>
        )}

        {/* Phase 2: Celebration Popup */}
        {step === 'phase2_celebration' && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="space-y-4 text-center"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 border-2 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)]">
              <span className="text-3xl">🎉</span>
            </div>

            <DialogHeader>
              <DialogTitle className="text-base font-black text-emerald-400">
                {tTut('tut.ambachoCeleb.title')}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {tTut('tut.ambachoCeleb.sub')}
              </p>
            </DialogHeader>

            <div className="pixel-box bg-background/90 p-3 text-xs space-y-2 text-left border border-emerald-600/50">
              <div className="flex items-center gap-3">
                <TribeSprite action="walk" tribeClass="gatherer" height={52} />
                <div className="space-y-0.5 text-[11px]">
                  <p className="font-bold text-emerald-400">{tTut('tut.ambachoCeleb.abilityTitle')}</p>
                  <p className="text-muted-foreground">{tTut('tut.ambachoCeleb.abilityDesc')}</p>
                </div>
              </div>
              <div className="border-t border-border/50 pt-2 flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">{tTut('tut.ambachoCeleb.speed')}</span>
                <span className="font-bold text-emerald-400">+40%</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">{tTut('tut.ambachoCeleb.carry')}</span>
                <span className="font-bold text-emerald-400">+30%</span>
              </div>
            </div>

            <Button
              className={`${pixelBtn} bg-emerald-600 hover:bg-emerald-500 text-white text-sm py-2.5`}
              onClick={() => {
                onRecruitAmbacho();
                onSetStep('phase3_tour_intro');
              }}
            >
              {tTut('tut.ambachoCeleb.btn')}
            </Button>
          </motion.div>
        )}

        {/* Phase 3: Tour Intro */}
        {step === 'phase3_tour_intro' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base text-primary">
                <span>🔮</span>
                <span>{tTut('tut.tourIntro.title')}</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-end gap-3 pt-2">
              <img
                src={shamanArt}
                alt={tTut('speaker.shaman')}
                className="pixelated h-28 w-auto shrink-0 drop-shadow-md"
              />
              <div className="pixel-box flex-1 bg-background/90 p-3 text-xs leading-relaxed border border-border">
                <p className="font-bold text-amber-400 mb-1">{tTut('speaker.shaman')}</p>
                <p className="text-foreground">{tTut('tut.tourIntro.quote')}</p>
              </div>
            </div>

            <Button
              className={`${pixelBtn} bg-primary text-primary-foreground`}
              onClick={() => {
                setTourIndex(0);
                onSetStep('phase3_tour');
              }}
            >
              {tTut('tut.tourIntro.btn')}
            </Button>
          </div>
        )}

        {/* Phase 3: Tour 6 Steps */}
        {step === 'phase3_tour' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-primary">
                  <span>{TOUR_SLIDES[tourIndex].icon}</span>
                  <span>{tTut(TOUR_SLIDES[tourIndex].titleKey)}</span>
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  {tourIndex + 1} / {TOUR_SLIDES.length}
                </span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-end gap-3 pt-2">
              <img
                src={shamanArt}
                alt={tTut('speaker.shaman')}
                className="pixelated h-24 w-auto shrink-0 drop-shadow-md"
              />
              <div className="pixel-box flex-1 bg-background/90 p-3 text-xs leading-relaxed border border-border min-h-[90px] flex items-center">
                <p className="text-foreground leading-relaxed">
                  {tTut(TOUR_SLIDES[tourIndex].textKey)}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {tourIndex > 0 && (
                <Button
                  variant="outline"
                  className="w-1/3 rounded-none border-2 border-foreground py-2 text-xs"
                  onClick={() => setTourIndex(i => Math.max(0, i - 1))}
                >
                  {tTut('tut.prev')}
                </Button>
              )}
              <Button
                className={`${pixelBtn} flex-1 ${
                  tourIndex === TOUR_SLIDES.length - 1
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-primary text-primary-foreground'
                }`}
                onClick={() => {
                  if (tourIndex < TOUR_SLIDES.length - 1) {
                    setTourIndex(i => i + 1);
                  } else {
                    onCompleteTutorial();
                  }
                }}
              >
                {tourIndex < TOUR_SLIDES.length - 1 ? tTut('tut.tourNext') : tTut('tut.tourFinish')}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Component rendered inside TerrainMap's project function */
export function TutorialGroundBranches({
  project,
  branches,
  onPick,
  worldScale = 0.8,
}: {
  project: (pos: LatLng) => { x: number; y: number };
  branches: TutorialGroundBranch[];
  onPick: (branchId: string) => void;
  worldScale?: number;
}) {
  const { tTut } = useLanguage();
  if (!branches.length) return null;

  return (
    <>
      {branches.map((branch) => {
        const p = project(branch);
        return (
          <button
            key={branch.id}
            type="button"
            aria-label={tTut('tut.branchAria')}
            onClick={(ev) => {
              ev.stopPropagation();
              onPick(branch.id);
            }}
            className="pointer-events-auto absolute z-30 flex min-h-12 min-w-12 flex-col items-center justify-center cursor-pointer group"
            style={{
              left: p.x,
              top: p.y,
              transform: `translate(-50%, -50%) scale(${worldScale})`,
              transformOrigin: 'center center',
            }}
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute -inset-3 rounded-full bg-emerald-400/40 animate-ping duration-1000" />
              <span className="relative text-3xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] group-hover:scale-125 transition-transform">
                🌿
              </span>
            </div>
            <span className="mt-1 whitespace-nowrap rounded border-2 border-emerald-400 bg-background/95 px-1.5 py-0.5 text-[10px] font-black text-emerald-400 shadow-md group-hover:bg-emerald-950">
              {tTut('tut.branchTap')}
            </span>
          </button>
        );
      })}
    </>
  );
}
