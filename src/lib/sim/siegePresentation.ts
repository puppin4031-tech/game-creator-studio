import type { SimEnemy } from './state';

/** Transient visual metadata only; never changes collision, position or damage. */
export interface SiegeImpact {
  buildingUid: string;
  x: number;
  y: number;
  startedAt: number;
  destroyed: boolean;
}

export function recordSiegeImpact(enemy: SimEnemy, target: { uid: string; x: number; y: number }, afterHp: number, now: number): void {
  enemy.siegeImpact = { buildingUid: target.uid, x: target.x + 0.5, y: target.y + 0.5, startedAt: now, destroyed: afterHp <= 0 };
}

export function siegeImpactProgress(impact: SiegeImpact | undefined, now: number): number | null {
  if (!impact) return null;
  const progress = (now - impact.startedAt) / (impact.destroyed ? 900 : 450);
  return progress >= 0 && progress < 1 ? progress : null;
}