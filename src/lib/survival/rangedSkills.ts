import { computeRangedReach, findAvailableAmmo, getRangedCategory, type ItemId } from './items';

export type WeaponSkillId = 'bow_shot' | 'spear_throw';
export const isWeaponSkill = (id: string): id is WeaponSkillId => id === 'bow_shot' || id === 'spear_throw';

/** Physical weapon skills retain equipment/ammo requirements at every mastery level. */
export function prepareWeaponSkill(
  id: WeaponSkillId,
  weapon: { itemId: string; quality?: string; plus?: number; mechanics?: string[] } | null | undefined,
  backpack: { itemId: ItemId; count: number }[],
  playerLevel: number,
  gpsReady: boolean,
): { ok: true; ammo: ItemId; rangeM: number } | { ok: false; reason: string } {
  if (!gpsReady) return { ok: false, reason: '정확한 GPS 신호가 필요합니다.' };
  const expected = id === 'bow_shot' ? 'bow' : 'spear';
  // Harpoons share the throwing-spear family without changing saved equipment IDs.
  const itemId = weapon?.itemId;
  const category = itemId?.includes('harpoon') ? 'spear' : getRangedCategory(itemId);
  if (!weapon || category !== expected) return { ok: false, reason: id === 'bow_shot' ? '활을 장착해야 정밀 사격을 사용할 수 있습니다.' : '창이나 작살을 장착해야 투창을 사용할 수 있습니다.' };
  const ammo = findAvailableAmmo(backpack, expected === 'bow' ? 'bone_bow' : 'flint_spear');
  if (!ammo) return { ok: false, reason: id === 'bow_shot' ? '배낭에 화살이 필요합니다.' : '배낭에 돌멩이 탄환 또는 부싯돌이 필요합니다.' };
  const reachWeapon = itemId?.includes('harpoon') ? { ...weapon, itemId: 'flint_spear' } : weapon;
  return { ok: true, ammo: ammo.itemId, rangeM: computeRangedReach(reachWeapon, playerLevel).rangeM };
}