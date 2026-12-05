import type { LatLng } from './types';
import { distanceM, M_PER_DEG_LAT, M_PER_DEG_LNG } from './geo';

/** Single source of truth for nearby-player discovery & display radius (meters). */
export const NEARBY_PLAYER_RADIUS_M = 500;

/** ~500m presence cells: players only join the realtime room for their local cell to cap traffic. */
export const PRESENCE_CELL_DEG = 0.0045;
/** Minimum movement (m) before pushing/re-broadcasting own location. */
export const PRESENCE_MIN_MOVE_M = 15;
/** Minimum interval (ms) between throttled location DB pushes / broadcasts. */
export const PRESENCE_MIN_INTERVAL_MS = 15_000;
/** Heartbeat interval (ms) when standing still so peers know we're active. */
export const PRESENCE_HEARTBEAT_MS = 15_000;
/** Polling interval (ms) for server-side 500m bounding-box nearby-player queries. */
export const NEARBY_POLL_INTERVAL_MS = 15_000;
/** Recency filter (ms): only players active within the last 3 minutes are returned. */
export const NEARBY_ACTIVE_WINDOW_MS = 3 * 60_000;
/** Minimal column projection for nearby players — never fetch save JSON/inventory/quests. */
export const NEARBY_PLAYER_SELECT_COLUMNS =
  'id, nickname, lat, lng, level, dominant_affinity, sprite_key, updated_at' as const;

/** Damage dealt by a bare-handed player attack before weapon bonus. */
export const PVP_BASE_DAMAGE = 4;

export const presenceCell = (p: LatLng) =>
  `${Math.floor(p.lat / PRESENCE_CELL_DEG)}_${Math.floor(p.lng / PRESENCE_CELL_DEG)}`;

export interface NearbyBoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/**
 * Computes a server-side lat/lng bounding box around `center` for `radiusM` (default 500m).
 * Used directly in Supabase `.gte('lat', ...).lte('lat', ...).gte('lng', ...).lte('lng', ...)`.
 */
export function computeNearbyBoundingBox(
  center: LatLng,
  radiusM: number = NEARBY_PLAYER_RADIUS_M,
): NearbyBoundingBox {
  const latDelta = radiusM / 111_320;
  const cosLat = Math.max(0.01, Math.cos((center.lat * Math.PI) / 180));
  const lngDelta = radiusM / (111_320 * cosLat);
  return {
    minLat: center.lat - latDelta,
    maxLat: center.lat + latDelta,
    minLng: center.lng - lngDelta,
    maxLng: center.lng + lngDelta,
  };
}

/** Exact Haversine great-circle distance in meters for final <= 500m filtering. */
export function haversineDistanceM(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isWithinNearbyRadius(
  a: LatLng,
  b: LatLng,
  radiusM: number = NEARBY_PLAYER_RADIUS_M,
): boolean {
  return haversineDistanceM(a, b) <= radiusM;
}

/** Round to ~1m so we never leak sub-meter precision. */
export const roundCoord = (v: number) => Math.round(v * 1e5) / 1e5;

/** Grid snap (meters) applied to every position shared with other players. */
export const PUBLIC_GRID_M = 10;
/** Coarser grid used near the player's own base (often their home). */
export const HOME_GRID_M = 50;
/** Radius around the base where the coarse grid applies. */
export const HOME_PRIVACY_RADIUS_M = 200;

const snap = (v: number, step: number) => Math.round(Math.round(v / step) * step * 1e6) / 1e6;

/** Position other players may see: snapped to a grid, coarser near the base so a home cannot be pinpointed. */
export function publicPosition(pos: LatLng, base: LatLng | null): LatLng {
  const nearHome = !!base && distanceM(pos, base) <= HOME_PRIVACY_RADIUS_M;
  const gridM = nearHome ? HOME_GRID_M : PUBLIC_GRID_M;
  const latStep = gridM / M_PER_DEG_LAT;
  const lngStep = gridM / M_PER_DEG_LNG;
  return { lat: snap(pos.lat, latStep), lng: snap(pos.lng, lngStep) };
}

/**
 * Throttles own location pushes/broadcasts:
 * only allow when moved >= 15m (PRESENCE_MIN_MOVE_M) OR elapsed >= 15s (PRESENCE_HEARTBEAT_MS).
 */
export function shouldBroadcast(last: { pos: LatLng; at: number } | null, pos: LatLng, now: number): boolean {
  if (!last) return true;
  const elapsed = now - last.at;
  if (elapsed >= PRESENCE_HEARTBEAT_MS) return true;
  return elapsed >= 3_000 && distanceM(last.pos, pos) >= PRESENCE_MIN_MOVE_M;
}

export type EmoteId = 'love' | 'good' | 'bad' | 'hello';
export const EMOTES: { id: EmoteId; label: string; text: string }[] = [
  { id: 'hello', label: '우우', text: '우우!' },
  { id: 'love', label: '호감', text: '좋아!' },
];
/** A PK duel ends once the two players are farther apart than this. */
export const DUEL_MAX_DISTANCE_M = 100;
