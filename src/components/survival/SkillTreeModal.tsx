import React, { useMemo, useState } from 'react';
import {
  type ModularSkillsSaveState,
  type PlayerModularSkill,
  type BaseActionId,
  type SkillCategory,
  BASE_ACTIONS,
  FUSED_SKILLS,
  FUSED_SKILLS_MAP,
  getFusionRecipe,
  expRequiredForMasteryLevel,
  defaultModularSkillsState,
  defaultPlayerSkill,
  getSkillDisplayName,
  getSkillDisplayIcon,
  getSkillCooldownMs,
  ATTACK_SPECIALIZATIONS,
  DEFENSE_SPECIALIZATIONS,
  BUFF_SPECIALIZATIONS,
} from '@/data/modularSkills';
import {
  type AffinityState,
  type SubEnergyId,
  SUB_ENERGIES,
  AFFINITIES,
  SKILL_FUSION_ENERGY_COST,
  defaultAffinityState,
  getSpendableEnergy,
  getLifetimeEnergy,
} from '@/data/affinitySystem';
import type { Stack } from '@/lib/survival/types';
import { hiddenQuestFor, nextEnergyMilestone } from '@/data/subEnergyHiddenQuests';
import type { ShamanClassId } from '@/lib/survival/shamanEvolution';
import { X, Lock, Check, Sparkles, ChevronRight, Wand2, Shield, Swords, Flame, RotateCcw, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext';
import SkillDetailPanel from './SkillDetailPanel';

export interface SkillTreeModalProps {
  open: boolean;
  onClose: () => void;
  modularSkills?: ModularSkillsSaveState;
  affinityState?: AffinityState;
  onFuseModularSkill?: (baseActionId: BaseActionId, subEnergyId: SubEnergyId) => boolean;
  onEquipModularSkill?: (skillId: string, slotIndex: number) => boolean;
  onSpecializeModularSkill?: (skillId: string, specId: string) => boolean;
  onResetModularSpecialization?: (skillId: string) => boolean;
  onUseModularSkill?: (skillId: string) => boolean;

  // Legacy fallback props
  shamanClass?: ShamanClassId | null;
  playerLevel?: number;
  classSkills?: string[];
  ownedStacks?: Stack[];
  onLearnSkill?: (skillId: string) => boolean | void;
}

type TabType = 'affinity' | 'fusion' | 'my_skills';

const BASE_ACTION_LIST = Object.values(BASE_ACTIONS);

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  open,
  onClose,
  modularSkills,
  affinityState,
  onFuseModularSkill,
  onEquipModularSkill,
  onSpecializeModularSkill,
  onResetModularSpecialization,
  onUseModularSkill,
}) => {
  const { t, tContent } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('fusion');

  // Fusion bench state
  const [selectedBaseAction, setSelectedBaseAction] = useState<BaseActionId>('stone_throw');
  const [selectedSubEnergy, setSelectedSubEnergy] = useState<SubEnergyId>('fire');

  // My skills state
  const [categoryFilter, setCategoryFilter] = useState<'all' | SkillCategory>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string>('');
  const [detailCollapsed, setDetailCollapsed] = useState<boolean>(false);

  const aff = affinityState ?? defaultAffinityState();
  const modState = modularSkills ?? defaultModularSkillsState();
  const unlocked = modState.unlockedSkills ?? {};
  const unlockedIds = Object.keys(unlocked);
  const effectiveSelectedSkillId =
    selectedSkillId && unlocked[selectedSkillId] ? selectedSkillId : (unlockedIds[0] ?? '');
  const equipped = modState.equippedSkillSlots
    ? modState.equippedSkillSlots.filter((id): id is string => Boolean(id && unlocked[id]))
    : (modState.equippedSkillIds ?? []).filter(id => Boolean(unlocked[id]));

  // Current fusion recipe preview
  const currentRecipe = useMemo(() => {
    return getFusionRecipe(selectedBaseAction, selectedSubEnergy);
  }, [selectedBaseAction, selectedSubEnergy]);

  const currentSpendableVal = getSpendableEnergy(aff, selectedSubEnergy);
  const currentLifetimeVal = getLifetimeEnergy(aff, selectedSubEnergy);
  const hasSelectedBaseAction = !!unlocked[selectedBaseAction];
  const canFuse =
    hasSelectedBaseAction &&
    currentSpendableVal >= SKILL_FUSION_ENERGY_COST &&
    !!currentRecipe &&
    !unlocked[currentRecipe.id];

  // Selected skill in My Skills tab
  const activePlayerSkill = effectiveSelectedSkillId
    ? unlocked[effectiveSelectedSkillId]
    : undefined;
  const activeBaseAction = effectiveSelectedSkillId
    ? BASE_ACTIONS[effectiveSelectedSkillId as BaseActionId]
    : undefined;
  const activeFusedDef = effectiveSelectedSkillId
    ? FUSED_SKILLS_MAP[effectiveSelectedSkillId]
    : undefined;
  const activeCategory = activeBaseAction?.category ?? activeFusedDef?.category ?? 'attack';
  const localizedSkillName = (skillId: string, skill?: PlayerModularSkill): string => {
    if (BASE_ACTIONS[skillId as BaseActionId]) {
      return tContent(`baseAction.${skillId}.name`);
    }
    if (FUSED_SKILLS_MAP[skillId]) {
      const awak = (skill?.masteryLevel ?? 1) >= 10 || !!skill?.isAwakened;
      return tContent(`fused.${skillId}.${awak ? 'name2' : 'name1'}`);
    }
    return getSkillDisplayName(skillId, skill);
  };
  const activeDisplayName = effectiveSelectedSkillId
    ? localizedSkillName(effectiveSelectedSkillId, activePlayerSkill)
    : '';
  const activeDisplayIcon = effectiveSelectedSkillId
    ? getSkillDisplayIcon(effectiveSelectedSkillId)
    : '⚡';
  const isEquipped = effectiveSelectedSkillId ? equipped.includes(effectiveSelectedSkillId) : false;

  const expRequired = expRequiredForMasteryLevel(activePlayerSkill?.masteryLevel ?? 1);
  const isAwakened = (activePlayerSkill?.masteryLevel ?? 1) >= 10 || !!activePlayerSkill?.isAwakened;
  const isMaxMastery = (activePlayerSkill?.masteryLevel ?? 1) >= 20;

  // Specialization options for the selected skill
  const specOptions = useMemo(() => {
    if (activeCategory === 'attack') return ATTACK_SPECIALIZATIONS;
    if (activeCategory === 'defense') return DEFENSE_SPECIALIZATIONS;
    return BUFF_SPECIALIZATIONS;
  }, [activeCategory]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-2 sm:p-4 font-pixel select-none backdrop-blur-xs">
      <div className="relative flex h-[90dvh] w-full max-w-2xl flex-col rounded-2xl border-4 border-[#2b1d14] bg-[#1c1917] text-[#e7e5e4] shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b-2 border-[#2b1d14] bg-[#292524] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl shrink-0">⚡</span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-amber-300 truncate">
                {tContent('skillUi.header')}
              </h2>
              <p className="i18n-card-text text-[10px] text-stone-400 truncate">
                {tContent('skillUi.headerSub')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#44403c] bg-[#1c1917] text-stone-300 hover:bg-[#292524] active:scale-95"
            aria-label={t('dock.close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Main Tabs */}
        <div className="flex border-b border-[#2b1d14] bg-[#1c1917]">
          <button
            type="button"
            onClick={() => setActiveTab('affinity')}
            className={`flex-1 min-w-0 py-2.5 px-1 text-xs font-bold transition-colors border-b-2 whitespace-nowrap truncate ${
              activeTab === 'affinity'
                ? 'border-amber-500 bg-[#292524] text-amber-300'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-[#221f1d]'
            }`}
          >
            {tContent('skillUi.tabAffinity')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('fusion')}
            className={`flex-1 min-w-0 py-2.5 px-1 text-xs font-bold transition-colors border-b-2 whitespace-nowrap truncate ${
              activeTab === 'fusion'
                ? 'border-amber-500 bg-[#292524] text-amber-300'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-[#221f1d]'
            }`}
          >
            {tContent('skillUi.tabFusion')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('my_skills')}
            className={`flex-1 min-w-0 py-2.5 px-1 text-xs font-bold transition-colors border-b-2 whitespace-nowrap truncate ${
              activeTab === 'my_skills'
                ? 'border-amber-500 bg-[#292524] text-amber-300'
                : 'border-transparent text-stone-400 hover:text-stone-200 hover:bg-[#221f1d]'
            }`}
          >
            {tContent('skillUi.tabMySkills', { count: Object.keys(unlocked).length })}
          </button>
        </div>

        {/* Tab 1: [12 Sub-Energies] */}
        {activeTab === 'affinity' && (
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
            <div className="rounded-xl border border-[#44403c] bg-[#292524] p-3 text-xs leading-relaxed">
              <b className="text-amber-300">{tContent('skillUi.affinityIntroTitle')}</b>
              <p className="i18n-card-text text-stone-300 text-[11px] mt-1">
                {tContent('skillUi.affinityIntroDesc')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(SUB_ENERGIES) as SubEnergyId[]).map(energyId => {
                const def = SUB_ENERGIES[energyId];
                const spendableVal = getSpendableEnergy(aff, energyId);
                const lifetimeVal = getLifetimeEnergy(aff, energyId);
                const hq = hiddenQuestFor(energyId);
                const goal = nextEnergyMilestone(energyId, lifetimeVal);
                const omen = !!hq && lifetimeVal >= hq.threshold;
                const pct = goal ? Math.min(100, Math.round((lifetimeVal / goal) * 100)) : 100;
                const isReadyForFusion = spendableVal >= SKILL_FUSION_ENERGY_COST;

                return (
                  <div
                    key={energyId}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2 bg-[#292524] ${
                      isReadyForFusion ? 'border-amber-500/60 shadow-[0_0_8px_rgba(245,158,11,0.2)]' : 'border-[#44403c]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xl shrink-0">{def.icon}</span>
                        <div className="min-w-0">
                          <b className="i18n-card-text text-xs text-stone-100 block truncate">{tContent(`energy.${energyId}.name`)}</b>
                          <span className="block text-[9px] text-stone-400 truncate">{tContent(`affinity.${def.affinity}.short`)}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono leading-tight whitespace-nowrap">
                        <span className={`block text-[11px] font-bold ${isReadyForFusion ? 'text-amber-300' : 'text-stone-300'}`}>
                          {tContent('skillUi.heldOf', { val: spendableVal, cost: SKILL_FUSION_ENERGY_COST })}
                        </span>
                        <span className="block text-[9px] text-stone-400">
                          {tContent('skillUi.total')} {goal ? `${lifetimeVal}/${goal}` : lifetimeVal}
                        </span>
                      </div>
                    </div>

                    <p className="i18n-card-text text-[10px] text-stone-300 line-clamp-2">{tContent(`energy.${energyId}.how`)}</p>
                    {omen && hq && (
                      <span title={tContent(`hq.${hq.id}.obj`)} className="self-start rounded-full border border-cyan-400/60 bg-cyan-950/50 px-2 py-0.5 text-[9px] font-bold text-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.45)] animate-pulse truncate max-w-full">
                        {tContent('skillUi.hiddenOmen', { title: tContent(`hq.${hq.id}.title`) })}
                      </span>
                    )}

                    {/* Progress toward the next lifetime milestone */}
                    <div className="relative h-2.5 w-full rounded-full bg-[#1c1917] overflow-hidden border border-[#44403c]">
                      <div
                        className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-amber-600 to-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: [Fusion Bench] */}
        {activeTab === 'fusion' && (
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="rounded-xl border border-[#44403c] bg-[#292524] p-3 text-xs">
                <b className="text-amber-300">{tContent('skillUi.benchIntroTitle')}</b>
                <p className="i18n-card-text text-[11px] text-stone-300 mt-1">
                  {tContent('skillUi.benchIntroDesc')}
                </p>
              </div>

              {/* Slot 1: Base Action Picker */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-stone-300">
                  {tContent('skillUi.step1')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {BASE_ACTION_LIST.map(action => {
                    const isSelected = selectedBaseAction === action.id;
                    const isUnlockedBase = !!unlocked[action.id];
                    return (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => setSelectedBaseAction(action.id)}
                        className={`relative flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all min-w-0 ${
                          isSelected
                            ? 'border-amber-400 bg-amber-950/40 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                            : isUnlockedBase
                              ? 'border-[#44403c] bg-[#292524] hover:bg-[#342f2c]'
                              : 'border-[#332f2c] bg-[#1c1917] opacity-60'
                        }`}
                      >
                        {!isUnlockedBase && (
                          <span className="absolute top-1.5 right-1.5 text-[10px] text-stone-400" title={tContent('skillUi.questUnlockNeeded')}>
                            🔒
                          </span>
                        )}
                        <span className="text-2xl mb-1">{action.icon}</span>
                        <b className="i18n-card-text text-xs text-stone-100 truncate w-full">{tContent(`baseAction.${action.id}.name`)}</b>
                        <span className="text-[9px] text-stone-400 mt-0.5 truncate w-full">
                          {isUnlockedBase
                            ? action.category === 'attack' ? tContent('skillUi.catAttack') : action.category === 'defense' ? tContent('skillUi.catDefense') : tContent('skillUi.catBuff')
                            : tContent('skillUi.questUnlockNeeded')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Slot 2: Sub-Energy Picker */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-stone-300 flex flex-wrap items-center justify-between gap-1">
                  <span>{tContent('skillUi.step2', { cost: SKILL_FUSION_ENERGY_COST })}</span>
                  <span className="text-[10px] text-amber-300 font-mono whitespace-nowrap">
                    {tContent(`energy.${selectedSubEnergy}.name`)} · {tContent('skillUi.heldOf', { val: currentSpendableVal, cost: SKILL_FUSION_ENERGY_COST })}
                    <span className="text-stone-400 ml-1">({tContent('skillUi.totalOf', { val: currentLifetimeVal })})</span>
                  </span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {(Object.keys(SUB_ENERGIES) as SubEnergyId[]).map(energyId => {
                    const def = SUB_ENERGIES[energyId];
                    const spendableVal = getSpendableEnergy(aff, energyId);
                    const lifetimeVal = getLifetimeEnergy(aff, energyId);
                    const isEnough = spendableVal >= SKILL_FUSION_ENERGY_COST;
                    const isSelected = selectedSubEnergy === energyId;

                    return (
                      <button
                        key={energyId}
                        type="button"
                        title={`${tContent('skillUi.held')} ${spendableVal} / ${tContent('skillUi.total')} ${lifetimeVal}`}
                        onClick={() => setSelectedSubEnergy(energyId)}
                        className={`flex items-center gap-1.5 p-2 rounded-xl border text-left transition-all min-w-0 ${
                          isSelected
                            ? 'border-amber-400 bg-amber-950/40 shadow-[0_0_6px_rgba(245,158,11,0.4)]'
                            : isEnough
                            ? 'border-[#44403c] bg-[#292524] hover:bg-[#342f2c]'
                            : 'border-[#332f2c] bg-[#1c1917] opacity-60'
                        }`}
                      >
                        <span className="text-lg shrink-0">{def.icon}</span>
                        <div className="min-w-0 flex-1">
                          <b className="i18n-card-text block truncate text-[11px] text-stone-200">{tContent(`energy.${energyId}.name`)}</b>
                          <span className={`block truncate text-[9px] font-mono ${isEnough ? 'text-amber-300' : 'text-stone-500'}`}>
                            {isEnough
                              ? tContent('skillUi.readyToFuse', { val: spendableVal })
                              : tContent('skillUi.heldOf', { val: spendableVal, cost: SKILL_FUSION_ENERGY_COST })}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Fusion Result Preview Card */}
            {currentRecipe && (
              <div className="rounded-xl border-2 border-amber-500/70 bg-[#292524] p-3.5 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-3xl p-1.5 rounded-xl border border-amber-500/40 bg-[#1c1917] shrink-0">
                      {currentRecipe.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <b className="text-sm font-bold text-amber-200 truncate">{tContent(`fused.${currentRecipe.id}.name1`)}</b>
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 shrink-0 whitespace-nowrap">
                          {currentRecipe.category === 'attack' ? tContent('skillUi.catAttack') : currentRecipe.category === 'defense' ? tContent('skillUi.catDefense') : tContent('skillUi.catBuff')}
                        </span>
                      </div>
                      <span className="text-[10px] text-stone-400 truncate block">
                        {tContent(`baseAction.${selectedBaseAction}.name`)} + {tContent(`energy.${selectedSubEnergy}.name`)}
                      </span>
                    </div>
                  </div>

                  {unlocked[currentRecipe.id] && (
                    <span className="rounded bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-300 flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <Check className="h-3 w-3" /> {tContent('skillUi.alreadyUnlocked')}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg border border-[#44403c] bg-[#1c1917] p-2">
                    <b className="text-stone-300 block mb-0.5">{tContent('skillUi.stage1')}</b>
                    <p className="i18n-card-text text-stone-400 text-[10px] leading-snug line-clamp-2">
                      {tContent(`fused.${currentRecipe.id}.desc1`)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-[#1c1917] p-2">
                    <b className="text-amber-300 block mb-0.5 truncate">{tContent('skillUi.stage2', { name: tContent(`fused.${currentRecipe.id}.name2`) })}</b>
                    <p className="i18n-card-text text-stone-400 text-[10px] leading-snug line-clamp-2">
                      {tContent(`fused.${currentRecipe.id}.desc2`)}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => {
                    if (onFuseModularSkill && canFuse) {
                      onFuseModularSkill(selectedBaseAction, selectedSubEnergy);
                    }
                  }}
                  disabled={!canFuse}
                  className="w-full min-h-11 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-900 font-extrabold text-xs shadow-md transition-all active:scale-98 disabled:opacity-50 whitespace-nowrap truncate"
                >
                  <Wand2 className="h-4 w-4 mr-1.5 shrink-0" />
                  {!hasSelectedBaseAction
                    ? tContent('skillUi.needQuestSkill', { name: tContent(`baseAction.${selectedBaseAction}.name`) })
                    : unlocked[currentRecipe.id]
                    ? tContent('skillUi.alreadyUnlocked')
                    : currentSpendableVal < SKILL_FUSION_ENERGY_COST
                    ? tContent('skillUi.notEnoughEnergy', { val: currentSpendableVal, cost: SKILL_FUSION_ENERGY_COST })
                    : tContent('skillUi.fuseBtn', { cost: SKILL_FUSION_ENERGY_COST })}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: [내 스킬] */}
        {activeTab === 'my_skills' && (
          <div className="flex-1 overflow-hidden p-3 sm:p-4 flex flex-col gap-2.5">
            {/* Sticky Collapsible Skill Detail Panel at Top */}
            {activePlayerSkill && (
              <div className="shrink-0">
                <SkillDetailPanel
                  skillId={effectiveSelectedSkillId}
                  playerSkill={activePlayerSkill}
                  collapsed={detailCollapsed}
                  onToggleCollapse={() => setDetailCollapsed(prev => !prev)}
                />
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-hidden flex flex-col sm:flex-row gap-3">
            {/* Left Column: Skill Grid with Category Filter */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 border-b sm:border-b-0 sm:border-r border-[#2b1d14] pr-0 sm:pr-3 pb-3 sm:pb-0">
              {/* Category Filter Tabs */}
              <div className="flex gap-1 mb-2.5">
                {(['all', 'attack', 'defense', 'buff'] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold transition-colors whitespace-nowrap truncate ${
                      categoryFilter === cat
                        ? 'bg-amber-500 text-stone-900'
                        : 'bg-[#292524] text-stone-300 hover:bg-[#342f2c]'
                    }`}
                  >
                    {cat === 'all' ? t('skillModal.catAll') : cat === 'attack' ? t('skillModal.catAttack') : cat === 'defense' ? t('skillModal.catDefense') : t('skillModal.catBuff')}
                  </button>
                ))}
              </div>

              {/* Icon Grid */}
              {unlockedIds.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#44403c] bg-[#24201d] p-4 text-center">
                  <span className="text-3xl">📜</span>
                  <b className="text-xs text-amber-300">{t('skillModal.noSkills')}</b>
                  <p className="text-[11px] leading-relaxed text-stone-400">
                    {t('skillModal.noSkillsHint')}
                  </p>
                </div>
              ) : (
              <div className="flex-1 overflow-y-auto grid grid-cols-4 sm:grid-cols-4 gap-2 p-1">
                {unlockedIds
                  .filter(skillId => {
                    if (categoryFilter === 'all') return true;
                    const base = BASE_ACTIONS[skillId as BaseActionId];
                    const fused = FUSED_SKILLS_MAP[skillId];
                    const cat = base?.category ?? fused?.category;
                    return cat === categoryFilter;
                  })
                  .map(skillId => {
                    const skill = unlocked[skillId];
                    const isSelected = effectiveSelectedSkillId === skillId;
                    const isEquip = equipped.includes(skillId);
                    const isAwak = skill.masteryLevel >= 10 || !!skill.isAwakened;
                    const icon = getSkillDisplayIcon(skillId);
                    const name = localizedSkillName(skillId, skill);

                    return (
                      <button
                        key={skillId}
                        type="button"
                        onClick={() => {
                          if (!selectedSkillId) setDetailCollapsed(false);
                          setSelectedSkillId(skillId);
                        }}
                        className={`relative flex h-14 w-full flex-col items-center justify-center rounded-xl border p-1 text-center transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-950/50 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                            : 'border-[#44403c] bg-[#292524] hover:bg-[#342f2c]'
                        }`}
                      >
                        <span className="text-xl leading-none">{icon}</span>
                        <span className="truncate w-full text-[9px] font-bold text-stone-200 mt-1">
                          {name}
                        </span>

                        {/* Level badge */}
                        <span className="absolute top-1 left-1 text-[8px] font-mono font-bold text-amber-300 leading-none">
                          Lv.{skill.masteryLevel}
                        </span>

                        {/* Equipped badge */}
                        {isEquip && (
                          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-emerald-400" title="퀵바 장착 중" />
                        )}

                        {/* Awakening star */}
                        {isAwak && (
                          <span className="absolute bottom-1 right-1 text-[8px] leading-none text-amber-300">
                            ✨
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
              )}
            </div>

            {/* Right Column: Selected Skill Details & Specialization */}
            <div className="w-full sm:w-72 flex flex-col justify-between overflow-y-auto space-y-3">
              {!activePlayerSkill ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[#44403c] bg-[#292524] p-4 text-center text-xs text-stone-400">
                  <p>퀘스트 보상으로 첫 스킬을 습득하면<br />이곳에서 숙련도와 특화를 관리할 수 있습니다.</p>
                </div>
              ) : (
              <>
              <div className="space-y-3">
                <div className="rounded-xl border border-[#44403c] bg-[#292524] p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{activeDisplayIcon}</span>
                      <div>
                        <b className="text-xs text-amber-200">{activeDisplayName}</b>
                        <span className="block text-[9px] text-stone-400">
                          {activeCategory === 'attack' ? '공격 스킬' : activeCategory === 'defense' ? '방어 스킬' : '보조/소환 스킬'}
                        </span>
                      </div>
                    </div>
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-mono font-bold text-amber-300">
                      Lv.{activePlayerSkill.masteryLevel}
                    </span>
                  </div>

                  {/* Mastery EXP Bar */}
                  <div className="space-y-0.5 pt-1">
                    <div className="flex justify-between text-[9px] text-stone-400 font-mono">
                      <span>숙련도 경험치 (전투 시 +1)</span>
                      <span>
                        {isMaxMastery ? 'MAX' : `${activePlayerSkill.masteryExp} / ${expRequired}`}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#1c1917] overflow-hidden border border-[#44403c]">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
                        style={{
                          width: `${isMaxMastery ? 100 : Math.min(100, (activePlayerSkill.masteryExp / expRequired) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <p className="i18n-card-text text-[10px] text-stone-300 leading-snug pt-1">
                    {activeFusedDef
                      ? tContent(`fused.${activeFusedDef.id}.${isAwakened ? 'desc2' : 'desc1'}`)
                      : activeBaseAction
                        ? tContent(`baseAction.${activeBaseAction.id}.desc`)
                        : ''}
                  </p>
                </div>

                {/* Lv.20 1-of-3 Specialization Selector */}
                <div className="rounded-xl border border-amber-500/40 bg-[#292524] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <b className="text-xs text-amber-300 flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" /> Lv.20 (1/3)
                    </b>
                    {activePlayerSkill.chosenSpecialization && (
                      <button
                        type="button"
                        onClick={() => onResetModularSpecialization?.(effectiveSelectedSkillId)}
                        className="text-[9px] text-rose-300 hover:text-rose-200 underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <RotateCcw className="h-2.5 w-2.5" /> Reset
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {specOptions.map(opt => {
                      const isChosen = activePlayerSkill.chosenSpecialization === opt.id;
                      const hasChosenAny = !!activePlayerSkill.chosenSpecialization;
                      const canPick = isMaxMastery && !hasChosenAny;

                      return (
                        <div
                          key={opt.id}
                          className={`rounded-lg border p-2 text-left transition-all ${
                            isChosen
                              ? 'border-amber-400 bg-amber-950/60 shadow-[0_0_6px_rgba(245,158,11,0.4)]'
                              : 'border-[#44403c] bg-[#1c1917]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="i18n-card-text text-[11px] font-bold text-stone-200 truncate">
                              {tContent(`spec.${opt.id}.name`)}
                            </span>
                            {isChosen ? (
                              <span className="text-[9px] font-bold text-amber-300 whitespace-nowrap">{t('skillModal.selected')}</span>
                            ) : canPick ? (
                              <button
                                type="button"
                                onClick={() => onSpecializeModularSkill?.(effectiveSelectedSkillId, opt.id)}
                                className="rounded bg-amber-600 px-2 py-0.5 text-[9px] font-bold text-stone-900 hover:bg-amber-500 active:scale-95 whitespace-nowrap"
                              >
                                {t('skillModal.equip')}
                              </button>
                            ) : null}
                          </div>
                          <p className="i18n-card-text text-[9px] text-stone-400 leading-tight line-clamp-2">{tContent(`spec.${opt.id}.desc`)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Equip / Unequip Action */}
              <div className="pt-2">
                <Button
                  type="button"
                  variant={isEquipped ? 'secondary' : 'default'}
                  onClick={() => onEquipModularSkill?.(effectiveSelectedSkillId, 0)}
                  className={`w-full min-h-10 text-xs font-bold shadow ${
                    isEquipped ? 'bg-stone-700 text-stone-200 hover:bg-stone-600' : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  }`}
                >
                  {isEquipped ? '✓ 퀵바에서 장착 해제' : '⚡ 전투 퀵바에 장착 (최대 3슬롯)'}
                </Button>
              </div>
              </>
              )}
            </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SkillTreeModal;
