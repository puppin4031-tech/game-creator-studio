import type { SubEnergyId } from '@/data/affinitySystem';

/** Sub-energy needed to fuse it into a base action (not a cap; energy keeps growing). */
export const FUSION_ENERGY_REQUIRED = 30;

export interface SubEnergyHiddenQuest {
  id: string;
  energy: SubEnergyId;
  threshold: number;
  title: string;
  objective: string;
  /** Quest-only key item granted by the Shaman (never a wild drop). */
  keyItem?: string;
  reward: { kind: 'relic' | 'building'; name: string; effect: string };
}

export const SUB_ENERGY_HIDDEN_QUESTS: SubEnergyHiddenQuest[] = [
  { id: 'hq_wind', energy: 'wind', threshold: 60, title: '바람이 쉬어가는 언덕', objective: '500m 걷기 + 깃털·갈대 전달', reward: { kind: 'relic', name: '바람의 날개망토', effect: '탐색 반경 +25m, 알 부화 거리 -15%' } },
  { id: 'hq_water', energy: 'water', threshold: 60, title: '마르지 않는 샘의 비밀', objective: '물가 채집 5회', keyItem: '이슬 결정', reward: { kind: 'relic', name: '이슬의 호리병', effect: '허기 감소 -30%, 하루 1회 완전 회복 성수' } },
  { id: 'hq_fire', energy: 'fire', threshold: 80, title: '꺼지지 않는 태초의 불씨', objective: '요리 10회 + 숯·흑요석 전달', keyItem: '태초의 불씨', reward: { kind: 'building', name: '화산석 성화대', effect: '영구 모닥불, 황금 구이 30%, 밤 추위 면역' } },
  { id: 'hq_tension', energy: 'tension', threshold: 60, title: '하늘을 꿰뚫는 시위', objective: '원거리 명중 30회 + 덩굴·힘줄·철 전달', reward: { kind: 'relic', name: '도르래 활시위', effect: '원거리·머스켓 치명타 +20%, 사거리 증가' } },
  { id: 'hq_smelting', energy: 'smelting', threshold: 60, title: '별에서 떨어진 검은 쇠', objective: '도구 수리 3회 + 광석 제련', keyItem: '별똥별 광석', reward: { kind: 'relic', name: '운철 망치', effect: '장비 내구도 +50%, 제련 2배 25%' } },
  { id: 'hq_machinery', energy: 'machinery', threshold: 80, title: '붉게 녹슨 쇳조각', objective: '철·주석·자철석 전달', keyItem: '알 수 없는 유물 파편', reward: { kind: 'building', name: '신비한 제단', effect: '번개(⚡) 잃어버린 기술 제작' } },
  { id: 'hq_pain', energy: 'pain', threshold: 60, title: '쓰러져도 일어나는 자', objective: '체력 25% 이하로 3번 승리', reward: { kind: 'relic', name: '상처의 뼈목걸이', effect: '체력 30% 이하: 공격 +40%, 받는 피해 -25%' } },
  { id: 'hq_decay', energy: 'decay', threshold: 60, title: '썩은 늪의 금기', objective: '밤 사냥 5회 + 독성 재료 전달', keyItem: '검은 진액', reward: { kind: 'relic', name: '역병의 독단지', effect: '기본 공격에 방어 깎는 독, 상한 음식이 버프로' } },
  { id: 'hq_soul', energy: 'soul', threshold: 80, title: '뼈가 노래하는 밤', objective: '밤에 뼈 15개 수집', keyItem: '고대 거수의 두개골', reward: { kind: 'building', name: '망자의 납골당', effect: '해골룡 진화 의식, 원정 펫 1회 부활' } },
  { id: 'hq_blessing', energy: 'blessing', threshold: 60, title: '치유의 손길', objective: '부족·펫 치유 10회 + 성소 봉헌', reward: { kind: 'relic', name: '생명의 약초 주머니', effect: '거점 휴식 회복 2배, 원정 부상 -50%' } },
  { id: 'hq_bond', energy: 'bond', threshold: 60, title: '하나 된 부족의 맹세', objective: '부족원과 500m 걷기 + 거점 방어 1회 승리', reward: { kind: 'relic', name: '족장의 뿔나팔', effect: '동료 공격·속도 +20%, 동시 원정 +1' } },
  { id: 'hq_sun', energy: 'sun', threshold: 80, title: '하늘을 비추는 황금 거울', objective: '낮에 1km 걷기 + 금·은 봉헌', keyItem: '태양석 조각', reward: { kind: 'building', name: '황금 태양탑', effect: '낮 채집·경험치 +35%, 밤에도 거점 밝힘' } },
];

export const hiddenQuestFor = (energy: SubEnergyId) => SUB_ENERGY_HIDDEN_QUESTS.find(q => q.energy === energy);

/** Quest ids whose sub-energy has reached its hidden threshold. */
export function unlockedHiddenQuestIds(energies: Partial<Record<SubEnergyId, number>> | undefined): string[] {
  return SUB_ENERGY_HIDDEN_QUESTS.filter(q => (energies?.[q.energy] ?? 0) >= q.threshold).map(q => q.id);
}

/** Next milestone to show beside a sub-energy value: fusion (30), then hidden threshold, then none. */
export function nextEnergyMilestone(energy: SubEnergyId, value: number): number | null {
  if (value < FUSION_ENERGY_REQUIRED) return FUSION_ENERGY_REQUIRED;
  const q = hiddenQuestFor(energy);
  return q && value < q.threshold ? q.threshold : null;
}
