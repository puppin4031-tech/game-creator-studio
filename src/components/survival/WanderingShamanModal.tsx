import ShamanJourneyPanel from './ShamanJourneyPanel';
import type { ShamanJourney } from '@/lib/survival/shamanHiddenQuests';
import { useState } from 'react';
import { ListChecks, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  currentQuest,
  LANGUAGE_QUEST,
  languageQuestProgress,
  questReady,
  type QuestState,
} from '@/lib/survival/quests';
import shamanImg from '@/assets/survival/npc-shaman.png';
import { useLanguage } from '@/i18n/LanguageContext';

interface Props {
  onOpenEraResearch?: () => void;
  open: boolean;
  journey: ShamanJourney;
  onAcceptJourney?: (id: string) => boolean;
  onClaimJourney?: (id: string) => boolean;
  onClose: () => void;
  onOpenShamanQuest?: () => void;
  questState?: QuestState;
  canClaimQuest?: boolean;
  onClaimQuest?: () => void;
  shamanQuestAcceptedIndex?: number;
  onAcceptShamanQuest?: () => void;
  languageQuestAccepted?: boolean;
  languageLearned?: boolean;
  onAcceptLanguageQuest?: () => void;
  onClaimLanguageQuest?: () => void;
  onOpenObjectives?: () => void;
  onReplayTutorial?: () => void;
}

