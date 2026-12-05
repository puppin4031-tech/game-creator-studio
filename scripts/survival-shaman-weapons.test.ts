import { describe, expect, test } from 'bun:test';
import { BASE_ACTIONS, defaultPlayerSkill } from '../src/data/modularSkills';
import { QUESTS, restoreQuestSkills } from '../src/lib/survival/quests';
import { prepareWeaponSkill } from '../src/lib/survival/rangedSkills';

describe('Shaman weapon teachings', () => {
  test('Shaman teaches spear throwing through the cordage quest', () => {
    expect(QUESTS.find(q => q.id === 'cordage')?.reward.unlockSkillId).toBe('spear_throw');
    expect(BASE_ACTIONS.spear_throw.attackSubtype).toBe('ranged');
  });
  test('Shaman teaches bow shooting through the hunter quest', () => {
    expect(QUESTS.find(q => q.id === 'hunter5')?.reward.unlockSkillId).toBe('bow_shot');
    expect(BASE_ACTIONS.bow_shot.attackSubtype).toBe('ranged');
  });
  test('old saves recover only claimed teachings and preserve mastery', () => {
    const idx = QUESTS.findIndex(q => q.id === 'cordage');
    expect(restoreQuestSkills({}, idx).spear_throw).toBeUndefined();
    expect(restoreQuestSkills({}, idx + 1).spear_throw?.masteryLevel).toBe(1);
    const advanced = { ...defaultPlayerSkill('spear_throw'), masteryLevel: 12, totalCasts: 99 };
    expect(restoreQuestSkills({ spear_throw: advanced }, QUESTS.length).spear_throw).toEqual(advanced);
    expect(restoreQuestSkills({}, QUESTS.length).bow_shot?.masteryLevel).toBe(1);
    expect(Object.keys(restoreQuestSkills({}, 0))).toHaveLength(0);
  });
});

describe('physical weapon skills', () => {
  test('bow needs an equipped bow, not a carried bow or spear', () => {
    const ammo = [{ itemId: 'arrow' as const, count: 2 }];
    expect(prepareWeaponSkill('bow_shot', null, ammo, 18, true).ok).toBe(false);
    expect(prepareWeaponSkill('bow_shot', { itemId: 'flint_spear' }, ammo, 18, true).ok).toBe(false);
    expect(prepareWeaponSkill('bow_shot', { itemId: 'bone_bow' }, ammo, 18, true).ok).toBe(true);
  });
  test('bow requires an arrow and never substitutes stones', () => {
    expect(prepareWeaponSkill('bow_shot', { itemId: 'bone_bow' }, [{ itemId: 'flint', count: 9 }], 18, true).ok).toBe(false);
    const result = prepareWeaponSkill('bow_shot', { itemId: 'bone_bow' }, [{ itemId: 'arrow', count: 1 }], 18, true);
    if (result.ok === false) throw Error(result.reason);
    expect(result.ammo).toBe('arrow');
  });
  test('throwing accepts spears and harpoons with the existing stone ammo rules', () => {
    for (const itemId of ['flint_spear', 'obsidian_spear', 'bone_harpoon']) {
      const result = prepareWeaponSkill('spear_throw', { itemId }, [{ itemId: 'flint', count: 1 }], 18, true);
      if (result.ok === false) throw Error(result.reason);
      expect(result.ammo).toBe('flint');
      expect(result.rangeM).toBeGreaterThanOrEqual(20);
    }
    expect(prepareWeaponSkill('spear_throw', { itemId: 'bone_bow' }, [{ itemId: 'flint', count: 1 }], 18, true).ok).toBe(false);
  });
  test('missing ammo or inaccurate GPS prevents casting', () => {
    expect(prepareWeaponSkill('spear_throw', { itemId: 'flint_spear' }, [], 18, true).ok).toBe(false);
    expect(prepareWeaponSkill('bow_shot', { itemId: 'bone_bow' }, [{ itemId: 'arrow', count: 1 }], 18, false).ok).toBe(false);
  });
});