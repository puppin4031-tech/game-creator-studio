import { describe, expect, test } from 'bun:test';
import { createStarterVillage, isFacilityUnlocked, isArtisanUnlocked, isBlueprintResearched } from '../src/lib/survival/village';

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

test('workshop and cauldron need their own constructed facilities; civic hearth stays open', () => {
  const v = createStarterVillage();
  expect(isFacilityUnlocked(v, 'workshop')).toBe(false);
  expect(isFacilityUnlocked(v, 'cuisine')).toBe(false);
  expect(isFacilityUnlocked(v, 'civ_tech')).toBe(true);
  v.buildings.push({ uid: 'w', buildingId: 'build_workshop', x: 0, y: 0, hp: 1, maxHp: 1 });
  expect(isFacilityUnlocked(v, 'workshop')).toBe(true);
  expect(isFacilityUnlocked(v, 'cuisine')).toBe(false);
  v.buildings.push({ uid: 't2', buildingId: 'primitive_tavern', x: 3, y: 0, hp: 1, maxHp: 1 });
  expect(isFacilityUnlocked(v, 'cuisine')).toBe(true);
});

test('first workshop never requires training or research inside the still-locked workshop', () => {
  const v = createStarterVillage();
  expect(isArtisanUnlocked({}, 'build_workshop')).toBe(true);
  expect(isBlueprintResearched(v, 'build_workshop')).toBe(true);
  expect(isFacilityUnlocked(v, 'workshop')).toBe(false);
});
