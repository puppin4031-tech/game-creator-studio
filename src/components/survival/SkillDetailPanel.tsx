import { X } from 'lucide-react';
import {
  BASE_ACTIONS,
  FUSED_SKILLS_MAP,
  computeSkillCombatStats,
  expRequiredForMasteryLevel,
  getSkillDisplayIcon,
  type BaseActionId,
  type PlayerModularSkill,
} from '@/data/modularSkills';
import { useLanguage } from '@/i18n/LanguageContext';

export interface SkillDetailPanelProps {
  skillId: string | null;
  playerSkill?: PlayerModularSkill;
  weaponAtk?: number;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onClose?: () => void;
  compact?: boolean;
}

/**
 * Reusable Carved-Wood & Stone Pixel-Art Skill Detail Panel.
 * - Sticky collapsible header/body inside SkillTreeModal ([내 스킬]) & SkillSettingsModal.
 * - Dismissible Quick Info Popup card inside RightSkillDrawer (long-press / [i] button).
 */
export default function SkillDetailPanel({
  skillId,
  playerSkill,
  weaponAtk = 0,
  collapsed = false,
  onToggleCollapse,
  onClose,
  compact = false,
}: SkillDetailPanelProps) {
  const { t, tContent } = useLanguage();

  if (!skillId) {
    return (
      <div className="rounded-xl border-2 border-[#2b1d14] bg-[#292524] px-3 py-2 text-[11px] text-stone-400 text-center">
        {t('skillInfo.selectHint')}
      </div>
    );
  }

  const baseAction = BASE_ACTIONS[skillId as BaseActionId];
  const fusedDef = FUSED_SKILLS_MAP[skillId];
  if (!baseAction && !fusedDef) return null;

  const stats = computeSkillCombatStats(skillId, playerSkill, weaponAtk);
  const level = playerSkill?.masteryLevel ?? 1;
  const exp = playerSkill?.masteryExp ?? 0;
  const isMaxMastery = level >= 20;
  const expReq = expRequiredForMasteryLevel(level);
  const expPct = isMaxMastery ? 100 : Math.min(100, Math.round((exp / expReq) * 100));

  const icon = getSkillDisplayIcon(skillId);
  const displayName = fusedDef
    ? tContent(`fused.${fusedDef.id}.${stats.isAwakened ? 'name2' : 'name1'}`)
    : tContent(`baseAction.${baseAction!.id}.name`);
  const description = fusedDef
    ? tContent(`fused.${fusedDef.id}.${stats.isAwakened ? 'desc2' : 'desc1'}`)
    : tContent(`baseAction.${baseAction!.id}.desc`);

  const categoryLabel =
    stats.category === 'attack'
      ? t('skillInfo.catAttack')
      : stats.category === 'defense'
        ? t('skillInfo.catDefense')
        : t('skillInfo.catBuff');

  const categoryBadgeClass =
    stats.category === 'attack'
      ? 'bg-rose-950/80 text-rose-300 border-rose-500/50'
      : stats.category === 'defense'
        ? 'bg-sky-950/80 text-sky-300 border-sky-500/50'
        : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50';

  // Primary 1-line summary value for the collapsed header bar
  const summaryStat =
    stats.category === 'attack'
      ? `${t('skillInfo.attackPower')} ${stats.attackPower}`
      : stats.category === 'defense'
        ? `${t('skillInfo.shield')} ${stats.shieldHp} · ${t('skillInfo.dmgReduce')} ${stats.drPct}%`
        : stats.summonKind
          ? `${t('skillInfo.summonAtk')} ${stats.summonAtk} · ${t('skillInfo.secUnit', { sec: stats.durationSec })}`
          : `${t('skillInfo.buffAtk')} +${stats.atkBonusPct}% · ${t('skillInfo.secUnit', { sec: stats.durationSec })}`;

  const cdText = t('skillInfo.secUnit', { sec: stats.cooldownSec });

  const weaponBadge =
    stats.category !== 'attack'
      ? t('skillInfo.noWeaponReq')
      : stats.isAwakened
        ? t('skillInfo.weaponFree')
        : stats.requiresAmmoOrWeapon
          ? t('skillInfo.weaponReq')
          : t('skillInfo.noWeaponReq');

  const specId = playerSkill?.chosenSpecialization;
  const specName = specId ? tContent(`spec.${specId}.name`) : null;

  // Collapsed 1-line carved-wood bar
  if (collapsed && onToggleCollapse) {
    return (
      <div
        className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#2b1d14] bg-[#8b5a2b] px-2.5 py-1.5 text-xs text-amber-100 shadow-md [image-rendering:pixelated]"
        style={{
          boxShadow: 'inset 0 2px 0 0 #b3773b, inset 0 -2px 0 0 #5c3a1e',
        }}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
        >
          <span className="text-base leading-none shrink-0">{icon}</span>
          <b className="truncate text-[11px] text-amber-100">{displayName}</b>
          <span className="text-[10px] text-amber-200/90 whitespace-nowrap truncate">
            · {summaryStat} · {cdText}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="shrink-0 rounded border border-[#2b1d14] bg-[#3b281c] px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-[#4f3626] whitespace-nowrap cursor-pointer"
        >
          {t('skillInfo.expand')}
        </button>
      </div>
    );
  }

  return (
    <div
      className="rounded-xl border-2 border-[#2b1d14] bg-[#1f1a17] text-stone-100 shadow-lg overflow-hidden [image-rendering:pixelated]"
      style={{
        boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
      }}
    >
      {/* Carved-Wood Header */}
      <div
        className="flex items-center justify-between gap-2 border-b-2 border-[#2b1d14] bg-[#8b5a2b] px-2.5 py-1.5"
        style={{
          boxShadow: 'inset 0 2px 0 0 #b3773b, inset 0 -2px 0 0 #5c3a1e',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#201913] text-lg leading-none shadow-inner">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <b className="text-xs font-extrabold text-amber-100 truncate max-w-[140px]">
                {displayName}
              </b>
              <span className={`rounded border px-1 py-0.2 text-[9px] font-bold whitespace-nowrap ${categoryBadgeClass}`}>
                {categoryLabel}
              </span>
              {stats.isAwakened && (
                <span className="text-[10px] leading-none" title="Lv.10+">
                  ✨
                </span>
              )}
            </div>
            <span className="block text-[9px] font-mono text-amber-200/90 leading-tight">
              {t('skillInfo.mastery', { lv: level })} · {t('skillInfo.cooldown')} {cdText}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded border border-[#2b1d14] bg-[#3b281c] px-2 py-1 text-[10px] font-bold text-amber-200 hover:bg-[#4f3626] whitespace-nowrap cursor-pointer"
            >
              {t('skillInfo.collapse')}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('dock.close')}
              className="flex h-7 w-7 items-center justify-center rounded border border-[#2b1d14] bg-[#3b281c] text-amber-200 hover:bg-[#4f3626] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className={compact ? 'p-2 space-y-2' : 'p-2.5 space-y-2'}>
        {/* Description */}
        <p className="i18n-card-text text-[11px] leading-snug text-stone-200">
          {description}
        </p>

        {/* Compact Combat Stats Grid */}
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          {stats.category === 'attack' && (
            <>
              <div className="rounded border border-[#3d2f24] bg-[#14110f] px-2 py-1">
                <span className="block text-[9px] text-stone-400">{t('skillInfo.attackPower')}</span>
                <b className="font-mono text-xs text-rose-300">
                  {stats.attackPower}
                  {stats.splashPower > 0 ? ` (${t('skillInfo.splashDmg')} ${stats.splashPower})` : ''}
                </b>
              </div>
              <div className="rounded border border-[#3d2f24] bg-[#14110f] px-2 py-1">
                <span className="block text-[9px] text-stone-400">
                  {t('skillInfo.cooldown')} · {t('skillInfo.critRate')}
                </span>
                <b className="font-mono text-xs text-amber-300">
                  {cdText} · {stats.critChancePct}%
                </b>
              </div>
            </>
          )}

          {stats.category === 'defense' && (
            <>
              <div className="rounded border border-[#3d2f24] bg-[#14110f] px-2 py-1">
                <span className="block text-[9px] text-stone-400">
                  {t('skillInfo.shield')} · {t('skillInfo.dmgReduce')}
                </span>
                <b className="font-mono text-xs text-sky-300">
                  {stats.shieldHp} · {stats.drPct}%
                </b>
              </div>
              <div className="rounded border border-[#3d2f24] bg-[#14110f] px-2 py-1">
                <span className="block text-[9px] text-stone-400">
                  {t('skillInfo.duration')} · {t('skillInfo.cooldown')}
                </span>
                <b className="font-mono text-xs text-amber-300">
                  {t('skillInfo.secUnit', { sec: stats.durationSec })} · {cdText}
                </b>
              </div>
              {(stats.thornsPct > 0 || stats.undying) && (
                <div className="col-span-2 flex flex-wrap gap-1">
                  {stats.thornsPct > 0 && (
                    <span className="rounded bg-purple-950/70 border border-purple-500/40 px-1.5 py-0.5 text-[9px] font-bold text-purple-200">
                      🪞 {t('skillInfo.thorns')} {stats.thornsPct}%
                    </span>
                  )}
                  {stats.undying && (
                    <span className="rounded bg-rose-950/70 border border-rose-500/40 px-1.5 py-0.5 text-[9px] font-bold text-rose-200">
                      💀 {t('skillInfo.undying')}
                    </span>
                  )}
                </div>
              )}
            </>
          )}

          {stats.category === 'buff' && (
            <>
              <div className="rounded border border-[#3d2f24] bg-[#14110f] px-2 py-1">
                <span className="block text-[9px] text-stone-400">
                  {stats.summonKind ? t('skillInfo.summonAtk') : t('skillInfo.buffAtk')}
                </span>
                <b className="font-mono text-xs text-emerald-300">
                  {stats.summonKind
                    ? `${stats.summonAtk} (+${stats.atkBonusPct}%)`
                    : `+${stats.atkBonusPct}% · ${t('skillInfo.buffSpd')} +${stats.speedBonusPct}%`}
                </b>
              </div>
              <div className="rounded border border-[#3d2f24] bg-[#14110f] px-2 py-1">
                <span className="block text-[9px] text-stone-400">
                  {t('skillInfo.duration')} · {t('skillInfo.cooldown')}
                </span>
                <b className="font-mono text-xs text-amber-300">
                  {t('skillInfo.secUnit', { sec: stats.durationSec })} · {cdText}
                </b>
              </div>
            </>
          )}
        </div>

        {/* Weapon Requirement + Mastery Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[9px]">
            <span
              className={`rounded px-1.5 py-0.5 font-bold truncate ${
                stats.isAwakened
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : stats.requiresAmmoOrWeapon
                    ? 'bg-stone-800 text-stone-300 border border-stone-600'
                    : 'bg-emerald-950/60 text-emerald-300 border border-emerald-600/40'
              }`}
            >
              {weaponBadge}
            </span>
            <span className="font-mono text-stone-400 shrink-0">
              {isMaxMastery ? 'MAX' : `${exp}/${expReq} EXP`}
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#14110f] border border-[#3d2f24]">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
              style={{ width: `${expPct}%` }}
            />
          </div>

          {/* Active Lv.20 Specialization or Upcoming Milestone */}
          <div className="text-[9px] text-amber-200/90 truncate">
            {specName
              ? `👑 ${t('skillInfo.specActive', { name: specName })}`
              : level < 10
                ? `✨ ${t('skillInfo.nextAwaken')}`
                : `👑 ${t('skillInfo.nextSpec')}`}
          </div>
        </div>
      </div>
    </div>
  );
}
