import type { LatLng } from '@/lib/survival/types';
import { haversineDistanceM } from '@/lib/survival/presence';

/** Minimum safe-zone immunity radius (meters) around Main Base and Forward Bases (Outposts). */
export const SAFE_ZONE_RADIUS_M = 50;

export interface SafeZoneMainBaseInput extends LatLng {
  /** Optional current base radius (e.g. BASE_LEVELS[level].radiusM or Divinity-expanded radius). */
  radiusM?: number;
}

export interface SafeZoneCircle {
  center: LatLng;
  radiusM: number;
  zoneType: 'base' | 'outpost';
}

export interface SafeZoneStatus {
  inSafeZone: boolean;
  zoneType: 'base' | 'outpost' | null;
  nearestDistanceM: number;
  nearestZone: SafeZoneCircle | null;
}

function normalizeForwardBases(
  forwardBases?: LatLng | readonly LatLng[] | null,
): readonly LatLng[] {
  if (!forwardBases) return [];
  if (Array.isArray(forwardBases)) return forwardBases;
  return [forwardBases as LatLng];
}

/**
 * Builds the active safe-zone circles for the player's Main Base and Forward Bases (Outposts).
 * Main Base uses `Math.max(SAFE_ZONE_RADIUS_M, currentBaseRadiusM)`; each Outpost uses `SAFE_ZONE_RADIUS_M` (50m).
 */
export function getSafeZoneCircles(
  mainBase?: SafeZoneMainBaseInput | null,
  forwardBases?: LatLng | readonly LatLng[] | null,
  currentBaseRadiusM?: number,
): SafeZoneCircle[] {
  const zones: SafeZoneCircle[] = [];
  if (mainBase) {
    const baseRadius = Math.max(
      SAFE_ZONE_RADIUS_M,
      currentBaseRadiusM ?? mainBase.radiusM ?? SAFE_ZONE_RADIUS_M,
    );
    zones.push({
      center: { lat: mainBase.lat, lng: mainBase.lng },
      radiusM: baseRadius,
      zoneType: 'base',
    });
  }
  for (const fb of normalizeForwardBases(forwardBases)) {
    if (!fb) continue;
    zones.push({
      center: { lat: fb.lat, lng: fb.lng },
      radiusM: SAFE_ZONE_RADIUS_M,
      zoneType: 'outpost',
    });
  }
  return zones;
}

/**
 * Unified 50m Safe Zone check using exact Haversine distance against:
 * 1. Main Base (`Math.max(50m, currentBaseRadiusM)`)
 * 2. Every constructed Forward Base / Outpost (`50m`)
 */
export function isInsideSafeZone(
  lat: number,
  lng: number,
  mainBase?: SafeZoneMainBaseInput | null,
  forwardBases?: LatLng | readonly LatLng[] | null,
  currentBaseRadiusM?: number,
): SafeZoneStatus {
  const zones = getSafeZoneCircles(mainBase, forwardBases, currentBaseRadiusM);
  if (zones.length === 0) {
    return {
      inSafeZone: false,
      zoneType: null,
      nearestDistanceM: Infinity,
      nearestZone: null,
    };
  }

  const point: LatLng = { lat, lng };
  let nearestDistanceM = Infinity;
  let nearestZone: SafeZoneCircle | null = null;
  let matchedZone: SafeZoneCircle | null = null;
  let matchedDist = Infinity;

  for (const z of zones) {
    const dist = haversineDistanceM(point, z.center);
    if (dist < nearestDistanceM) {
      nearestDistanceM = dist;
      nearestZone = z;
    }
    if (dist <= z.radiusM && dist < matchedDist) {
      matchedDist = dist;
      matchedZone = z;
    }
  }

  if (matchedZone) {
    return {
      inSafeZone: true,
      zoneType: matchedZone.zoneType,
      nearestDistanceM: matchedDist,
      nearestZone: matchedZone,
    };
  }

  return {
    inSafeZone: false,
    zoneType: null,
    nearestDistanceM,
    nearestZone,
  };
}

/**
 * Computes a smooth outward leash step to guide a wild mob back outside a safe zone perimeter.
 */
export function stepMobOutsideSafeZone(
  mobPos: LatLng,
  zone: SafeZoneCircle,
  stepM = 4.2,
  bufferM = 5,
): LatLng {
  const dist = haversineDistanceM(mobPos, zone.center);
  const targetRadius = zone.radiusM + bufferM;
  if (dist >= targetRadius) return mobPos;

  const mLat = 1 / 111_320;
  const mLng = 1 / (111_320 * Math.max(0.2, Math.cos((zone.center.lat * Math.PI) / 180)));

  let dxM = (mobPos.lng - zone.center.lng) / mLng;
  let dyM = (mobPos.lat - zone.center.lat) / mLat;
  const len = Math.hypot(dxM, dyM);

  if (len < 0.01) {
    // Fallback outward direction (east) if mob is directly on center
    dxM = 1;
    dyM = 0;
  } else {
    dxM /= len;
    dyM /= len;
  }

  const moveM = Math.min(stepM, targetRadius - dist);
  return {
    lat: mobPos.lat + dyM * moveM * mLat,
    lng: mobPos.lng + dxM * moveM * mLng,
  };
}
