import type { Stack } from '@/lib/survival/types';
import type { VillageBuildingId } from '@/lib/survival/village';

export type EraId = 1 | 2 | 3 | 4 | 5;
export interface BaseYields { production: number; food: number; divinity: number; currency: number }
export interface EraArtifact { id: string; name: string; era: EraId; cost: Stack[]; blueprints: string[]; grantsTechs?: string[] }
export interface EraBuilding {
  id: string; name: string; era: EraId; artifact: string; art: VillageBuildingId;
  timeless?: boolean; yields: Partial<BaseYields>; cost: Stack[]; effect: string;
}
export interface HistoricalEra { id: EraId; name: string; english: string; quest: string; quote: string; artifacts: string[] }
const cost = (entries: [Stack['itemId'], number][]): Stack[] => entries.map(([itemId, count]) => ({ itemId, count }));
export const ERA_ARTIFACTS: EraArtifact[] = [
  { id: 'handaxe', name: '주먹도끼 (뗀석기)', era: 1, cost: cost([['flint',3],['branch',2]]), blueprints: ['lean_to'], grantsTechs: ['knapping'] },
  { id: 'harpoon', name: '뼈작살', era: 1, cost: cost([['bone',3],['fiber',2]]), blueprints: ['hearth'] },
  { id: 'ornament', name: '치레걸이', era: 1, cost: cost([['bone',2],['fiber',2]]), blueprints: [] },
  { id: 'microlith', name: '잔석기', era: 2, cost: cost([['flint',6],['resin',2]]), blueprints: ['drying_rack'] },
  { id: 'bow_arrow', name: '활과 화살촉', era: 2, cost: cost([['bone',4],['cordage',3],['flint',3]]), blueprints: ['watchtower'] },
  { id: 'raft', name: '통나무 뗏목', era: 2, cost: cost([['log',8],['cordage',3]]), blueprints: [] },
  { id: 'groundstone', name: '간석기', era: 3, cost: cost([['flint',8],['quartz',3]]), blueprints: ['pit_village'] },
  { id: 'comb_pottery', name: '빗살무늬토기', era: 3, cost: cost([['clay',8],['branch',4]]), blueprints: ['brickworks'] },
  { id: 'spindle_needle', name: '가락바퀴 & 뼈바늘', era: 3, cost: cost([['clay',4],['bone',4],['fiber',6]]), blueprints: ['animal_pen'] },
  { id: 'quern', name: '갈돌과 갈판', era: 3, cost: cost([['flint',10],['log',4]]), blueprints: ['granary'] },
  { id: 'halfmoon_knife', name: '반달돌칼', era: 4, cost: cost([['flint',12],['fiber',5]]), blueprints: ['stoneworks'] },
  { id: 'bronze_mold', name: '거푸집 & 비파형 동검', era: 4, cost: cost([['clay',10],['copper_ore',6],['tin_ore',3]]), blueprints: ['bronze_furnace'] },
  { id: 'coarse_mirror', name: '거친무늬 거울', era: 4, cost: cost([['copper_ore',8],['tin_ore',4],['quartz',3]]), blueprints: ['dolmen_temple'] },
  { id: 'red_pottery', name: '붉은 간토기', era: 4, cost: cost([['clay',12],['ochre',4]]), blueprints: ['moat'] },
  { id: 'iron_farm', name: '철제 농기구', era: 5, cost: cost([['magnetite',12],['charcoal',6]]), blueprints: ['iron_furnace'] },
  { id: 'slender_swords', name: '세형 동검 & 철검', era: 5, cost: cost([['bronze_ingot',4],['magnetite',8],['charcoal',4]]), blueprints: ['great_temple'] },
  { id: 'wheel_harness', name: '수레바퀴 & 마구', era: 5, cost: cost([['log',15],['leather',6],['shell',10]]), blueprints: ['trading_post'] },
];
export const HISTORICAL_ERAS: HistoricalEra[] = [
  { id:1, name:'구석기', english:'Paleolithic', quest:'돌과 뼈의 첫 지혜', quote:'돌을 떼고 뼈를 다듬어 보게. 자네의 손끝에서 우리 부족의 첫 지혜가 태어날 걸세.', artifacts:['handaxe','harpoon','ornament'] },
  { id:2, name:'중석기', english:'Mesolithic', quest:'작은 날과 넓은 강', quote:'작은 돌날과 활, 강을 건너는 뗏목으로 사냥과 탐험의 길을 넓혀 보게.', artifacts:['microlith','bow_arrow','raft'] },
  { id:3, name:'신석기 혁명', english:'Neolithic', quest:'머무는 땅의 약속', quote:'돌을 갈고 흙을 빚고 씨앗을 보관하게. 이제 이 땅에 함께 머물 때라네.', artifacts:['groundstone','comb_pottery','spindle_needle','quern'] },
  { id:4, name:'청동기', english:'Bronze Age', quest:'불과 금속의 교감', quote:'두 광석을 불로 이어 보게. 거울과 고인돌에 우리 부족의 기억을 담는 걸세.', artifacts:['halfmoon_knife','bronze_mold','coarse_mirror','red_pottery'] },
  { id:5, name:'초기 철기', english:'Early Iron Age', quest:'철의 길, 부족의 미래', quote:'철로 땅을 일구고 수레로 이웃을 만나게. 자네의 신비한 기운이 부족의 미래를 비추는구먼.', artifacts:['iron_farm','slender_swords','wheel_harness'] },
];
export const ERA_BUILDINGS: EraBuilding[] = [
  {id:'lean_to',name:'막집',era:1,artifact:'handaxe',art:'tribe_shelter',yields:{},cost:cost([['branch',32],['hide',8]]),effect:'휴식 체력 회복 +20%'},
  {id:'hearth',name:'화덕',era:1,artifact:'harpoon',art:'brazier',timeless:true,yields:{food:1},cost:cost([['flint',24],['branch',16]]),effect:'기초 화덕 요리 해금'},
  {id:'drying_rack',name:'가죽 건조대',era:2,artifact:'microlith',art:'smokehouse',yields:{production:1},cost:cost([['log',24],['hide',16]]),effect:'제작 속도 향상'},
  {id:'watchtower',name:'망루',era:2,artifact:'bow_arrow',art:'expedition_barracks',yields:{},cost:cost([['log',48],['cordage',16]]),effect:'거점 방어 사거리 +25%'},
  {id:'pit_village',name:'움집 군락',era:3,artifact:'groundstone',art:'tribe_shelter',yields:{},cost:cost([['log',64],['hide',24],['clay',32]]),effect:'최대 부족민 +3'},
  {id:'granary',name:'곡창',era:3,artifact:'quern',art:'primitive_storage',timeless:true,yields:{food:2},cost:cost([['log',56],['clay',40]]),effect:'창고 적재 여유 +50%'},
  {id:'brickworks',name:'벽돌 제조장',era:3,artifact:'comb_pottery',art:'build_workshop',timeless:true,yields:{production:2},cost:cost([['clay',80],['branch',32]]),effect:'제작 속도 향상'},
  {id:'animal_pen',name:'가축 우리',era:3,artifact:'spindle_needle',art:'tribe_shelter',yields:{},cost:cost([['log',48],['cordage',24],['hide',16]]),effect:'알 부화·펫 회복 성장 효율 +20%'},
  {id:'stoneworks',name:'석재가공장',era:4,artifact:'halfmoon_knife',art:'build_workshop',timeless:true,yields:{production:7},cost:cost([['flint',96],['log',48]]),effect:'제작 속도·장비 내구도 향상'},
  {id:'bronze_furnace',name:'청동 용광로',era:4,artifact:'bronze_mold',art:'stone_smeltery',yields:{},cost:cost([['clay',80],['flint',64],['copper_ore',24]]),effect:'청동 합금 제련'},
  {id:'dolmen_temple',name:'고인돌 사원',era:4,artifact:'coarse_mirror',art:'ancient_altar',timeless:true,yields:{divinity:5},cost:cost([['flint',120],['quartz',24],['shell',32]]),effect:'숙련 경험치·연구 효율 향상'},
  {id:'moat',name:'환호',era:4,artifact:'red_pottery',art:'stone_wall',yields:{},cost:cost([['flint',80],['log',48]]),effect:'야간 습격 피해 -40%'},
  {id:'iron_furnace',name:'야철로',era:5,artifact:'iron_farm',art:'stone_smeltery',yields:{production:12},cost:cost([['magnetite',80],['charcoal',48],['clay',80]]),effect:'철 제련·제작 속도 향상'},
  {id:'trading_post',name:'부족 교역소',era:5,artifact:'wheel_harness',art:'primitive_tavern',yields:{currency:1},cost:cost([['log',96],['leather',32],['shell',80]]),effect:'판매·원정 전리품 +50% · 조개 1개/시간'},
  {id:'great_temple',name:'대신전',era:5,artifact:'slender_swords',art:'ancient_altar',yields:{divinity:10},cost:cost([['flint',160],['bronze_ingot',32],['quartz',40],['shell',120]]),effect:'부족 전체 공격·체력 +10% 영구 축복'},
];
