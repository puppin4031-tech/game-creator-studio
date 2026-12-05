/** Linear growth from level one; round the complete value, never each increment. */
export const levelMultiplier = (level: number) => 1 + (Math.max(1, Math.floor(level)) - 1) * 0.03;
export const levelStat = (base: number, level: number) => Math.round(base * levelMultiplier(level));

export interface PermanentStats {
  maxHpBonus?: number;
  atkBonus?: number;
  defBonus?: number;
  carryBonus?: number;
  critBonus?: number;
}

export function addPermanentStats(current: PermanentStats = {}, reward: PermanentStats = {}): PermanentStats {
  const next = { ...current };
  for (const key of Object.keys(reward) as (keyof PermanentStats)[]) next[key] = (current[key] ?? 0) + (reward[key] ?? 0);
  return next;
}

export function awakeningCritical(power: number, bonus = 0, random: () => number = Math.random) {
  return bonus > 0 && random() < Math.min(1, bonus) ? Math.round(power * 1.5) : power;
}