import type { Stack } from '@/lib/survival/types';

/** Electric gadgets that can be toggled on. */
export type ElectricGadgetId = 'shock_baton' | 'arc_searchlight' | 'magnetic_shield';
/** Permanent relics/gadgets owned after crafting at the Mysterious Altar. */
export type MysteriousRelicId = 'subspace_pouch' | 'dynamo_cell' | ElectricGadgetId;

export interface MysteriousRecipe {
  id: string;
  name: string;
  modernName: string;
  desc: string;
  cost: Stack[];
  /** Item output (stackable) or a permanent relic. */
  output: { item: Stack } | { relic: MysteriousRelicId };
  requiresDynamo?: boolean;
}

export const MYSTERIOUS_ALTAR_COST: Stack[] = [
  { itemId: 'steel_ingot', count: 4 },
  { itemId: 'tin_ore', count: 3 },
  { itemId: 'magnetite', count: 4 },
  { itemId: 'unknown_artifact_fragment', count: 1 },
];

export const MYSTERIOUS_RECIPES: MysteriousRecipe[] = [
  { id: 'mystic_stone', name: '신비의 돌', modernName: '유리', desc: '빛이 통과하는 투명한 돌. 번개 장치 재료.', cost: [{ itemId: 'tin_ore', count: 2 }, { itemId: 'magnetite', count: 1 }], output: { item: { itemId: 'mystic_stone', count: 1 } } },
  { id: 'subspace_pouch', name: '신비의 주머니', modernName: '아공간 주머니', desc: '영구: 배낭 +120kg, 짐 무게 -30%.', cost: [{ itemId: 'steel_ingot', count: 2 }, { itemId: 'tin_ore', count: 2 }, { itemId: 'mystic_stone', count: 1 }, { itemId: 'unknown_artifact_fragment', count: 1 }], output: { relic: 'subspace_pouch' } },
  { id: 'mystic_musket', name: '신비의 살', modernName: '조립식 머스켓', desc: '소모품 3발: 방어 무시 폭발 피해 + 넉백.', cost: [{ itemId: 'steel_ingot', count: 1 }, { itemId: 'magnetite', count: 1 }, { itemId: 'tin_ore', count: 1 }], output: { item: { itemId: 'mystic_musket', count: 3 } } },
  { id: 'dynamo_cell', name: '번개의 심장', modernName: '원시 전지', desc: '전기 에너지 해금. 100m 걸을 때마다 +5⚡.', cost: [{ itemId: 'magnetite', count: 3 }, { itemId: 'tin_ore', count: 2 }, { itemId: 'mystic_stone', count: 1 }, { itemId: 'unknown_artifact_fragment', count: 1 }], output: { relic: 'dynamo_cell' } },
  { id: 'shock_baton', name: '번개의 창', modernName: '전기 충격기', desc: '공격 시 5⚡: 추가 감전 피해 + 2초 기절.', cost: [{ itemId: 'steel_ingot', count: 2 }, { itemId: 'magnetite', count: 2 }, { itemId: 'unknown_artifact_fragment', count: 1 }], output: { relic: 'shock_baton' }, requiresDynamo: true },
  { id: 'arc_searchlight', name: '번개의 눈', modernName: '탐지기', desc: '켜면 1⚡/분: 어둠 제거, 150m 내 희귀 광석·유물 표시.', cost: [{ itemId: 'mystic_stone', count: 2 }, { itemId: 'tin_ore', count: 1 }, { itemId: 'unknown_artifact_fragment', count: 1 }], output: { relic: 'arc_searchlight' }, requiresDynamo: true },
  { id: 'magnetic_shield', name: '번개의 장막', modernName: '자기장 방어기', desc: '큰 피해 시 8⚡: 피해 70% 흡수.', cost: [{ itemId: 'steel_ingot', count: 3 }, { itemId: 'magnetite', count: 3 }, { itemId: 'unknown_artifact_fragment', count: 1 }], output: { relic: 'magnetic_shield' }, requiresDynamo: true },
];

export const ELECTRIC_GADGETS: ElectricGadgetId[] = ['shock_baton', 'arc_searchlight', 'magnetic_shield'];
