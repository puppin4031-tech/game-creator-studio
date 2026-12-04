import React, { useEffect, useRef } from 'react';
import { Zap } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ObservedExpedition } from '@/lib/survival/expedition';
import { getTribeClass, type TribeClassId } from '@/data/tribeClasses';
import type { LatLng } from '@/lib/survival/types';
import { distanceM } from '@/lib/survival/geo';
import { PLAYER_SPRITE_HEIGHT } from '@/lib/survival/spriteMeta';
import { computeEntityZIndex } from '@/utils/depthSorting';
import CharacterSprite from './CharacterSprite';
import TribeSprite from './TribeSprite';
import { CombatImpact, expeditionActorPoint, freshCombatHit } from './ExpeditionCombat';
import { useLanguage } from '@/i18n/LanguageContext';

const SQUAD_CLASSES: TribeClassId[] = ['tank', 'ranged', 'gatherer', 'assassin'];
const STEP_INTERP_MS = 950;

export interface ExpeditionOverlayLayerProps {
  crew: ObservedExpedition;
  project: (p: LatLng) => { x: number; y: number };
  members?: number;
  tribeClass?: TribeClassId;
  worldScale?: number;
  centerLat?: number;
}

/**
 * Isolated, GPU-composited expedition overlay layer.
 * - Uses ref-driven RAF geographic interpolation between 1s simulation ticks so the marker
 *   glides smoothly without triggering parent re-renders or fighting MapLibre pan projections.
 * - Strictly stable React keys prevent sprite unmounting/remounting on combat hits.
 * - Pure GPU `translate3d` + `will-change: transform` + `backface-visibility: hidden` eliminates
 *   layout thrashing and compositor screen flicker.
 */
