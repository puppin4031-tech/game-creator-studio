import { describe, it, expect } from 'vitest';
import { unlockedHiddenQuestIds, nextEnergyMilestone } from '../src/data/subEnergyHiddenQuests';

describe('sub-energy hidden quests', () => {
  it('opens a quest only at its threshold', () => {
    expect(unlockedHiddenQuestIds({ machinery: 79, wind: 59 })).toEqual([]);
    expect(unlockedHiddenQuestIds({ machinery: 80, wind: 60 }).sort()).toEqual(['hq_machinery', 'hq_wind']);
  });
  it('milestones: 30 for fusion, then the hidden threshold, then none', () => {
    expect(nextEnergyMilestone('fire', 10)).toBe(30);
    expect(nextEnergyMilestone('fire', 45)).toBe(80);
    expect(nextEnergyMilestone('fire', 120)).toBeNull();
  });
});
