import { describe, expect, test } from 'bun:test';
import { createStarterVillage, isFacilityUnlocked } from '../src/lib/survival/village';

describe('facility unlock by construction', () => {
  test('new base starts with only shaman, tribal hall and campfire', () => {
    const v = createStarterVillage();
    expect(v.buildings.map(b => b.buildingId).sort()).toEqual(['campfire', 'tribal_hall', 'wandering_shaman']);
  });
  test('tavern, smokehouse, armory and altar are locked at start; shaman and hall open', () => {
    const v = createStarterVillage();
    for (const f of ['tavern', 'smokehouse', 'armory', 'altar']) expect(isFacilityUnlocked(v, f)).toBe(false);
    for (const f of ['shaman', 'tribal_hall']) expect(isFacilityUnlocked(v, f)).toBe(true);
  });
  test('building a tavern unlocks only the tavern', () => {
    const v = createStarterVillage();
    v.buildings.push({ uid: 't', buildingId: 'primitive_tavern', x: 0, y: 0, hp: 1, maxHp: 1 } as never);
    expect(isFacilityUnlocked(v, 'tavern')).toBe(true);
    expect(isFacilityUnlocked(v, 'smokehouse')).toBe(false);
  });
  test('stored altar keeps altar access', () => {
    expect(isFacilityUnlocked(createStarterVillage(), 'altar', true)).toBe(true);
  });
});
