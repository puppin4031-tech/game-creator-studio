import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Info, Settings, Plus } from 'lucide-react';
import {
  type ModularSkillsSaveState,
  FUSED_SKILLS_MAP,
  getSkillDisplayName,
  getSkillDisplayIcon,
  getSkillCooldownMs,
} from '@/data/modularSkills';
import type { ActiveFoodBuff } from '@/lib/survival/culinary';
import { useLanguage } from '@/i18n/LanguageContext';
import SkillDetailPanel from './SkillDetailPanel';

export interface RightSkillDrawerProps {
  modularSkills?: ModularSkillsSaveState;
  cooldowns?: Record<string, number>;
  activeBuffs?: ActiveFoodBuff[];
  weaponAtk?: number;
  ready: boolean;
  onUseSkill: (skillId: string) => void;
  onOpenSettings: (initialTargetSlot?: 0 | 1 | 2) => void;
}

const STORAGE_KEY = 'colonion_skill_drawer_open';
const LONG_PRESS_MS = 400;

/**
 * Right-Edge Collapsible Wooden Skill Drawer (3 Skill Slots + [i] Info + Settings)
 * - Single-tap on Skill 1/2/3: instant cast during combat.
 * - Long-press (~400ms) on any equipped slot OR tap [i]: opens a compact, dismissible
 *   Skill Info Popup in the safe center-lower zone (never overlapping Top-Left HP/Hunger).
 * - Displays live active Defense/Buff/Summon countdown pills right above the drawer.
 */
