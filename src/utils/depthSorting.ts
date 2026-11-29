import type { LatLng } from '@/lib/survival/types';
import { distanceM } from '@/lib/survival/geo';

/**
 * Base world scale at default zoom (zoom 17.5 -> metersPerPx ≈ 0.34).
 * Everything on the map (player, pets, tribe escorts, mobs, nodes, decorative props, landmarks, shrines, eggs, base)
 * is sized at 0.8x at default zoom and scales proportionally as the camera zooms in or out.
 */
export const BASE_WORLD_SCALE = 0.8;
export const DEFAULT_METERS_PER_PX = 0.34;

/**
 * Computes the unified world zoom scale factor from `metersPerPx`.
 * - At default zoom (`metersPerPx ≈ 0.34`): returns `0.8`.
 * - Zooming out (`metersPerPx` increases): shrinks proportionally with the terrain so distance perception is preserved.
 * - Zooming in (`metersPerPx` decreases): grows proportionally with the terrain.
 */
export function computeWorldZoomScale(metersPerPx: number): number {
  const safeMpp = Math.max(0.06, metersPerPx || DEFAULT_METERS_PER_PX);
  const ratio = DEFAULT_METERS_PER_PX / safeMpp;
  return Math.max(0.16, Math.min(2.4, BASE_WORLD_SCALE * ratio));
}

/**
 * Computes 2.5D RPG ground-anchored z-index based on latitude relative to map center.
 * South (lower latitude / closer to screen bottom) has higher z-index (rendered in front).
 * North (higher latitude / closer to screen top) has lower z-index (rendered behind).
 * Uses high-resolution latitude scaling (250,000 per degree ≈ 2.25 z-units per meter)
 * so nearby props, mobs, nodes, and characters sort accurately meter-by-meter.
 * Clamped strictly between 10 and 900.
 */
export function computeEntityZIndex(entityLat: number, centerLat: number): number {
  return Math.max(10, Math.min(900, 500 + Math.round((centerLat - entityLat) * 250000)));
}

/**
 * Checks if a target (player or mob) is occluded by a decorative prop / tree canopy.
 * When a player or mob stands behind a tree trunk (`targetLat >= treeLat - 1.8m`) within canopy radius,
 * the prop fades so the character or creature is never hidden behind foliage.
 */
export function isOccludedByCanopy(
  targetPos: LatLng | null | undefined,
  treePos: LatLng,
  maxOcclusionRadiusM = 16
): boolean {
  if (!targetPos) return false;
  const dist = distanceM(targetPos, treePos);
  if (dist > maxOcclusionRadiusM) return false;

  // 1 deg lat is ~111km, so 2m ~ 0.000018 deg
  const latDiff = targetPos.lat - treePos.lat;
  return latDiff >= -0.00002;
}

/**
 * Checks if either the player OR any visible creature is behind a prop's canopy/body.
 */
export function isAnyEntityOccludedByProp(
  playerPos: LatLng | null | undefined,
  mobPositions: LatLng[],
  propPos: LatLng,
  radiusM = 15
): boolean {
  if (isOccludedByCanopy(playerPos, propPos, radiusM)) return true;
  for (let i = 0; i < mobPositions.length; i++) {
    if (isOccludedByCanopy(mobPositions[i], propPos, radiusM * 0.85)) {
      return true;
    }
  }
  return false;
}
