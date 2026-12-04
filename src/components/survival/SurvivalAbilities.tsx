import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, Volume2, Zap, Hammer, Tent, PawPrint, Users, PackageCheck, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ACTIVE_SKILLS, PALISADE_COST, RECRUIT_COST, RESCUE_COST, TAME_COST, WORK_MS, type ActiveSkill, type Companion } from '@/lib/survival/abilities';
import { OUTPOST_COST } from '@/lib/survival/bases';
import { ITEMS } from '@/lib/survival/items';
import { getSkillVfxMeta, type UnifiedSkillVfxKind } from '@/data/modularSkills';
import type { Stack } from '@/lib/survival/types';

const materials = (cost: Stack[]) => cost.map(s => `${ITEMS[s.itemId]?.name ?? s.itemId} ${s.count}`).join(' · ');
const icons: Record<string, typeof Zap> = { stone_barrage: Zap, roar: Volume2, ember_scatter: Flame };

export function SkillControls({ known, cooldowns, ready, onUse }: { known: string[]; cooldowns?: Record<string, number>; ready: boolean; onUse: (id: ActiveSkill) => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return <div className="grid grid-cols-1 gap-2">{(Object.keys(ACTIVE_SKILLS) as ActiveSkill[]).filter(id => known.includes(id)).map(id => {
    const def = ACTIVE_SKILLS[id]; const Icon = icons[id] ?? Zap;
    const wait = Math.max(0, Math.ceil(((cooldowns?.[id] ?? 0) - now) / 1000));
    return <Button key={id} variant="outline" disabled={!ready || wait > 0} className="pixel-btn h-11 justify-start" onClick={() => onUse(id)}><Icon className="!h-5 !w-5" />{def.name}{wait > 0 && <span className="ml-auto">{wait}초</span>}</Button>;
  })}</div>;
}

export function ConstructionControls({ known, palisade, outpost, ready, onBuild, onMoveOutpost }: { known: string[]; palisade?: boolean; outpost: boolean; ready: boolean; onBuild: (id: 'palisade' | 'outpost') => void; onMoveOutpost: () => void }) {
  return <div className="space-y-2">{(['palisade', 'outpost'] as const).filter(id => known.includes(id)).map(id => {
    const built = id === 'palisade' ? palisade : outpost; const Icon = id === 'palisade' ? Hammer : Tent;
    return <div key={id} className="border-t border-border pt-2 text-xs"><p>{materials(id === 'palisade' ? PALISADE_COST : OUTPOST_COST)}</p>{id === 'outpost' && built ? <Button variant="outline" className="mt-1 min-h-11 h-auto w-full whitespace-normal py-2" disabled={!ready} onClick={() => {
      if (window.confirm(`전진기지를 현재 GPS 위치로 옮길까요?\n기존 위치의 전진기지는 사라지고 공용 창고는 유지됩니다.\n이동 재료: ${materials(OUTPOST_COST)}`)) onMoveOutpost();
    }}><MapPin />현재 위치로 전진기지 옮기기</Button> : <Button variant="outline" className="mt-1 h-11 w-full" disabled={!ready || !!built} onClick={() => onBuild(id)}><Icon />{built ? '설치 완료' : id === 'palisade' ? '본거지에 목책 설치' : '현재 위치에 전진기지 설치'}</Button>}</div>;
  })}</div>;
}

export function CompanionControls({ known, companions, ready, rescueTokens, onRecruit, onCollect, wolves, onTame }: { known: string[]; companions: Companion[]; ready: boolean; rescueTokens: number; onRecruit: (id: 'gatherer' | 'rescued') => void; onCollect: () => void; wolves: { id: string; name: string; hp: number }[]; onTame: (id: string) => void }) {
  return <div className="space-y-3 text-xs">
    {known.includes('wolf_taming') && <div><b>늑대 길들이기</b><p>{materials(TAME_COST)}</p>{wolves.map(w => <Button key={w.id} className="mt-1 h-11 w-full" variant="outline" disabled={!ready} onClick={() => onTame(w.id)}><PawPrint />{w.name} · 체력 {w.hp} · 길들이기</Button>)}{!wolves.length && <p className="text-muted-foreground">25m 안에 일반 늑대가 없습니다.</p>}</div>}
    {known.includes('recruitment') && <div><p>{materials(RECRUIT_COST)}</p><Button variant="outline" className="h-11 w-full" disabled={!ready} onClick={() => onRecruit('gatherer')}><Users />샤먼 곁에서 NPC 모집</Button></div>}
    {known.includes('rescue') && <div><p>{materials(RESCUE_COST)} · 구조 기회 {rescueTokens}/2</p><Button variant="outline" className="h-11 w-full" disabled={!ready || rescueTokens < 1} onClick={() => onRecruit('rescued')}><Users />본거지에서 포로 구출</Button></div>}
    {companions.map(c => <div key={c.id} className="flex items-center justify-between border-b border-border py-2"><b>{c.name}</b><span>{c.kind === 'wolf' ? '공격 +3' : Date.now() - c.lastWorkAt >= WORK_MS ? '재료 수령 가능' : '거점 작업 중'}</span></div>)}
    {companions.some(c => c.kind !== 'wolf') && <Button variant="outline" className="h-11 w-full" disabled={!ready} onClick={onCollect}><PackageCheck />본거지 작업 재료 받기</Button>}
  </div>;
}

/**
 * Crash-proof universal on-map Skill Effect ring & particle burst
 * Supports ALL legacy ActiveSkills, all 4 Base Actions, and all 22+ Fused Skills!
 */
export function SkillEffect({
  id,
  stamp,
  radius,
  label,
  icon,
  color,
  vfxKind,
}: {
  id: string;
  stamp: number;
  radius: number;
  label?: string;
  icon?: string;
  color?: string;
  vfxKind?: UnifiedSkillVfxKind;
}) {
  const reduced = useReducedMotion();
  const meta = getSkillVfxMeta(id);
  const effColor = color ?? meta.color;
  const effIcon = icon ?? meta.icon;
  const effLabel = label ?? meta.label;
  const effKind = vfxKind ?? meta.vfxKind;

  const visualRadius = Math.max(44, Math.min(115, radius * 0.85));
  const particleCount = effKind === 'fire' || effKind === 'sun' || effKind === 'holy' ? 10 : 8;
  const particles = Array.from({ length: particleCount }, (_, i) => {
    const angle = (i / particleCount) * Math.PI * 2;
    return {
      dx: Math.cos(angle) * visualRadius * 0.9,
      dy: Math.sin(angle) * visualRadius * 0.9,
    };
  });

  const isSpinning = effKind === 'wind' || effKind === 'turret' || effKind === 'soul' || effKind === 'water';
  const isShieldLike = effKind === 'guard' || effKind === 'shield' || effKind === 'ice' || effKind === 'holy';

  return (
    <div key={stamp} aria-hidden className="pointer-events-none absolute left-0 top-0 z-50">
      {/* Primary Expanding Elemental Ring */}
      <motion.div
        initial={{ opacity: 0.95, scale: reduced ? 1 : 0.25, rotate: 0 }}
        animate={{
          opacity: 0,
          scale: isShieldLike ? 1.05 : 1.25,
          rotate: isSpinning ? 180 : 0,
        }}
        transition={{ duration: 0.85, ease: 'easeOut' }}
        className="pointer-events-none absolute flex items-center justify-center rounded-full"
        style={{
          width: visualRadius * 2,
          height: visualRadius * 2,
          left: -visualRadius,
          top: -visualRadius,
          border: `3px ${isShieldLike ? 'solid' : 'dashed'} ${effColor}`,
          backgroundColor: `${effColor}28`,
          boxShadow: `0 0 22px ${effColor}aa, inset 0 0 14px ${effColor}66`,
        }}
      />

      {/* Secondary Inner Shockwave */}
      {!reduced && (
        <motion.div
          initial={{ opacity: 0.85, scale: 0.4 }}
          animate={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.65, delay: 0.08, ease: 'easeOut' }}
          className="pointer-events-none absolute rounded-full"
          style={{
            width: visualRadius * 1.4,
            height: visualRadius * 1.4,
            left: -visualRadius * 0.7,
            top: -visualRadius * 0.7,
            border: `2px solid ${effColor}`,
          }}
        />
      )}

      {/* Radial Pixel Particles */}
      {!reduced &&
        particles.map((pt, idx) => (
          <motion.span
            key={idx}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: pt.dx, y: pt.dy, opacity: 0, scale: 0.25 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm"
            style={{
              backgroundColor: effColor,
              boxShadow: `0 0 6px ${effColor}`,
            }}
          />
        ))}

      {/* Center Skill Emblem & Floating Cast Name */}
      <motion.div
        initial={{ scale: 0.6, opacity: 1, y: 0 }}
        animate={{ scale: [0.7, 1.3, 1.05], opacity: [1, 1, 0], y: -28 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="pointer-events-none absolute left-0 top-0 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
      >
        <span
          className="text-3xl leading-none"
          style={{ filter: `drop-shadow(0 0 10px ${effColor})` }}
        >
          {effIcon}
        </span>
        <span
          className="whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-black text-white shadow-md"
          style={{
            backgroundColor: 'rgba(15, 12, 10, 0.9)',
            borderColor: effColor,
            textShadow: `0 0 6px ${effColor}`,
          }}
        >
          {effLabel}
        </span>
      </motion.div>
    </div>
  );
}
