import { Check, Lock, MessageSquare, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getSpeechStageInfo,
  LANGUAGE_QUEST,
  languageQuestProgress,
  QUESTS,
  type QuestState,
} from '@/lib/survival/quests';
import { ITEMS } from '@/lib/survival/items';
import { BASE_ACTIONS } from '@/data/modularSkills';
import shamanImg from '@/assets/survival/npc-shaman.png';
import { useLanguage } from '@/i18n/LanguageContext';

interface Props {
  state: QuestState;
  canClaim: boolean;
  onClaim: () => void;
  languageQuestAccepted?: boolean;
  languageLearned?: boolean;
  onAcceptLanguageQuest?: () => void;
  onClaimLanguageQuest?: () => void;
  shamanQuestAcceptedIndex?: number;
  onAcceptShamanQuest?: () => void;
}

export default function SurvivalObjectives({
  state,
  canClaim,
  onClaim,
  languageQuestAccepted = false,
  languageLearned = false,
  onAcceptLanguageQuest,
  onClaimLanguageQuest,
  shamanQuestAcceptedIndex,
  onAcceptShamanQuest,
}: Props) {
  const { tShaman, tTut, tItem, tContent } = useLanguage();
  const level = state.level ?? 1;
  const activeQuest = QUESTS[state.questIndex] ?? null;
  const langProg = languageQuestProgress(state);
  const speechInfo = getSpeechStageInfo(level, languageLearned);
  const isCurrentAccepted =
    shamanQuestAcceptedIndex === undefined || shamanQuestAcceptedIndex >= state.questIndex;

  return (
    <div className="space-y-3 font-pixel text-xs">
      {/* Wandering Shaman Quest Giver Banner */}
      <div className="pixel-frame space-y-2 bg-accent/15 p-3">
        <div className="flex items-start gap-2.5">
          <img
            src={shamanImg}
            alt={tTut('speaker.shaman')}
            className="pixelated h-14 w-auto shrink-0 border-2 border-foreground bg-card p-1"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <b className="text-sm text-primary">{tShaman('shaman.teachingsTitle')}</b>
              <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold shrink-0">
                {tShaman('shaman.goalProgress', { cur: Math.min(QUESTS.length, state.questIndex + 1), total: QUESTS.length })}
              </span>
            </div>
            <p className="pixel-box bg-background p-2 text-xs leading-relaxed">
              "{activeQuest ? tShaman(`quest.${activeQuest.id}.quote`) : tShaman('shaman.allDoneQuote')}"
            </p>
            {activeQuest && !isCurrentAccepted && onAcceptShamanQuest && (
              <Button
                type="button"
                size="sm"
                onClick={onAcceptShamanQuest}
                className="pixel-btn mt-1 h-auto min-h-0 w-full gap-1 py-1.5 px-2.5 text-xs"
              >
                <Sparkles className="!h-4 !w-4" />
                {tShaman('shaman.acceptNewGoal')}
              </Button>
            )}
          </div>
        </div>

        {/* Language & Speech Status Bar */}
        <div className="flex items-center justify-between border-t border-border pt-2 text-[11px]">
          <span className="flex items-center gap-1">
            <MessageSquare className="!h-3.5 !w-3.5 text-primary" />
            <b>{tShaman('shaman.speechStage')}</b> {speechInfo.stageLabel}
          </span>
          <span className="text-muted-foreground">{tShaman('shaman.speechExample', { sample: speechInfo.samplePhrases[0] })}</span>
        </div>
      </div>

      {/* Special Level 5 Language Learning Quest */}
      <div
        data-language-quest
        className={`pixel-frame space-y-2 p-3 ${
          languageLearned
            ? 'border-emerald-700 bg-emerald-950/15'
            : level >= 5
              ? 'border-primary bg-primary/10'
              : 'bg-card opacity-75'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-base">🗣️</span>
            <b className="text-sm">{tShaman('langQuest.title')}</b>
          </div>
          <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-primary shrink-0">
            {languageLearned ? tShaman('langQuest.learnedBadge') : level >= 5 ? tShaman('langQuest.availableBadge') : tShaman('langQuest.lockedBadge', { lv: level })}
          </span>
        </div>

        <p className="pixel-box bg-background p-2 text-xs italic">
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
        ) : !languageQuestAccepted && onAcceptLanguageQuest ? (
          <Button
            type="button"
            onClick={onAcceptLanguageQuest}
            className="pixel-btn min-h-10 w-full gap-1 bg-primary text-xs font-bold text-primary-foreground"
          >
            <Sparkles className="!h-4 !w-4" />
            {tShaman('langQuest.acceptBtn')}
          </Button>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px]">{tShaman('langQuest.hint')}</p>
            <div className="h-2 overflow-hidden rounded-sm bg-muted">
              <div
                className="h-full bg-primary"
                style={{ width: `${(langProg.cur / langProg.max) * 100}%` }}
              />
            </div>
            <Button
              type="button"
              disabled={!langProg.ready}
              onClick={onClaimLanguageQuest}
              className="pixel-btn min-h-10 w-full bg-primary text-xs font-bold text-primary-foreground"
            >
              {tShaman('langQuest.claimBtn', { xp: LANGUAGE_QUEST.rewardXp })}
            </Button>
          </div>
        )}
      </div>

      {/* Main Shaman Survival Objectives List */}
      <div className="space-y-2.5">
        {QUESTS.map((quest, index) => {
          const completed = index < state.questIndex;
          const active = index === state.questIndex;
          const progress = quest.progress(state);
          const ready = progress.cur >= progress.max;
          return (
            <div
              key={quest.id}
              className={`pixel-box border-b border-border p-2.5 ${
                active
                  ? 'border-primary bg-card'
                  : completed
                    ? 'bg-card/60'
                    : 'bg-background/50 text-muted-foreground'
              }`}
            >
              <div className="flex items-center gap-2 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-foreground bg-background text-xs font-bold">
                  {completed ? (
                    <Check className="h-4 w-4 text-primary" />
                  ) : active ? (
                    '🧙'
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                </span>
                <b className="flex-1">
                  {tShaman('shaman.questPrefix', { num: index + 1, title: tShaman(`quest.${quest.id}.title`) })}
                </b>
                <span className="text-xs font-bold shrink-0">
                  {completed ? tShaman('shaman.done') : `${progress.cur}/${progress.max}`}
                </span>
              </div>
              {active && (
                <div className="mt-2 space-y-2 text-xs">
                  <p className="text-muted-foreground">🧙 "{tShaman(`quest.${quest.id}.quote`)}"</p>
                  <p className="font-bold text-foreground">{tShaman('shaman.goalPrefix', { hint: tShaman(`quest.${quest.id}.hint`) })}</p>
                  <div className="h-2 overflow-hidden rounded-sm bg-muted">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${(progress.cur / progress.max) * 100}%` }}
                    />
                  </div>
                  <p className="text-muted-foreground">
                    {tShaman('shaman.rewardXp', { xp: quest.reward.xp })}
                    {quest.reward.stacks
                      .map(stack => ` · ${tItem(stack.itemId, ITEMS[stack.itemId]?.name ?? stack.itemId)} ×${stack.count}`)
                      .join('')}
                    {quest.reward.unlockSkillId && BASE_ACTIONS[quest.reward.unlockSkillId] && (
                      <span className="ml-1.5 inline-flex items-center rounded bg-amber-500/20 border border-amber-500/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-500">
                        {tShaman('shaman.unlockSkill', {
                          icon: BASE_ACTIONS[quest.reward.unlockSkillId].icon,
                          name: tContent(`baseAction.${quest.reward.unlockSkillId}.name`),
                        })}
                      </span>
                    )}
                  </p>
                  <Button
                    className="pixel-btn min-h-10 w-full text-xs"
                    disabled={!ready || !canClaim}
                    onClick={onClaim}
                  >
                    {ready && !canClaim
                      ? tShaman('shaman.returnToClaim')
                      : tShaman('shaman.claimReward')}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
