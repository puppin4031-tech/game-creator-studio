import React from 'react';
import { Pin } from 'lucide-react';
import { useTracker, type PinnedGoal } from '@/contexts/TrackerContext';
import { useLanguage } from '@/i18n/LanguageContext';

interface PinGoalButtonProps {
  goal: PinnedGoal;
  className?: string;
  compact?: boolean;
}

/**
 * Compact carved-wood `[📌 추적]` / `[📌 추적 중]` toggle button placed on
 * Mercenary Recruitment, Era Artifacts/Buildings, Crafting, Altar, and Quest cards.
 */
export const PinGoalButton: React.FC<PinGoalButtonProps> = ({ goal, className = '', compact = false }) => {
  const { isPinned, togglePinGoal } = useTracker();
  const { t } = useLanguage();
  const active = isPinned(goal.id);

  return (
    <button
      type="button"
      onClick={(ev) => {
        ev.stopPropagation();
        togglePinGoal(goal);
      }}
      aria-pressed={active}
      title={active ? t('tracker.unpin') : t('tracker.pin')}
      className={`pixelated inline-flex items-center gap-1 rounded border-2 px-1.5 py-0.5 text-[10px] font-bold transition-all active:translate-y-[1px] whitespace-nowrap ${
        active
          ? 'border-[#2b1d14] bg-amber-400 text-[#2b1d14] shadow-[1px_1px_0_0_#2b1d14]'
          : 'border-[#2b1d14] bg-[#6e4626] text-amber-100 hover:bg-[#8b5a2b] shadow-[1px_1px_0_0_#2b1d14]'
      } ${className}`}
    >
      <Pin className={`h-3 w-3 shrink-0 ${active ? 'fill-current' : ''}`} />
      {!compact && <span className="i18n-micro-label">{active ? t('tracker.pinned') : t('tracker.pin')}</span>}
    </button>
  );
};
