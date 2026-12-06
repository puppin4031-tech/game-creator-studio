import type { AffinityId, AffinityState } from '@/data/affinitySystem';
import type { VillageState, VillageBuildingId } from './village';
import type { Stack } from './types';
import { addStacks, hasAll } from './inventory';
import type { PermanentStats } from './levelGrowth';

export interface JourneyEvidence { hunts: Record<string, number>; minerals: number }
export const journeyEvidence = (s: ShamanJourney): JourneyEvidence => ({ hunts: { ...s.personalHunts }, minerals: ['obsidian', 'jade', 'magnetite', 'copper_ore'].reduce((n, id) => n + (s.gathered?.[id] ?? 0), 0) });

export type ShamanQuestRecord = Record<string, 'accepted' | 'claimed'>;
export interface ShamanJourney {
  level?: number;
  languageLearned?: boolean;
  personalHunts?: Record<string, number>;
  gathered?: Record<string, number>;
  backpack?: Stack[];
  storage?: Stack[];
  journeyBaselines?: Record<string, JourneyEvidence>;
  civilizationTechs?: string[];
  affinityState?: AffinityState;
  village?: VillageState;
  crafted: Record<string, number>;
  kills: number;
  shamanHiddenQuests?: ShamanQuestRecord;
}
export interface JourneyQuest {
  id: string;
  title: string;
  quote: string;
  tech?: string;
  minLevel?: number;
  language?: boolean;
  cost?: Stack[];
  huntCount?: number;
  bossCount?: number;
  giantCount?: number;
  mineralCount?: number;
  previous?: string;
  affinity?: AffinityId;
  building?: VillageBuildingId;
  craft?: string;
  kills?: number;
  reward: { xp: number; stacks: Stack[]; stats?: PermanentStats };
}
export const SHAMAN_JOURNEY_QUESTS: JourneyQuest[] = [
  { id: 'awakening_5', title: '첫 번째 각성: 야생의 증명', quote: '말을 되찾았다면, 약초에 생명의 기운을 담아 몸을 깨워 보게.', minLevel: 5, language: true, cost: [{ itemId: 'herb', count: 3 }, { itemId: 'spring_water', count: 1 }, { itemId: 'bone', count: 1 }], reward: { xp: 0, stacks: [], stats: { maxHpBonus: 20, atkBonus: 2 } } },
  { id: 'awakening_10', title: '두 번째 각성: 맹수의 지배자', quote: '과제를 받은 뒤 맹수 다섯과 우두머리를 직접 제압해 보게.', minLevel: 10, previous: 'awakening_5', huntCount: 5, bossCount: 1, reward: { xp: 0, stacks: [], stats: { defBonus: 2, carryBonus: 10 } } },
  { id: 'awakening_15', title: '세 번째 각성: 고대의 거인', quote: '과제를 받은 뒤 상위 광물 다섯을 모으고 매머드나 검치호를 직접 제압해 보게.', minLevel: 15, previous: 'awakening_10', mineralCount: 5, giantCount: 1, reward: { xp: 0, stacks: [], stats: { maxHpBonus: 40, critBonus: 0.05 } } },
  { id: 'settlement', title: '불씨에서 마을로', quote: '불을 다스렸다면, 이제 함께 살아갈 터전을 빚어 보게.', tech: 'tech_stone_knapping', building: 'build_workshop', reward: { xp: 60, stacks: [{ itemId: 'log', count: 5 }] } },
  { id: 'shared_meal', title: '함께 나누는 한 끼', quote: '그릇과 사냥만으로는 부족하지. 주막에서 따뜻한 음식을 나누어 보게.', tech: 'tech_pottery_hunting', previous: 'settlement', building: 'primitive_tavern', craft: 'bone_stew', reward: { xp: 90, stacks: [{ itemId: 'clay', count: 5 }] } },
  { id: 'sacred_stone', title: '돌에 새긴 믿음', quote: '거대한 돌에 자네 부족의 뜻을 새기면, 문명에도 뿌리가 생길 걸세.', tech: 'tech_megalith_architecture', previous: 'shared_meal', building: 'ancient_altar', reward: { xp: 120, stacks: [{ itemId: 'quartz', count: 3 }] } },
  { id: 'bronze_foundation', title: '청동으로 잇는 문명', quote: '돌과 불을 다스린 부족이 금속을 섞기 시작했군. 제련로에서 새로운 시대의 기반을 다져 보게.', tech: 'tech_bronze_alloying', previous: 'sacred_stone', building: 'stone_smeltery', reward: { xp: 150, stacks: [{ itemId: 'flint', count: 8 }] } },
  { id: 'nature_echo', title: '불꽃 속 자연의 숨결', quote: '자네의 불씨에서 숲의 숨결이 느껴지는군. 자연의 기운을 모아 음식을 빚어 보게.', tech: 'tech_fire_gathering', affinity: 'nature', craft: 'cooked_meat', reward: { xp: 80, stacks: [{ itemId: 'herb', count: 3 }] } },
  { id: 'metal_echo', title: '금속이 들려주는 목소리', quote: '돌을 다듬는 손끝에 공학의 기운이 깃들었군. 제련로를 세워 그 목소리에 답해 보게.', tech: 'tech_stone_knapping', affinity: 'engineering', building: 'stone_smeltery', reward: { xp: 100, stacks: [{ itemId: 'obsidian', count: 2 }] } },
  { id: 'soul_echo', title: '사라진 생명의 메아리', quote: '사냥의 끝에서 영혼의 기운이 울리는군. 생명의 무게를 기억하는 사냥꾼이 되어 보게.', tech: 'tech_pottery_hunting', affinity: 'death', kills: 10, reward: { xp: 100, stacks: [{ itemId: 'bone', count: 5 }] } },
  { id: 'sacred_echo', title: '돌탑에 머무는 축복', quote: '자네에게서 조화로운 빛이 느껴진다네. 제단을 세워 부족을 위한 축복을 담아 보게.', tech: 'tech_megalith_architecture', affinity: 'divinity', building: 'ancient_altar', reward: { xp: 120, stacks: [{ itemId: 'quartz', count: 3 }] } },
];
export const JOURNEY_AFFINITY_DISCOVERY = 20;
export const JOURNEY_AFFINITY_COMPLETION = 60;
export function journeyQuestProgress(q: JourneyQuest, s: ShamanJourney) {
  const record = s.shamanHiddenQuests?.[q.id];
  const energy = q.affinity ? s.affinityState?.totals[q.affinity] ?? 0 : 0;
  const eligible = (s.level ?? 1) >= (q.minLevel ?? 1) && (!q.language || !!s.languageLearned);
  const discovered = !!record || (eligible && (!q.tech || (s.civilizationTechs ?? ['tech_fire_gathering']).includes(q.tech))
    && (!q.previous || s.shamanHiddenQuests?.[q.previous] === 'claimed')
    && (!q.affinity || energy >= JOURNEY_AFFINITY_DISCOVERY));
  const requirements: { label: string; done: boolean }[] = [];
  if (q.minLevel) requirements.push({ label: `레벨 ${q.minLevel}`, done: eligible });
  const baseline = s.journeyBaselines?.[q.id];
  const evidence = journeyEvidence(s);
  const hunts = (keys: string[]) => baseline ? keys.reduce((n, key) => n + Math.max(0, (evidence.hunts[key] ?? 0) - (baseline.hunts[key] ?? 0)), 0) : 0;
  const addCount = (label: string, count: number, target: number) => requirements.push({ label: `${label} ${Math.min(count, target)}/${target}`, done: count >= target });
  if (q.huntCount) addCount('직접 맹수 사냥', hunts(['wolf', 'boar', 'raptor', 'sabertooth', 'mammoth', 'trex', 'skull_dragon', 'boss_direwolf', 'boss_mammoth']), q.huntCount);
  if (q.bossCount) addCount('직접 우두머리 사냥', hunts(['boss']), q.bossCount);
  if (q.giantCount) addCount('매머드·검치호 직접 사냥', hunts(['mammoth', 'boss_mammoth', 'sabertooth']), q.giantCount);
  if (q.mineralCount) addCount('상위 광물 채집(흑요석·옥·철광석·구리광석)', baseline ? Math.max(0, evidence.minerals - baseline.minerals) : 0, q.mineralCount);
  if (q.cost) requirements.push({ label: '영혼의 약초 조제: 약초 3 · 샘물 1 · 뼈 1', done: hasAll(addStacks(s.storage ?? [], s.backpack ?? []), q.cost) });
  if (q.affinity) requirements.push({ label: `기운 ${Math.min(energy, 60)}/60`, done: energy >= JOURNEY_AFFINITY_COMPLETION });
  if (q.building) requirements.push({ label: q.building, done: !!s.village?.buildings.some(b => b.buildingId === q.building) });
  if (q.craft) requirements.push({ label: q.craft, done: (s.crafted[q.craft] ?? 0) >= 1 });
  if (q.kills) requirements.push({ label: `사냥 ${Math.min(s.kills, q.kills)}/${q.kills}`, done: s.kills >= q.kills });
  const ready = discovered && eligible && record === 'accepted' && (!q.tech || (s.civilizationTechs ?? ['tech_fire_gathering']).includes(q.tech)) && requirements.every(r => r.done);
  return { discovered, ready, record, requirements };
}
export function acceptJourneyQuest(s: ShamanJourney, id: string): ShamanQuestRecord | null {
  const q = SHAMAN_JOURNEY_QUESTS.find(q => q.id === id);
  if (!q || s.shamanHiddenQuests?.[id] || !journeyQuestProgress(q, s).discovered) return null;
  return { ...s.shamanHiddenQuests, [id]: 'accepted' };
}
export function claimJourneyQuest(s: ShamanJourney, id: string): { records: ShamanQuestRecord; reward: JourneyQuest['reward']; cost?: Stack[] } | null {
  const q = SHAMAN_JOURNEY_QUESTS.find(q => q.id === id);
  if (!q || !journeyQuestProgress(q, s).ready) return null;
  return { records: { ...s.shamanHiddenQuests, [id]: 'claimed' }, reward: q.reward, cost: q.cost };
}