export default function WanderingShamanModal({
  onOpenEraResearch, open, journey, onAcceptJourney, onClaimJourney,
  onClose,
  onOpenShamanQuest,
  questState,
  canClaimQuest,
  onClaimQuest,
  shamanQuestAcceptedIndex,
  onAcceptShamanQuest,
  languageQuestAccepted = false,
  languageLearned = false,
  onAcceptLanguageQuest,
  onClaimLanguageQuest,
  onOpenObjectives,
  onReplayTutorial,
}: Props) {
  const { tShaman, tTut } = useLanguage();
  const [tab, setTab] = useState<'quests' | 'journey'>('quests');

  if (!open) return null;

  const activeQuest = questState ? currentQuest(questState) : null;
  const activeProg = activeQuest && questState ? activeQuest.progress(questState) : null;
  const readyToClaim = questState ? questReady(questState) : false;
  const level = questState?.level ?? 1;
  const langProg = questState ? languageQuestProgress(questState) : null;
  const isCurrentQuestAccepted =
    questState &&
    (shamanQuestAcceptedIndex === undefined || shamanQuestAcceptedIndex >= questState.questIndex);


  return (
    <div
      role="dialog"
      aria-label={tShaman('shaman.tentAria')}
      className="fixed inset-0 z-[1100] flex flex-col bg-background font-pixel text-xs"
    >
      {/* Fullscreen Header */}
      <div className="flex items-center justify-between border-b-4 border-foreground bg-card px-3 py-2">
        <div className="flex items-center gap-2">
          <img src={shamanImg} alt="" className="pixelated h-7 w-7 object-contain" />
          <div>
            <b className="text-sm">{tTut('speaker.shaman')}</b>
            <p className="text-[10px] text-muted-foreground">
              {tShaman('shaman.subtitle')}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label={tShaman('shaman.closeAria')}
          onClick={onClose}
          className="pixel-btn flex items-center justify-center bg-card py-1.5 px-2.5 text-xs"
        >
          <X className="!h-4 !w-4" />
        </button>
      </div>

      {/* Shaman Dialogue Card - guaranteed full width & no horizontal squeezing */}
      <div className="flex items-start sm:items-center gap-3 border-b border-border bg-accent/15 px-3 py-2.5 w-full">
        <img
          src={shamanImg}
          alt={tTut('speaker.shaman')}
          className="pixelated h-12 w-12 shrink-0 object-contain drop-shadow self-center"
        />
        <div className="pixel-box flex-1 min-w-0 w-full bg-background/95 p-2.5 text-xs leading-relaxed border border-border shadow-sm">
          <p className="font-bold text-amber-500 text-[10px] mb-0.5 flex items-center gap-1">
            <span>🧙</span>
            <span>{tTut('speaker.shaman')}</span>
          </p>
          <p className="text-foreground break-keep leading-snug whitespace-normal text-xs sm:text-[13px]">
            {level >= 5 && !languageLearned
              ? tShaman('shaman.lv5Quote')
              : activeQuest
                ? `"${tShaman(`quest.${activeQuest.id}.quote`)}"`
                : tShaman('shaman.defaultQuote')}
          </p>
        </div>
      </div>

      {/* Shaman Quick Action Shortcuts Row */}
      <div className="flex gap-1.5 border-b-2 border-border bg-card/60 px-3 py-2">
        {onOpenShamanQuest && (
          <Button
            type="button"
            size="sm"
            onClick={onOpenShamanQuest}
            className="pixel-btn min-h-11 h-auto w-full bg-primary hover:bg-primary/90 text-primary-foreground py-1.5 px-1.5 text-[11px] sm:text-xs font-bold whitespace-normal leading-tight shadow-sm"
          >
            {tShaman('shaman.promoteBtn')}
          </Button>
        )}

      </div>

      {onOpenEraResearch && <div className="px-3 py-2"><Button variant="outline" className="pixel-btn min-h-11 w-full text-xs" onClick={onOpenEraResearch}>{tShaman('shaman.eraResearchBtn')}</Button></div>}
      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-1 border-b border-border bg-background px-3 py-2">
        <Button
          type="button"
          size="sm"
          variant={tab === 'quests' ? 'default' : 'outline'}
          onClick={() => setTab('quests')}
          className="pixel-btn h-auto min-h-0 py-1.5 px-2.5 text-xs font-bold whitespace-normal min-h-11"
        >
          {tShaman('shaman.tabQuests')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === 'journey' ? 'default' : 'outline'}
          onClick={() => setTab('journey')}
          className="pixel-btn h-auto min-h-0 py-1.5 px-2.5 text-xs font-bold whitespace-normal min-h-11"
        >
          {tShaman('shaman.tabJourney')}
        </Button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {tab === 'quests' && (
          <div className="space-y-3">
            {/* Level 5 Language Quest Card */}
            <div className="pixel-frame space-y-2 border-primary bg-primary/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <b className="text-sm">{tShaman('langQuest.title')}</b>
                <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-primary shrink-0">
                  {languageLearned ? tShaman('langQuest.learnedBadge') : level >= 5 ? tShaman('langQuest.availableBadge') : tShaman('langQuest.lockedBadge', { lv: level })}
                </span>
              </div>
              <p className="pixel-box bg-background p-2 text-xs">
                🧙 "{tShaman('langQuest.quote')}"
              </p>
              {languageLearned ? (
                <p className="text-[11px] font-bold text-emerald-700">
                  {tShaman('langQuest.learnedDesc')}
                </p>
              ) : level < 5 ? (
                <p className="text-[11px] text-muted-foreground">
                  {tShaman('langQuest.lockedDesc')}
                </p>
              ) : !languageQuestAccepted ? (
                <Button
                  type="button"
                  onClick={() => onAcceptLanguageQuest?.()}
                  className="pixel-btn min-h-10 w-full bg-primary text-xs font-bold text-primary-foreground"
                >
                  {tShaman('langQuest.acceptBtn')}
                </Button>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold">{tShaman('langQuest.hint')}</p>
                  <Button
                    type="button"
                    disabled={!langProg?.ready}
                    onClick={() => onClaimLanguageQuest?.()}
                    className="pixel-btn min-h-10 w-full bg-primary text-xs font-bold text-primary-foreground"
                  >
                    {tShaman('langQuest.claimBtn', { xp: LANGUAGE_QUEST.rewardXp })}
                  </Button>
                </div>
              )}
            </div>

            {/* Current Main Survival Quest Assigned by Shaman */}
            {activeQuest && activeProg && (
              <div className="pixel-frame space-y-2 bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <b className="text-sm">{tShaman('shaman.currentGoalTitle', { title: tShaman(`quest.${activeQuest.id}.title`) })}</b>
                  <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold shrink-0">
                    {activeProg.cur}/{activeProg.max}
                  </span>
                </div>
                <p className="pixel-box bg-background p-2 text-xs">"{tShaman(`quest.${activeQuest.id}.quote`)}"</p>
                <p className="text-xs font-bold whitespace-normal min-h-11">{tShaman('shaman.goalPrefix', { hint: tShaman(`quest.${activeQuest.id}.hint`) })}</p>
                <div className="h-2 overflow-hidden rounded-sm bg-muted">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${(activeProg.cur / activeProg.max) * 100}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {!isCurrentQuestAccepted && onAcceptShamanQuest && (
                    <Button
                      type="button"
                      onClick={onAcceptShamanQuest}
                      className="pixel-btn min-h-10 flex-1 bg-primary text-xs font-bold text-primary-foreground"
                    >
                      {tShaman('shaman.registerQuest')}
                    </Button>
                  )}
                  <Button
                    type="button"
                    disabled={!readyToClaim || !canClaimQuest}
                    onClick={() => onClaimQuest?.()}
                    className="pixel-btn min-h-10 flex-1 text-xs font-bold whitespace-normal min-h-11"
                  >
                    {readyToClaim
                      ? tShaman('shaman.claimReward')
                      : tShaman('shaman.inProgress', { cur: activeProg.cur, max: activeProg.max })}
                  </Button>
                  {onOpenObjectives && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onOpenObjectives}
                      className="pixel-btn min-h-10 gap-1 text-xs"
                    >
                      <ListChecks className="!h-4 !w-4" />
                      {tShaman('shaman.viewAllGoals')}
                    </Button>
                  )}
                  {onReplayTutorial && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        onClose();
                        onReplayTutorial();
                      }}
                      className="pixel-btn min-h-10 gap-1 text-xs text-amber-500 hover:text-amber-400"
                    >
                      {tShaman('shaman.replayTutorial')}
                    </Button>
                  )}
                </div>
              </div>
            )}


          </div>
        )}

        {tab === 'journey' && <ShamanJourneyPanel journey={journey} onAccept={onAcceptJourney} onClaim={onClaimJourney} />}

      </div>
    </div>
  );
}
