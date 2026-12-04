import type { SpriteAction } from '../../hooks/useSpriteAnimations';

export type WeaponAttackAction = 'attack_dagger' | 'attack_axe' | 'attack_club' | 'attack_spear' | 'attack_bow';

export const WEAPON_ATTACK_ACTIONS: WeaponAttackAction[] = ['attack_dagger', 'attack_axe', 'attack_club', 'attack_spear', 'attack_bow'];

/** Maps an equipped weapon item id to its attack sprite action; null = default fist attack. */
export function weaponAttackAction(itemId: string | null | undefined): WeaponAttackAction | null {
  if (!itemId) return null;
  const id = itemId.toLowerCase();
  if (/(dagger|knife)/.test(id)) return 'attack_dagger';
  if (/(axe)/.test(id)) return 'attack_axe';
  if (/(spear|harpoon|javelin)/.test(id)) return 'attack_spear';
  if (/(bow|sling|blowpipe|boomerang|musket)/.test(id)) return 'attack_bow';
  if (/(club|maul|torch|sword|hammer)/.test(id)) return 'attack_club';
  return null;
}

/** Resolve the sprite action to play: weapon-specific attack only when attacking. */
export function resolveAttackAction(action: SpriteAction, weaponItemId: string | null | undefined): SpriteAction {
  if (action !== 'attack') return action;
  return weaponAttackAction(weaponItemId) ?? 'attack';
}
