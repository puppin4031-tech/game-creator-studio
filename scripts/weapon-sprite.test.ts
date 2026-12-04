import { describe, expect, it } from 'bun:test';
import { resolveAttackAction, weaponAttackAction } from '../src/lib/survival/weaponSprite';

describe('weapon attack sprites', () => {
  it('no weapon keeps fist attack', () => expect(resolveAttackAction('attack', null)).toBe('attack'));
  it('maps weapon families', () => {
    expect(weaponAttackAction('bone_dagger')).toBe('attack_dagger');
    expect(weaponAttackAction('stone_battleaxe')).toBe('attack_axe');
    expect(weaponAttackAction('wooden_club')).toBe('attack_club');
    expect(weaponAttackAction('flint_spear')).toBe('attack_spear');
    expect(weaponAttackAction('bone_bow')).toBe('attack_bow');
  });
  it('non-attack actions are unchanged', () => expect(resolveAttackAction('walk', 'bone_bow')).toBe('walk'));
});
