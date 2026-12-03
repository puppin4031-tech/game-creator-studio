import { describe, expect, test } from 'bun:test';
import { defaultAffinityState } from '../src/data/affinitySystem';
import { createStarterVillage } from '../src/lib/survival/village';
import { acceptJourneyQuest, claimJourneyQuest, journeyQuestProgress, SHAMAN_JOURNEY_QUESTS, type ShamanJourney } from '../src/lib/survival/shamanHiddenQuests';
const fresh = (): ShamanJourney => ({ village: createStarterVillage(), crafted: {}, kills: 0, affinityState: defaultAffinityState(), civilizationTechs: ['tech_fire_gathering'] });
const quest = (id: string) => { const q = SHAMAN_JOURNEY_QUESTS.find(q => q.id === id); if (!q) throw Error(id); return q; };
describe('shaman civilization and hidden journeys', () => {
 test('nature clue stays hidden below 20, appears at 20 only with researched fire', () => {
  const s = fresh(); if (!s.affinityState) throw Error('missing affinity');
  s.affinityState.totals.nature = 19; expect(journeyQuestProgress(quest('nature_echo'), s).discovered).toBe(false);
  s.affinityState.totals.nature = 20; expect(journeyQuestProgress(quest('nature_echo'), s).discovered).toBe(true);
  s.civilizationTechs = []; expect(acceptJourneyQuest(s, 'nature_echo')).toBeNull();
 });
 test('nature completion requires acceptance, 60 energy and an actual cooked meal', () => {
  const s = fresh(); if (!s.affinityState) throw Error('missing affinity');
  s.affinityState.totals.nature = 60; s.crafted.cooked_meat = 1;
  expect(claimJourneyQuest(s, 'nature_echo')).toBeNull();
  s.shamanHiddenQuests = acceptJourneyQuest(s, 'nature_echo') ?? undefined;
  s.affinityState.totals.nature = 59; expect(claimJourneyQuest(s, 'nature_echo')).toBeNull();
  s.affinityState.totals.nature = 60; s.crafted.cooked_meat = 0; expect(claimJourneyQuest(s, 'nature_echo')).toBeNull();
  s.crafted.cooked_meat = 1; expect(claimJourneyQuest(s, 'nature_echo')?.reward.xp).toBe(80);
 });
 test('rewards cannot be claimed twice or accepted after completion', () => {
  const s = fresh(); if (!s.affinityState) throw Error('missing affinity');
  s.affinityState.totals.nature = 60; s.crafted.cooked_meat = 1;
  s.shamanHiddenQuests = acceptJourneyQuest(s, 'nature_echo') ?? undefined;
  const result = claimJourneyQuest(s, 'nature_echo'); if (!result) throw Error('expected reward');
  s.shamanHiddenQuests = JSON.parse(JSON.stringify(result.records));
  expect(claimJourneyQuest(s, 'nature_echo')).toBeNull(); expect(acceptJourneyQuest(s, 'nature_echo')).toBeNull();
 });
 test('civilization quest needs research and completed workshop; next quest waits for report', () => {
  const s = fresh(); expect(acceptJourneyQuest(s, 'settlement')).toBeNull();
  s.civilizationTechs?.push('tech_stone_knapping', 'tech_pottery_hunting');
  s.shamanHiddenQuests = acceptJourneyQuest(s, 'settlement') ?? undefined;
  expect(claimJourneyQuest(s, 'settlement')).toBeNull(); expect(acceptJourneyQuest(s, 'shared_meal')).toBeNull();
  s.village?.buildings.push({ uid: 'test', buildingId: 'build_workshop', x: 0, y: 0, hp: 700, maxHp: 700 });
  const result = claimJourneyQuest(s, 'settlement'); expect(result?.reward.xp).toBe(60);
  s.shamanHiddenQuests = result?.records; expect(acceptJourneyQuest(s, 'shared_meal')?.shared_meal).toBe('accepted');
 });
 test('all four affinity paths have independent discovery gates', () => {
  const s = fresh(); if (!s.affinityState) throw Error('missing affinity');
  s.civilizationTechs = ['tech_fire_gathering','tech_stone_knapping','tech_pottery_hunting','tech_megalith_architecture'];
  for (const q of SHAMAN_JOURNEY_QUESTS.filter(q => q.affinity)) {
   expect(journeyQuestProgress(q, s).discovered).toBe(false);
   if (!q.affinity) throw Error('missing affinity'); s.affinityState.totals[q.affinity] = 20;
   expect(journeyQuestProgress(q, s).discovered).toBe(true); s.affinityState.totals[q.affinity] = 0;
  }
 });
 test('unknown quest never grants a reward', () => { expect(acceptJourneyQuest(fresh(), 'fake')).toBeNull(); expect(claimJourneyQuest(fresh(),'fake')).toBeNull(); });
});
