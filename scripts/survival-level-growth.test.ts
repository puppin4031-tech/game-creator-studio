import { expect, test } from 'bun:test';
import { levelStat, addPermanentStats, awakeningCritical } from '../src/lib/survival/levelGrowth';
import { acceptJourneyQuest, claimJourneyQuest, journeyEvidence, journeyQuestProgress, SHAMAN_JOURNEY_QUESTS, type ShamanJourney } from '../src/lib/survival/shamanHiddenQuests';
import { preferSnapshot } from '../src/lib/survival/saveSelection';
import { payStored } from '../src/lib/survival/abilities';

const fresh = (): ShamanJourney => ({ level: 18, languageLearned: true, crafted: {}, kills: 0, personalHunts: {}, gathered: {}, storage: [{ itemId: 'herb', count: 3 }, { itemId: 'spring_water', count: 1 }, { itemId: 'bone', count: 1 }], backpack: [] });
function accept(s: ShamanJourney, id: string) {
  const records = acceptJourneyQuest(s, id);
  if (!records) throw Error(`Cannot accept ${id}`);
  return { ...s, shamanHiddenQuests: records, journeyBaselines: { ...s.journeyBaselines, [id]: journeyEvidence(s) } };
}
function claim(s: ShamanJourney, id: string) {
  const result = claimJourneyQuest(s, id);
  if (!result) throw Error(`Cannot claim ${id}`);
  return { ...s, shamanHiddenQuests: result.records };
}
test('HP grows linearly 3% from level one and rounds the complete result', () => {
  expect([1, 5, 10, 18, 30].map(lv => levelStat(100, lv))).toEqual([100, 112, 127, 151, 187]);
});
test('attack grows without rounding each level increment to zero', () => {
  expect(levelStat(3, 18)).toBe(5);
  expect(levelStat(15, 18)).toBe(23);
});
test('level 5 requires language completion and actual mixing ingredients', () => {
  expect(acceptJourneyQuest({ ...fresh(), level: 4 }, 'awakening_5')).toBeNull();
  expect(acceptJourneyQuest({ ...fresh(), languageLearned: false }, 'awakening_5')).toBeNull();
  const s = accept(fresh(), 'awakening_5');
  expect(claimJourneyQuest({ ...s, storage: [] }, 'awakening_5')).toBeNull();
  expect(claimJourneyQuest(s, 'awakening_5')?.reward.stats).toEqual({ maxHpBonus: 20, atkBonus: 2 });
});
test('mixing spends storage first and falls back to carried materials', () => {
  const s = { base: { lat: 0, lng: 0, level: 1 as const, placedAt: 0 }, pos: { lat: 0, lng: 0 }, techs: [], level: 5, backpack: [{ itemId: 'herb', count: 3 }], storage: [{ itemId: 'herb', count: 2 }] };
  const paid = payStored(s, [{ itemId: 'herb', count: 3 }]);
  expect(paid?.storage).toEqual([]); expect(paid?.backpack).toEqual([{ itemId: 'herb', count: 2 }]);
});
test('level 10 requires previous awakening and five new personal hunts plus a boss', () => {
  expect(acceptJourneyQuest(fresh(), 'awakening_10')).toBeNull();
  let s = claim(accept(fresh(), 'awakening_5'), 'awakening_5');
  expect(acceptJourneyQuest({ ...s, level: 9 }, 'awakening_10')).toBeNull();
  s = accept({ ...s, personalHunts: { wolf: 50, boss: 2 } }, 'awakening_10');
  expect(claimJourneyQuest({ ...s, kills: 1000 }, 'awakening_10')).toBeNull();
  expect(claimJourneyQuest({ ...s, personalHunts: { wolf: 54, boss: 3 } }, 'awakening_10')).toBeNull();
  expect(claimJourneyQuest({ ...s, personalHunts: { wolf: 55, boss: 2 } }, 'awakening_10')).toBeNull();
  expect(claimJourneyQuest({ ...s, personalHunts: { wolf: 55, boss: 3 } }, 'awakening_10')?.reward.stats).toEqual({ defBonus: 2, carryBonus: 10 });
});
test('level 15 needs five new high minerals and a new mammoth or sabertooth', () => {
  let s = claim(accept(fresh(), 'awakening_5'), 'awakening_5');
  s = accept(s, 'awakening_10');
  s = claim({ ...s, personalHunts: { wolf: 5, boss: 1 }, gathered: { obsidian: 20 } }, 'awakening_10');
  expect(acceptJourneyQuest({ ...s, level: 14 }, 'awakening_15')).toBeNull();
  s = accept(s, 'awakening_15');
  expect(claimJourneyQuest({ ...s, personalHunts: { sabertooth: 1 } }, 'awakening_15')).toBeNull();
  expect(claimJourneyQuest({ ...s, gathered: { obsidian: 25 } }, 'awakening_15')).toBeNull();
  expect(claimJourneyQuest({ ...s, gathered: { obsidian: 25 }, personalHunts: { sabertooth: 1 } }, 'awakening_15')?.reward.stats).toEqual({ maxHpBonus: 40, critBonus: 0.05 });
});
test('every awakening is single use after a JSON reload', () => {
  const s = JSON.parse(JSON.stringify(claim(accept(fresh(), 'awakening_5'), 'awakening_5')));
  expect(claimJourneyQuest(s, 'awakening_5')).toBeNull();
  expect(acceptJourneyQuest(s, 'awakening_5')).toBeNull();
});
test('permanent rewards add without erasing existing tonic stats or critical chance', () => {
  expect(addPermanentStats({ maxHpBonus: 10, critBonus: 0.05 }, { maxHpBonus: 20, atkBonus: 2 })).toEqual({ maxHpBonus: 30, atkBonus: 2, critBonus: 0.05 });
});
test('5% critical bonus uses an exact probability boundary', () => {
  expect(awakeningCritical(20, 0.05, () => 0.0499)).toBe(30);
  expect(awakeningCritical(20, 0.05, () => 0.05)).toBe(20);
  expect(awakeningCritical(20, 0, () => 0)).toBe(20);
});
test('newer research and awakening saves survive spent inventory in every recovery comparison', () => {
  const old = { level: 18, xp: 0, lastTickAt: 100, developedArtifacts: [], shamanHiddenQuests: {}, permanentStats: {} };
  const research = { ...old, lastTickAt: 200, developedArtifacts: ['first_artifact'] };
  const awakened = { ...old, lastTickAt: 200, shamanHiddenQuests: { awakening_5: 'claimed' }, permanentStats: { maxHpBonus: 20, atkBonus: 2 } };
  expect(preferSnapshot(research, old)).toBe(true); expect(preferSnapshot(old, research)).toBe(false);
  expect(preferSnapshot(awakened, old)).toBe(true); expect(preferSnapshot(old, awakened)).toBe(false);
  expect(preferSnapshot({ ...old, lastTickAt: 200 }, old)).toBe(true);
  expect(preferSnapshot(old, { ...old, lastTickAt: 200 })).toBe(false);
});
test('accepted quests retain baseline progress across JSON reload', () => {
  const s = accept(claim(accept(fresh(), 'awakening_5'), 'awakening_5'), 'awakening_10');
  const restored = JSON.parse(JSON.stringify({ ...s, personalHunts: { wolf: 5, boss: 1 } }));
  const q = SHAMAN_JOURNEY_QUESTS.find(q => q.id === 'awakening_10');
  if (!q) throw Error('missing awakening');
  expect(journeyQuestProgress(q, restored).ready).toBe(true);
});