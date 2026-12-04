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
      aria-label="떠돌이 주술사 천막"
      className="fixed inset-0 z-[1100] flex flex-col bg-background font-pixel text-xs"
    >
      {/* Fullscreen Header */}
      <div className="flex items-center justify-between border-b-4 border-foreground bg-card px-3 py-2">
        <div className="flex items-center gap-2">
          <img src={shamanImg} alt="" className="pixelated h-7 w-7 object-contain" />
          <div>
            <b className="text-sm">떠돌이 주술사</b>
            <p className="text-[10px] text-muted-foreground">
              승급 · 생존 과제 · 기운의 메아리
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="주술사 천막 닫기"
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
          alt="떠돌이 주술사"
          className="pixelated h-12 w-12 shrink-0 object-contain drop-shadow self-center"
        />
        <div className="pixel-box flex-1 min-w-0 w-full bg-background/95 p-2.5 text-xs leading-relaxed border border-border shadow-sm">
          <p className="font-bold text-amber-500 text-[10px] mb-0.5 flex items-center gap-1">
            <span>🧙</span>
            <span>떠돌이 주술사</span>
          </p>
          <p className="text-foreground break-keep leading-snug whitespace-normal text-xs sm:text-[13px]">
            {level >= 5 && !languageLearned
              ? '"이제 자네도 말을 좀 배워야 될것같네. 내 특별 과제를 마치면 다른 부족민·생존자들과 대화를 나눌 수 있다네!"'
              : activeQuest
                ? `"${activeQuest.shamanQuote}"`
                : '"나무와 돌의 숨결을 깨우치면 더 단단한 성벽과 날카로운 무기를 빚을 수 있다네."'}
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
            주술사 승급
          </Button>
        )}

      </div>

      {onOpenEraResearch && <div className="px-3 py-2"><Button variant="outline" className="pixel-btn min-h-11 w-full text-xs" onClick={onOpenEraResearch}>유물 연구 · 건물 빌드</Button></div>}
      {/* Mode Tabs */}
      <div className="grid grid-cols-2 gap-1 border-b border-border bg-background px-3 py-2">
        <Button
          type="button"
          size="sm"
          variant={tab === 'quests' ? 'default' : 'outline'}
          onClick={() => setTab('quests')}
          className="pixel-btn h-auto min-h-0 py-1.5 px-2.5 text-xs font-bold whitespace-normal min-h-11"
        >
          생존 · 언어 과제
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === 'journey' ? 'default' : 'outline'}
          onClick={() => setTab('journey')}
          className="pixel-btn h-auto min-h-0 py-1.5 px-2.5 text-xs font-bold whitespace-normal min-h-11"
        >
          문명 · 히든 퀘스트
        </Button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {tab === 'quests' && (
          <div className="space-y-3">
            {/* Level 5 Language Quest Card */}
            <div className="pixel-frame space-y-2 border-primary bg-primary/10 p-3">
              <div className="flex items-center justify-between">
                <b className="text-sm">{LANGUAGE_QUEST.title}</b>
                <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  {languageLearned ? '습득 완료' : level >= 5 ? '진행 가능!' : `현재 Lv.${level} / Lv.5 해금`}
                </span>
              </div>
              <p className="pixel-box bg-background p-2 text-xs">
                🧙 "{LANGUAGE_QUEST.shamanQuote}"
              </p>
              {languageLearned ? (
                <p className="text-[11px] font-bold text-emerald-700">
                  ✓ 이제 말을 할 수 있습니다! 부족민과 대화하고 주변 유저에게 [대화 신청]을 보내 채팅할 수 있습니다.
                </p>
              ) : level < 5 ? (
                <p className="text-[11px] text-muted-foreground">
                  족장 레벨 5가 되면 이 퀘스트를 받아 말을 배울 수 있습니다. (현재는 우우 / 하트 / 전투 의사표시만 가능)
                </p>
              ) : !languageQuestAccepted ? (
                <Button
                  type="button"
                  onClick={() => onAcceptLanguageQuest?.()}
                  className="pixel-btn min-h-10 w-full bg-primary text-xs font-bold text-primary-foreground"
                >
                  🗣️ 주술사에게 '언어 학습' 퀘스트 받기 (생존 목표 등록)
                </Button>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold">{LANGUAGE_QUEST.hint}</p>
                  <Button
                    type="button"
                    disabled={!langProg?.ready}
                    onClick={() => onClaimLanguageQuest?.()}
                    className="pixel-btn min-h-10 w-full bg-primary text-xs font-bold text-primary-foreground"
                  >
                    🗣️ 말문 트이기 완료! (보상 XP +{LANGUAGE_QUEST.rewardXp} · 유저 채팅 해금)
                  </Button>
                </div>
              )}
            </div>

            {/* Current Main Survival Quest Assigned by Shaman */}
            {activeQuest && activeProg && (
              <div className="pixel-frame space-y-2 bg-card p-3">
                <div className="flex items-center justify-between">
                  <b className="text-sm">🧙 현재 부여된 생존 목표: {activeQuest.title}</b>
                  <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold">
                    {activeProg.cur}/{activeProg.max}
                  </span>
                </div>
                <p className="pixel-box bg-background p-2 text-xs">"{activeQuest.shamanQuote}"</p>
                <p className="text-xs font-bold whitespace-normal min-h-11">▶ 목표: {activeQuest.hint}</p>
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
                      📜 이 퀘스트를 생존 목표에 등록하기
                    </Button>
                  )}
                  <Button
                    type="button"
                    disabled={!readyToClaim || !canClaimQuest}
                    onClick={() => onClaimQuest?.()}
                    className="pixel-btn min-h-10 flex-1 text-xs font-bold whitespace-normal min-h-11"
                  >
                    {readyToClaim
                      ? '🧙 주술사에게 완료 보고 · 보상 받기'
                      : `진행 중 (${activeProg.cur}/${activeProg.max})`}
                  </Button>
                  {onOpenObjectives && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onOpenObjectives}
                      className="pixel-btn min-h-10 gap-1 text-xs"
                    >
                      <ListChecks className="!h-4 !w-4" />
                      전체 생존 목표 보기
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
                      📖 초보자 튜토리얼 다시 보기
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
