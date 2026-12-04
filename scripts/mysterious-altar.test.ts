import { describe, expect, it } from 'bun:test';
import { shouldUnlockAltar, walkCharge, spendCharge, shieldAbsorb, pouchCapacity, fragmentDropChance, isHeavyHit } from '../src/lib/survival/mysteriousAltar';

describe('mysterious altar rules', () => {
  it('unlocks only with engineering >= 120 and a fragment', () => {
    expect(shouldUnlockAltar(120, 1)).toBe(true);
    expect(shouldUnlockAltar(119, 5)).toBe(false);
    expect(shouldUnlockAltar(300, 0)).toBe(false);
  });
  it('charges +5 per 100m walked, capped at 100', () => {
    expect(walkCharge(0, 60, 250)).toEqual({ charge: 15, accM: 10 });
    expect(walkCharge(98, 0, 100).charge).toBe(100);
  });
  it('refuses spending when charge is short', () => {
    expect(spendCharge(4, 5)).toBeNull();
    expect(spendCharge(8, 8)).toBe(0);
  });
  it('shield absorbs 70% of heavy hits', () => {
    expect(shieldAbsorb(20)).toBe(6);
    expect(isHeavyHit(10, 200)).toBe(true);
    expect(isHeavyHit(5, 100)).toBe(false);
  });
  it('pouch adds 120kg and cuts load weight by 30%', () => {
    expect(pouchCapacity(30, true)).toBe(214);
    expect(pouchCapacity(30, false)).toBe(30);
  });
  it('fragment drops from magnetite, bosses and long expeditions only', () => {
    expect(fragmentDropChance({ kind: 'node', type: 'magnetite_vein' })).toBe(0.04);
    expect(fragmentDropChance({ kind: 'node', type: 'oak' })).toBe(0);
    expect(fragmentDropChance({ kind: 'boss' })).toBe(0.25);
    expect(fragmentDropChance({ kind: 'expedition', distanceM: 500 })).toBe(0);
  });
});