export default function RightSkillDrawer({
  modularSkills,
  cooldowns = {},
  activeBuffs = [],
  weaponAtk = 0,
  ready,
  onUseSkill,
  onOpenSettings,
}: RightSkillDrawerProps) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const [now, setNow] = useState(Date.now());
  const [infoSkillId, setInfoSkillId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  // 3 explicit slots: fallback to first 3 equippedSkillIds if not yet initialized
  const slots: [string | null, string | null, string | null] = modularSkills?.equippedSkillSlots ?? [
    modularSkills?.equippedSkillIds?.[0] ?? null,
    modularSkills?.equippedSkillIds?.[1] ?? null,
    modularSkills?.equippedSkillIds?.[2] ?? null,
  ];

  const liveSkillBuffs = activeBuffs.filter(
    b => b.expiresAt > now && (b.id.startsWith('skill-defense-') || b.id.startsWith('skill-buff-'))
  );

  const hasActiveCooldown =
    (isOpen && slots.some(id => id && (cooldowns[id] ?? 0) > Date.now())) ||
    liveSkillBuffs.length > 0;

  useEffect(() => {
    if (!hasActiveCooldown) return;
    setNow(Date.now());
    const id = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [hasActiveCooldown, cooldowns, activeBuffs]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const toggleOpen = () => {
    setIsOpen(prev => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startLongPress = (skillId: string) => {
    clearLongPress();
    longPressFiredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      setInfoSkillId(skillId);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(25);
      }
    }, LONG_PRESS_MS);
  };

  const toggleHeaderInfo = () => {
    if (infoSkillId) {
      setInfoSkillId(null);
      return;
    }
    const firstEquipped = slots.find(id => id && modularSkills?.unlockedSkills?.[id]) ?? null;
    if (firstEquipped) {
      setInfoSkillId(firstEquipped);
    } else {
      onOpenSettings(0);
    }
  };

  const inspectedSkill = infoSkillId ? modularSkills?.unlockedSkills?.[infoSkillId] : undefined;

  return (
    <>
      {/* Safe Center-Lower Dismissible Skill Info Popup (Never overlaps Top-Left HP/Hunger) */}
      <AnimatePresence>
        {infoSkillId && inspectedSkill && (
          <>
            <div
              className="fixed inset-0 z-[1140] bg-black/30"
              onClick={() => setInfoSkillId(null)}
              aria-hidden
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="fixed bottom-[calc(9.5rem+env(safe-area-inset-bottom))] left-1/2 z-[1150] w-[calc(100%-1.5rem)] max-w-xs -translate-x-1/2 font-pixel"
              onClick={e => e.stopPropagation()}
            >
              <SkillDetailPanel
                skillId={infoSkillId}
                playerSkill={inspectedSkill}
                weaponAtk={weaponAtk}
                onClose={() => setInfoSkillId(null)}
                compact
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <aside
        aria-label={t('skillDrawer.aria')}
        className="fixed right-0 bottom-[calc(4.85rem+env(safe-area-inset-bottom))] z-[1050] flex flex-col items-end gap-1 font-pixel select-none pointer-events-auto [image-rendering:pixelated]"
      >
        {/* Live Active Defense / Buff / Summon Status Pills (with ticking countdown) */}
        {liveSkillBuffs.length > 0 && (
          <div className="flex flex-wrap justify-end gap-1 pr-1.5 max-w-[260px] pointer-events-none">
            {liveSkillBuffs.map(b => {
              const secLeft = Math.max(1, Math.ceil((b.expiresAt - now) / 1000));
              const isDef = b.id.startsWith('skill-defense-');
              const isSummon = !!b.effects.summonKind;
              return (
                <span
                  key={b.id}
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold shadow-md backdrop-blur-xs whitespace-nowrap ${
                    isDef
                      ? 'border-sky-400/70 bg-sky-950/90 text-sky-200'
                      : isSummon
                        ? 'border-purple-400/70 bg-purple-950/90 text-purple-200'
                        : 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200'
                  }`}
                >
                  <span>{b.icon}</span>
                  {isDef && (b.effects.shieldHp ?? 0) > 0 && <span>🧱{b.effects.shieldHp}</span>}
                  {isDef && (b.effects.drPct ?? 0) > 0 && <span>-{b.effects.drPct}%</span>}
                  {isDef && b.effects.undying && <span>💀</span>}
                  {!isDef && isSummon && <span>⚔️{b.effects.summonAtk}</span>}
                  {!isDef && !isSummon && (b.effects.atkBonusPct ?? 0) > 0 && (
                    <span>+{b.effects.atkBonusPct}%</span>
                  )}
                  <span className="font-mono text-amber-300">{secLeft}s</span>
                </span>
              );
            })}
          </div>
        )}

        <div className="flex items-center">
          {/* Horizontal Slide-Out Wooden Tray */}
          <AnimatePresence initial={false}>
            {isOpen && (
              <motion.div
                initial={{ x: 200, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 200, opacity: 0 }}
                transition={{ type: 'spring', damping: 24, stiffness: 280 }}
                className="flex items-center gap-1.5 rounded-l-2xl border-y-3 border-l-3 border-[#2b1d14] bg-[#8b5a2b] p-1.5 shadow-[-4px_4px_12px_rgba(0,0,0,0.65)]"
                style={{
                  boxShadow: 'inset 0 2px 0 0 #b3773b, inset 0 -2px 0 0 #5c3a1e, -4px 4px 12px rgba(0,0,0,0.6)',
                }}
              >
                {/* [⚙️] Settings + Tiny [i] Quick Info Toggle Column */}
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenSettings()}
                    className="pixel-btn flex h-7 w-9 items-center justify-center rounded-lg border-2 border-[#2b1d14] bg-[#4a3f35] text-amber-200 shadow-[inset_0_1px_0_0_#6b5d4f] hover:bg-[#594d42] active:translate-y-[1px]"
                    title={t('skillDrawer.settingsTitle')}
                    aria-label={t('skillDrawer.settingsTitle')}
                  >
                    <Settings className="h-3.5 w-3.5 drop-shadow text-amber-200" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleHeaderInfo}
                    className={`pixel-btn flex h-4.5 w-9 items-center justify-center rounded-md border border-[#2b1d14] text-[9px] font-black transition-colors cursor-pointer ${
                      infoSkillId
                        ? 'bg-amber-400 text-[#2b1d14]'
                        : 'bg-[#3b281c] text-amber-200 hover:bg-[#4f3626]'
                    }`}
                    title={t('skillInfo.infoBtn')}
                    aria-label={t('skillInfo.infoBtn')}
                  >
                    <Info className="h-3 w-3" />
                  </button>
                </div>

                {/* 3 Active Skill Slots (48x48px) */}
                <div className="flex items-center gap-1.5">
                  {([0, 1, 2] as const).map(index => {
                    const skillId = slots[index];
                    const playerSkill = skillId ? modularSkills?.unlockedSkills?.[skillId] : undefined;
                    const fusedDef = skillId ? FUSED_SKILLS_MAP[skillId] : undefined;
                    const elemColor = fusedDef?.elementColor ?? '#f59e0b';
                    const level = playerSkill?.masteryLevel ?? 1;
                    const isAwakened = level >= 10 || !!playerSkill?.isAwakened;

                    // Cooldown calculation
                    const cdTotal = skillId ? getSkillCooldownMs(skillId, playerSkill) : 10_000;
                    const left = skillId ? Math.max(0, (cooldowns[skillId] ?? 0) - now) : 0;
                    const frac = Math.min(1, left / cdTotal);
                    const onCooldown = left > 0;

                    if (!skillId || !playerSkill) {
                      return (
                        <button
                          key={`slot-empty-${index}`}
                          type="button"
                          onClick={() => onOpenSettings(index)}
                          className="relative flex h-12 w-12 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#4a3828] bg-[#201913] text-stone-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] hover:border-amber-500/70 hover:bg-[#2b221a] hover:text-amber-200 active:scale-95 transition-all cursor-pointer"
                          title={t('skillDrawer.emptyTitle', { slot: index + 1 })}
                        >
                          <span className="absolute top-1 left-1.5 text-[8px] font-mono font-bold text-stone-500 leading-none">
                            {index + 1}
                          </span>
                          <Plus className="h-5 w-5 opacity-70 drop-shadow" />
                          <span className="i18n-micro-label text-[7px] text-stone-500 font-bold leading-none mt-0.5 whitespace-nowrap truncate max-w-full px-0.5">
                            {t('skillDrawer.empty')}
                          </span>
                        </button>
                      );
                    }

                    const icon = getSkillDisplayIcon(skillId);
                    const displayName = getSkillDisplayName(skillId, playerSkill);

                    return (
                      <button
                        key={`slot-${index}-${skillId}`}
                        type="button"
                        onPointerDown={() => startLongPress(skillId)}
                        onPointerUp={clearLongPress}
                        onPointerLeave={clearLongPress}
                        onPointerCancel={clearLongPress}
                        onContextMenu={e => {
                          e.preventDefault();
                          setInfoSkillId(skillId);
                        }}
                        onClick={() => {
                          if (longPressFiredRef.current) {
                            longPressFiredRef.current = false;
                            return;
                          }
                          if (!ready || onCooldown) return;
                          onUseSkill(skillId);
                        }}
                        className={`relative flex h-12 w-12 flex-col items-center justify-center overflow-hidden rounded-xl border-2 bg-[#201913] shadow-[inset_0_1px_2px_rgba(255,255,255,0.1),0_2px_4px_rgba(0,0,0,0.5)] transition-transform active:scale-95 cursor-pointer ${
                          !ready || onCooldown ? 'opacity-85' : ''
                        } ${
                          isAwakened ? 'border-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.45)]' : ''
                        }`}
                        style={{
                          borderColor: isAwakened ? '#fbbf24' : elemColor,
                        }}
                        title={`${displayName} (Lv.${level}) · ${t('skillInfo.longPressHint')}`}
                      >
                        <span className="absolute top-1 left-1 text-[7px] font-mono font-bold text-amber-100/60 leading-none drop-shadow">
                          {index + 1}
                        </span>

                        {isAwakened && (
                          <span className="absolute top-0.5 right-0.5 text-[8px] leading-none drop-shadow">
                            ✨
                          </span>
                        )}

                        <span className="text-xl leading-none drop-shadow select-none">
                          {icon}
                        </span>

                        <span className="absolute bottom-0.5 right-1 text-[8px] font-mono font-black text-amber-200 leading-none drop-shadow">
                          Lv.{level}
                        </span>

                        {onCooldown && (
                          <>
                            <div
                              aria-hidden
                              className="absolute inset-0 bg-black/75 transition-all"
                              style={{ clipPath: `inset(${(1 - frac) * 100}% 0 0 0)` }}
                            />
                            <span className="absolute text-xs font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              {Math.ceil(left / 1000)}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Right-Wall Anchored Toggle Tab Handle */}
          <button
            type="button"
            onClick={toggleOpen}
            aria-expanded={isOpen}
            aria-label={isOpen ? t('skillDrawer.collapse') : t('skillDrawer.expand')}
            className={`flex h-14 w-6 items-center justify-center rounded-l-xl border-y-3 border-l-3 border-[#2b1d14] bg-[#8b5a2b] text-amber-100 shadow-[-3px_2px_6px_rgba(0,0,0,0.5)] hover:bg-[#9d6832] active:translate-x-[1px] transition-colors cursor-pointer ${
              !isOpen ? 'animate-pulse' : ''
            }`}
            style={{
              boxShadow: 'inset 0 2px 0 0 #b3773b, inset 0 -2px 0 0 #5c3a1e, -3px 2px 6px rgba(0,0,0,0.5)',
            }}
            title={isOpen ? t('skillDrawer.collapse') : t('skillDrawer.expand')}
          >
            <span className="text-xs font-black leading-none drop-shadow">
              {isOpen ? '▶' : '◀'}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
