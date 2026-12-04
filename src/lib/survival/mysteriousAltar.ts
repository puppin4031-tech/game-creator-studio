import type { ElectricGadgetId, MysteriousRelicId } from '@/data/mysteriousTechItems';
import type { Stack } from './types';

export const ALTAR_ENGINEERING_REQUIRED = 120;
export const MAX_ELECTRIC_CHARGE = 100;
export const WALK_CHARGE_PER_100M = 5;
export const SHOCK_COST = 5;
export const SHOCK_STUN_MS = 2000;
export const SHIELD_COST = 8;
export const SHIELD_ABSORB = 0.7;
export const SEARCHLIGHT_COST_PER_MIN = 1;
export const CRANK_CHARGE = 3;
export const CRANK_COOLDOWN_MS = 20_000;
export const POUCH_CARRY_KG = 120;
export const POUCH_WEIGHT_MULT = 0.7;
export const MUSKET_DAMAGE = 90;
export const DETECTOR_RADIUS_M = 150;

export interface ElectricState {
  mysteriousAltarUnlocked?: boolean;
  mysteriousAltarBuilt?: boolean;
  electricCharge?: number;
  maxElectricCharge?: number;
  activeElectricGadgets?: ElectricGadgetId[];
  mysteriousRelics?: MysteriousRelicId[];
  electricWalkAccM?: number;
  musketArmed?: boolean;
}

export function fragmentCount(stacks: Stack[][]): number {
  return stacks.flat().reduce((n, s) => n + (s.itemId === 'unknown_artifact_fragment' ? s.count : 0), 0);
}

/** Hidden quest appears only with engineering >= 120 AND at least one fragment owned. */
export function shouldUnlockAltar(engineering: number, fragments: number): boolean {
  return engineering >= ALTAR_ENGINEERING_REQUIRED && fragments >= 1;
}

/** Low drop chance for the fragment by source. */
export function fragmentDropChance(source: { kind: 'node'; type: string } | { kind: 'boss' } | { kind: 'expedition'; distanceM: number }): number {
  if (source.kind === 'boss') return 0.25;
  if (source.kind === 'expedition') return source.distanceM >= 1000 ? 0.15 : 0;
  const t = source.type.toLowerCase();
  return t.includes('magnetite') || t.includes('iron') ? 0.04 : 0;
}

export const clampCharge = (v: number, max = MAX_ELECTRIC_CHARGE) => Math.max(0, Math.min(max, Math.round(v)));

/** Kinetic dynamo: +5⚡ per full 100m walked; returns new charge and leftover meters. */
export function walkCharge(charge: number, accM: number, stepM: number, max = MAX_ELECTRIC_CHARGE) {
  const total = accM + Math.max(0, stepM);
  const cycles = Math.floor(total / 100);
  return { charge: clampCharge(charge + cycles * WALK_CHARGE_PER_100M, max), accM: total - cycles * 100 };
}

/** Spend charge; null when not enough (gear falls back to physical stats). */
export function spendCharge(charge: number, cost: number): number | null {
  return charge >= cost ? charge - cost : null;
}

/** Shock baton bonus: +50% of power (min 8). */
export function shockBonus(power: number): number {
  return Math.max(8, Math.round(power * 0.5));
}

/** Heavy hit = at least 10 damage or 15% of max HP. */
export function isHeavyHit(dmg: number, maxHp: number): boolean {
  return dmg >= 10 || dmg >= maxHp * 0.15;
}

export function shieldAbsorb(dmg: number): number {
  return Math.round(dmg * (1 - SHIELD_ABSORB));
}

/** Pouch passive: +120kg and 30% lighter load, expressed as effective capacity. */
export function pouchCapacity(capacity: number, hasPouch: boolean): number {
  return hasPouch ? Math.round((capacity + POUCH_CARRY_KG) / POUCH_WEIGHT_MULT) : capacity;
}