export const ExpeditionOverlayLayer = React.memo(function ExpeditionOverlayLayer({
  crew,
  project,
  members = 1,
  tribeClass,
  worldScale = 0.8,
  centerLat,
}: ExpeditionOverlayLayerProps) {
  const { tWorld } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const projectRef = useRef(project);
  projectRef.current = project;
  const worldScaleRef = useRef(worldScale);
  worldScaleRef.current = worldScale;

  // Smooth geographic interpolation between 1s ticks (ref-only, zero React state churn)
  const interpRef = useRef<{
    from: LatLng;
    to: LatLng;
    current: LatLng;
    startAt: number;
  }>({
    from: crew.pos,
    to: crew.pos,
    current: crew.pos,
    startAt: performance.now(),
  });

  const lastCrewPosRef = useRef<LatLng>(crew.pos);
  if (
    lastCrewPosRef.current.lat !== crew.pos.lat ||
    lastCrewPosRef.current.lng !== crew.pos.lng
  ) {
    const movedDistM = distanceM(lastCrewPosRef.current, crew.pos);
    // If teleported (>120m jump), snap immediately instead of sliding across the map
    const startFrom = movedDistM > 120 ? crew.pos : interpRef.current.current;
    interpRef.current = {
      from: startFrom,
      to: crew.pos,
      current: startFrom,
      startAt: performance.now(),
    };
    lastCrewPosRef.current = crew.pos;
  }

  // Keep a lightweight RAF loop ONLY while interpolating from -> to; updates only this marker's GPU transform.
  useEffect(() => {
    let rafId = 0;
    const isTargetEngaged = crew.target?.kind === 'creature';

    const step = (now: number) => {
      const state = interpRef.current;
      const elapsed = now - state.startAt;
      const t = isTargetEngaged ? 1 : Math.min(1, Math.max(0, elapsed / STEP_INTERP_MS));
      const lat = state.from.lat + (state.to.lat - state.from.lat) * t;
      const lng = state.from.lng + (state.to.lng - state.from.lng) * t;
      state.current = { lat, lng };

      const el = containerRef.current;
      if (el) {
        const pt = isTargetEngaged
          ? expeditionActorPoint(crew, projectRef.current)
          : projectRef.current(state.current);
        el.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -100%) scale(${worldScaleRef.current})`;
      }

      if (t < 1 && !isTargetEngaged) {
        rafId = requestAnimationFrame(step);
      }
    };

    if (
      !isTargetEngaged &&
      (interpRef.current.from.lat !== interpRef.current.to.lat ||
        interpRef.current.from.lng !== interpRef.current.to.lng)
    ) {
      rafId = requestAnimationFrame(step);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [crew.pos.lat, crew.pos.lng, crew.target?.kind, crew]);

  // Synchronously project current interpolated coord on render so MapLibre pans stay pixel-locked
  const isTargetEngaged = crew.target?.kind === 'creature';
  const pos = isTargetEngaged
    ? expeditionActorPoint(crew, project)
    : project(interpRef.current.current);
  const markerZIndex =
    centerLat !== undefined ? computeEntityZIndex(crew.pos.lat, centerLat) : 500;
  const hit = freshCombatHit(crew);
  const reduced = useReducedMotion();
  const isAmbacho = crew.mercenary === '암바초' || crew.mercenary?.includes('암바초');
  const activeClassId: TribeClassId = isAmbacho
    ? 'gatherer'
    : (crew.tribeClass ?? tribeClass ?? 'gatherer');
  const cls = activeClassId ? getTribeClass(activeClassId) : null;
  const target =
    crew.target?.kind === 'creature'
      ? project(crew.target)
      : hit
        ? project(hit.target)
        : null;
  const dx = target ? target.x - pos.x : 0;
  const dy = target ? target.y - pos.y : 0;
  const length = Math.hypot(dx, dy) || 1;
  const striking = !!hit;
  const since = hit ? Date.now() - hit.at : Infinity;
  const engageRadius = cls ? Math.max(10, cls.attackRangeM) : 10;
  const isWoodNode =
    crew.target?.kind === 'node' &&
    ((crew.target.type as string) === 'oak' || (crew.target.type as string) === 'pine');
  const tribeAct =
    since < 220
      ? 'attack'
      : crew.target && (!crew.manual || distanceM(crew.pos, crew.target) <= engageRadius)
        ? crew.target.kind === 'node'
          ? isWoodNode
            ? 'chop'
            : 'gather'
          : 'attack'
        : 'walk';
  const rapidStrike = cls?.id === 'assassin';
  const followerCount = Math.min(4, Math.max(0, (crew.members ?? members ?? 1) - 1));
  const faceLeft = target ? dx < 0 : crew.facing === -1;

  return (
    <div
      key="expedition-squad"
      ref={containerRef}
      data-expedition-marker
      className="pointer-events-none absolute left-0 top-0 flex w-28 flex-col items-center [will-change:transform] [backface-visibility:hidden]"
      style={{
        zIndex: markerZIndex,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -100%) scale(${worldScale})`,
        transformOrigin: 'center bottom',
      }}
    >
      <span className="absolute -top-5 whitespace-nowrap rounded bg-card/90 border border-border px-1.5 py-0.5 text-[10px] font-bold shadow-sm">
        {crew.mercenary
          ? `${cls ? `${cls.icon} ${tWorld(`tribe.${cls.id}` as any)}` : crew.mercenary}`
          : tWorld('squad.scouting')}{' '}
        · HP {crew.hp}
      </span>
      <motion.div
        key="expedition-actor"
        data-expedition-strike={hit?.at}
        className="relative"
        initial={false}
        animate={
          striking && !reduced
            ? rapidStrike
              ? {
                  x: [0, (dx / length) * 26, (-dx / length) * 6, (dx / length) * 28, 0],
                  y: [0, (dy / length) * 26, (-dy / length) * 6, (dy / length) * 28, 0],
                }
              : {
                  x: [0, (dx / length) * 28, (-dx / length) * 7, 0],
                  y: [0, (dy / length) * 28, (-dy / length) * 7, 0],
                }
            : { x: 0, y: 0 }
        }
        transition={
          rapidStrike
            ? { duration: 0.42, times: [0, 0.25, 0.5, 0.75, 1] }
            : { duration: 0.65, times: [0, 0.23, 0.6, 1] }
        }
      >
        <div
          style={{ transform: faceLeft ? 'scaleX(-1)' : undefined }}
          className="relative flex items-end justify-center"
        >
          {/* 리더 부족민 (대장) */}
          {crew.mercenary && (
            <TribeSprite
              action={tribeAct}
              tribeClass={activeClassId}
              height={52}
              frameOffset={0}
              memberIndex={0}
            />
          )}
          {/* 분대 동행 부족민들 */}
          {crew.mercenary &&
            Array.from({ length: followerCount }, (_, k) => {
              const squadClass =
                SQUAD_CLASSES[(k + (activeClassId === 'tank' ? 1 : 0)) % SQUAD_CLASSES.length];
              const followerAction =
                tribeAct === 'attack' ? (k % 2 === 1 ? 'attack' : 'idle') : tribeAct;
              const squadClsDef = getTribeClass(squadClass);
              return (
                <div
                  key={`squad-${k}`}
                  aria-hidden
                  className="pointer-events-none absolute bottom-0 opacity-95"
                  style={{
                    left:
                      k % 2 === 0
                        ? -18 - Math.floor(k / 2) * 16
                        : 18 + Math.floor(k / 2) * 16,
                    bottom: ((k + 1) % 2) * 3,
                  }}
                >
                  <div className="relative">
                    <span
                      style={{ transform: faceLeft ? 'scaleX(-1)' : undefined }}
                      className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-[9px] drop-shadow inline-block"
                    >
                      {squadClsDef.icon}
                    </span>
                    <TribeSprite
                      action={followerAction}
                      tribeClass={squadClass}
                      height={42}
                      frameOffset={k + 1}
                      memberIndex={k + 1}
                      speedMult={0.92 + k * 0.06}
                    />
                  </div>
                </div>
              );
            })}
          {crew.mercenary ? null : (
            <CharacterSprite
              height={PLAYER_SPRITE_HEIGHT}
              action={
                hit
                  ? 'attack'
                  : crew.target
                    ? crew.target.kind === 'node'
                      ? 'chop'
                      : 'attack'
                    : 'walk'
              }
            />
          )}
        </div>
        {hit && hit.counterDamage > 0 && (
          <CombatImpact stamp={hit.at} damage={hit.counterDamage} />
        )}
      </motion.div>
      {crew.target && (
        <Zap className="absolute right-1 top-6 !h-4 !w-4 animate-pulse text-primary" />
      )}
    </div>
  );
});

export default ExpeditionOverlayLayer;
