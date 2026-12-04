import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSettings, setBgmPlaying } from '@/lib/survival/gameSettings';
import { useLanguage } from '@/i18n/LanguageContext';
import scene1Img from '@/assets/survival/tutorial-1.jpg';
import scene2Img from '@/assets/survival/tutorial-2.jpg';
import scene3Img from '@/assets/survival/tutorial-3.jpg';
import scene4Img from '@/assets/survival/tutorial-4.jpg';
import scene5Img from '@/assets/survival/tutorial-5.jpg';

export const STORY_TUTORIAL_SEEN_KEY = 'colonion.storyTutorialSeen.v1';

export interface StorySlide {
  step: number;
  titleKey: string;
  image: string;
  lineKeys: string[];
}

export const STORY_TUTORIAL_SLIDES: StorySlide[] = [
  {
    step: 1,
    titleKey: 'story.1.title',
    image: scene1Img,
    lineKeys: ['story.1.line1', 'story.1.line2'],
  },
  {
    step: 2,
    titleKey: 'story.2.title',
    image: scene2Img,
    lineKeys: ['story.2.line1', 'story.2.line2'],
  },
  {
    step: 3,
    titleKey: 'story.3.title',
    image: scene3Img,
    lineKeys: ['story.3.line1', 'story.3.line2'],
  },
  {
    step: 4,
    titleKey: 'story.4.title',
    image: scene4Img,
    lineKeys: ['story.4.line1', 'story.4.line2', 'story.4.line3'],
  },
  {
    step: 5,
    titleKey: 'story.5.title',
    image: scene5Img,
    lineKeys: ['story.5.line1', 'story.5.line2'],
  },
];

export function hasSeenStoryTutorial(): boolean {
  try {
    return localStorage.getItem(STORY_TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markStoryTutorialSeen(): void {
  try {
    localStorage.setItem(STORY_TUTORIAL_SEEN_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

interface ModalProps {
  open: boolean;
  onComplete: () => void;
  onSkip?: () => void;
  finishLabel?: string;
}

/**
 * Full-screen 5-step visual novel tutorial shown when a player starts the game for the first time,
 * or replayed from the GuideBook ('게임 소개').
 */
export function StoryTutorialModal({
  open,
  onComplete,
  onSkip,
  finishLabel,
}: ModalProps) {
  const { tTut } = useLanguage();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    if (getSettings().bgm) {
      setBgmPlaying(true);
    }
  }, [open, index]);

  if (!open) return null;

  const slide = STORY_TUTORIAL_SLIDES[index];
  const isLast = index === STORY_TUTORIAL_SLIDES.length - 1;
  const slideTitle = tTut(slide.titleKey);
  const resolvedFinishLabel = finishLabel ?? tTut('story.defaultFinish');

  const finish = () => {
    markStoryTutorialSeen();
    setIndex(0);
    onComplete();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tTut('story.aria')}
      data-story-tutorial
      className="fixed inset-0 z-[1400] flex h-[100dvh] w-full flex-col bg-black font-pixel text-white select-none"
    >
      {/* Top Progress Bar & Skip Button */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-white/15 bg-black/90 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <Sparkles className="!h-4 !w-4 text-amber-400" />
          <b className="text-xs text-amber-300">
            {tTut('story.prologue', { cur: index + 1, total: STORY_TUTORIAL_SLIDES.length })}
          </b>
        </div>
        <div className="flex items-center gap-1.5">
          {STORY_TUTORIAL_SLIDES.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              aria-label={`STEP ${s.step}`}
              onClick={() => setIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === index ? 'w-6 bg-amber-400' : idx < index ? 'w-2.5 bg-amber-400/60' : 'w-2.5 bg-white/25'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            markStoryTutorialSeen();
            setIndex(0);
            (onSkip ?? onComplete)();
          }}
          className="pixel-btn flex items-center gap-1 border-white/40 bg-zinc-900 py-1 px-2 text-[11px] text-zinc-200 hover:bg-zinc-800"
        >
          <span>{tTut('tut.skipShort')}</span>
          <X className="!h-3.5 !w-3.5" />
        </button>
      </div>

      {/* Main Illustration Area */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-zinc-950 p-2"
        onClick={() => {
          if (!isLast) setIndex(i => i + 1);
        }}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={slide.step}
            src={slide.image}
            alt={slideTitle}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-h-full w-full max-w-2xl rounded border-2 border-amber-500/40 object-contain shadow-[0_0_30px_rgba(0,0,0,0.9)]"
          />
        </AnimatePresence>
      </div>

      {/* Bottom Story Caption Box */}
      <div className="border-t-4 border-amber-500/70 bg-zinc-950/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300 truncate">
              {slideTitle}
            </span>
            <span className="text-[11px] text-zinc-400 shrink-0">
              STEP {slide.step} / {STORY_TUTORIAL_SLIDES.length}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={slide.step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="min-h-[5.25rem] space-y-1.5 rounded border-2 border-zinc-700 bg-zinc-900/90 p-3 text-xs sm:text-sm leading-relaxed text-zinc-100"
            >
              {slide.lineKeys.map((lk, idx) => (
                <p key={idx}>{tTut(lk)}</p>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={index === 0}
              onClick={() => setIndex(i => Math.max(0, i - 1))}
              className="pixel-btn h-11 gap-1 border-zinc-600 bg-zinc-900 px-3 text-xs text-white hover:bg-zinc-800 disabled:opacity-30"
            >
              <ChevronLeft className="!h-4 !w-4" />
              {tTut('tut.prevScene')}
            </Button>

            {!isLast ? (
              <Button
                type="button"
                onClick={() => setIndex(i => i + 1)}
                className="pixel-btn h-11 flex-1 gap-1 bg-amber-500 text-sm font-bold text-black hover:bg-amber-400"
              >
                <span>{tTut('tut.nextStoryCount', { cur: index + 1 })}</span>
                <ChevronRight className="!h-4 !w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={finish}
                className="pixel-btn h-11 flex-1 gap-1.5 bg-gradient-to-r from-amber-400 to-orange-500 text-sm font-extrabold text-black hover:from-amber-300 hover:to-orange-400"
              >
                <Play className="!h-4 !w-4 fill-current" />
                <span>{resolvedFinishLabel}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
