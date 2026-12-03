import { useMemo } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SHAMAN_SKILL_DEFS, shamanSkillLevel, type ShamanSkillId, type ShamanSkillMap } from '@/lib/survival/village';
import { ITEMS } from '@/lib/survival/items';
import { addStacks, hasAll } from '@/lib/survival/inventory';
import type { Stack } from '@/lib/survival/types';
const fmtCost = (cost: Stack[]) => cost.map(c => `${ITEMS[c.itemId]?.name ?? c.itemId} ${c.count}`).join(' · ');
export default function CraftTrainingPanel({ shamanSkills, storage, backpack, onTrainSkill, group }: {
 shamanSkills?: ShamanSkillMap; storage: Stack[]; backpack: Stack[]; onTrainSkill: (id: ShamanSkillId) => boolean; group: 'craft' | 'artisan';
}) {
 const owned = useMemo(() => addStacks(storage, backpack), [storage, backpack]);
  const renderSkillCard = (def: (typeof SHAMAN_SKILL_DEFS)[number]) => {
    const lv = shamanSkillLevel(shamanSkills, def.id);
    const isMax = lv >= def.maxLevel;
    const nextLv = lv + 1;
    const cost = isMax ? null : def.costForLevel(nextLv);
    const canAfford = cost ? hasAll(owned, cost) : false;

    return (
      <div
        key={def.id}
        data-shaman-skill={def.id}
        data-skill-level={lv}
        className="pixel-frame space-y-2 bg-card p-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center border-2 border-foreground bg-background text-lg">
              {def.icon}
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <b className="text-sm">{def.name}</b>
                <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  Lv.{lv} / {def.maxLevel}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">{def.desc}</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={isMax || !canAfford}
            onClick={() => onTrainSkill(def.id)}
            className="pixel-btn h-auto min-h-0 shrink-0 gap-1 py-1.5 px-2.5 text-xs"
          >
            <Sparkles className="!h-4 !w-4" />
            {isMax ? '수련 완성' : `Lv.${nextLv} 수련`}
          </Button>
        </div>

        {/* Step Nodes Tree Bar */}
        <div className="flex items-center gap-1">
          {Array.from({ length: def.maxLevel }, (_, idx) => {
            const stepLv = idx + 1;
            const unlocked = lv >= stepLv;
            const currentNext = stepLv === nextLv;
            return (
              <div
                key={stepLv}
                className={`flex flex-1 items-center justify-center gap-0.5 border py-1 text-[10px] font-bold ${
                  unlocked
                    ? 'border-primary bg-primary text-primary-foreground'
                    : currentNext
                      ? 'border-accent bg-accent/20 text-foreground'
                      : 'border-border bg-background text-muted-foreground opacity-60'
                }`}
              >
                {unlocked && <Check className="!h-3 !w-3" />}
                Lv.{stepLv}
              </div>
            );
          })}
        </div>

        {/* Unlocks per tier */}
        <ul className="space-y-0.5 border-l-2 border-primary pl-2 text-[11px]">
          {def.unlocksSummary.map((line, idx) => {
            const unlocked = lv >= idx + 1;
            return (
              <li
                key={idx}
                className={unlocked ? 'font-bold text-primary' : 'text-muted-foreground'}
              >
                {unlocked ? '✓ ' : '· '}
                {line}
              </li>
            );
          })}
        </ul>

        {!isMax && cost && (
          <div className="flex items-center justify-between border-t border-border pt-1.5 text-[11px]">
            <span>
              공양 재료: <b className={canAfford ? 'text-foreground' : 'text-destructive'}>{fmtCost(cost)}</b>
            </span>
            <span className="text-[10px] text-muted-foreground">창고·배낭 합산 차감</span>
          </div>
        )}
      </div>
    );
  };

 return <details className="border-b border-border pb-3 text-foreground"><summary className="cursor-pointer min-h-11 flex items-center font-bold">{group === 'artisan' ? '장인 수련' : '원시 제작술 수련'}</summary><div className="space-y-2 pt-2">{SHAMAN_SKILL_DEFS.filter(s => s.group === group).map(renderSkillCard)}</div></details>;
}
