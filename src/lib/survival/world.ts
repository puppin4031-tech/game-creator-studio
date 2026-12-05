import { BOSS_TYPES, CREATURES, NODES, type CreatureType, type NodeType } from './entities';
import { biomeAt, distanceM, fromGrid, hash01, offsetM, pickWeighted, toGrid } from './geo';
import { zoneCellKey, zoneWeight, type TerrainZone } from './terrainZone';
import { PARK_CREATURE_MULT, SANCTUARY_RADIUS_M } from './landmarks';
import type { LatLng, WorldCreature, WorldEntity, WorldNode } from './types';
import {
  APEX_CAP_RADIUS_M,
  APEX_MIN_SEPARATION_M,
  MAX_APEX_MOBS_IN_RADIUS,
  PACKMATE_MIN_SEPARATION_M,
  TIER5_MIN_SEPARATION_M,
  getEffectiveTierWeights,
  getMobTrophicTier,
  getTierConfig,
  isSafeZoneExcludedMob,
  type MobTrophicTier,
} from '@/data/mobSpawnConfig';

export const NODE_CELL_M = 24;
export const NODE_DENSITY = 0.75;
export const CREATURE_CELL_M = 36;
/** Creatures re-roll their position every epoch, so herds appear to roam. */
export const CREATURE_EPOCH_MS = 8 * 60_000;
export const CREATURE_DENSITY_DAY = 0.65;
export const CREATURE_DENSITY_NIGHT = 0.78;
/** Minimum separation between any two spawned creatures so mobs don't overlap or cluster too closely. */
export const MIN_CREATURE_DISTANCE_M = 20;
/** Chance that a spawned creature is accompanied by close packmates (disabled to strictly enforce >= 20m separation). */
export const PACK_CLUSTER_CHANCE = 0;
/** Creatures never spawn this close to the base edge (safe zone). */
export const SAFE_MARGIN_M = 15;
/** Chance a park creature cell hosts a boss this epoch. */
export const PARK_BOSS_CHANCE = 0.12;

export interface WorldQuery {
  center: LatLng;
  radiusM: number;
  now: number;
  isNight: boolean;
  depleted: Record<string, number>;
  safeZone?: { center: LatLng; radiusM: number } | null;
  /** Multiple safe zones (Main Base + Forward Bases) where hostile/aggressive & Tier 5+ mobs never spawn. */
  safeZones?: { center: LatLng; radiusM: number }[];
  /** Sampled real-world terrain per zone cell; absent cells use the procedural biome only. */
  terrainZones?: Record<string, TerrainZone>;
  /** Zone cells sampled as parks; creatures crowd there. */
  parkCells?: Record<string, boolean>;
  /** Shaman sanctuary centers; creatures never spawn within SANCTUARY_RADIUS_M. */
  sanctuaries?: LatLng[];
  /** Current player level for tier-based node/resource unlocks */
  playerLevel?: number;
}

export const creatureEpoch = (now: number) => Math.floor(now / CREATURE_EPOCH_MS);

export function isNodeAvailable(id: string, type: NodeType, depleted: Record<string, number>, now: number) {
  const at = depleted[id];
  return !at || now >= at + NODES[type].respawnMin * 60_000;
}

export function generateNodes(q: WorldQuery): WorldNode[] {
  const { x, y } = toGrid(q.center);
  const r = q.radiusM;
  const cx0 = Math.floor((x - r) / NODE_CELL_M);
  const cx1 = Math.floor((x + r) / NODE_CELL_M);
  const cy0 = Math.floor((y - r) / NODE_CELL_M);
  const cy1 = Math.floor((y + r) / NODE_CELL_M);
  const out: WorldNode[] = [];
  const pLv = q.playerLevel ?? 1;
  const types = (Object.keys(NODES) as NodeType[]).filter(
    (t) => ((NODES[t] as { minPlayerLevel?: number }).minPlayerLevel ?? 1) <= pLv
  );
  for (let cx = cx0; cx <= cx1; cx++) {
    for (let cy = cy0; cy <= cy1; cy++) {
      if (hash01(cx, cy, 1) > NODE_DENSITY) continue;
      const gx = (cx + 0.15 + hash01(cx, cy, 2) * 0.7) * NODE_CELL_M;
      const gy = (cy + 0.15 + hash01(cx, cy, 3) * 0.7) * NODE_CELL_M;
      const pos = fromGrid(gx, gy);
      if (distanceM(pos, q.center) > r) continue;
      const biome = biomeAt(pos);
      const type = pickWeighted(types.map((t) => [t, zoneWeight(NODES[t].biomes, biome, q.terrainZones?.[zoneCellKey(pos)])] as [NodeType, number]), hash01(cx, cy, 4));
      if (!type) continue;
      const id = `n:${cx}:${cy}`;
      if (!isNodeAvailable(id, type, q.depleted, q.now)) continue;
      out.push({ id, kind: 'node', type, lat: pos.lat, lng: pos.lng });
    }
  }
  return out;
}

function pickTierRoll(weights: [MobTrophicTier, number][], roll: number): MobTrophicTier {
  const total = weights.reduce((sum, [, w]) => sum + Math.max(0, w), 0);
  if (total <= 0) return 1;
  let r = roll * total;
  for (const [tier, w] of weights) {
    if (w <= 0) continue;
    r -= w;
    if (r <= 0) return tier;
  }
  return weights[0]?.[0] ?? 1;
}

export function generateCreatures(q: WorldQuery): WorldCreature[] {
  const { x, y } = toGrid(q.center);
  const r = q.radiusM;
  const epoch = creatureEpoch(q.now);
  const density = q.isNight ? CREATURE_DENSITY_NIGHT : CREATURE_DENSITY_DAY;
  const cx0 = Math.floor((x - r) / CREATURE_CELL_M);
  const cx1 = Math.floor((x + r) / CREATURE_CELL_M);
  const cy0 = Math.floor((y - r) / CREATURE_CELL_M);
  const cy1 = Math.floor((y + r) / CREATURE_CELL_M);
  const allTypes = Object.keys(CREATURES) as CreatureType[];
  const customTypes = allTypes.filter((t) => String(t).startsWith('custom_'));
  const out: WorldCreature[] = [];
  const tier5Positions: LatLng[] = [];
  const apexPositions: LatLng[] = [];
  let apexCountInRadius = 0;

  // Sort candidate cells from closest to furthest from query center so closest mobs spawn cleanly first
  const cells: { cx: number; cy: number; d2: number }[] = [];
  for (let cx = cx0; cx <= cx1; cx++) {
    for (let cy = cy0; cy <= cy1; cy++) {
      const gx = (cx + 0.5) * CREATURE_CELL_M;
      const gy = (cy + 0.5) * CREATURE_CELL_M;
      const d2 = (gx - x) * (gx - x) + (gy - y) * (gy - y);
      cells.push({ cx, cy, d2 });
    }
  }
  cells.sort((a, b) => a.d2 - b.d2 || (a.cx * 10000 + a.cy) - (b.cx * 10000 + b.cy));

  const pLv = q.playerLevel ?? 1;

  for (const { cx, cy } of cells) {
    const gx = (cx + 0.1 + hash01(cx, cy, epoch, 8) * 0.8) * CREATURE_CELL_M;
    const gy = (cy + 0.1 + hash01(cx, cy, epoch, 9) * 0.8) * CREATURE_CELL_M;
    const pos = fromGrid(gx, gy);
    const inPark = !!q.parkCells?.[zoneCellKey(pos)];
    if (hash01(cx, cy, epoch, 7) > (inPark ? Math.min(0.95, density * PARK_CREATURE_MULT) : density)) continue;
    if (distanceM(pos, q.center) > r) continue;
    if (q.safeZone && distanceM(pos, q.safeZone.center) < q.safeZone.radiusM + SAFE_MARGIN_M) continue;
    if (q.sanctuaries?.some((c) => distanceM(pos, c) < SANCTUARY_RADIUS_M)) continue;

    // Enforce base separation between primary creature spawns
    if (out.some((other) => distanceM(pos, other) < MIN_CREATURE_DISTANCE_M)) continue;

    const inSafePerimeter = !!q.safeZones?.some((z) => distanceM(pos, z.center) < z.radiusM);

    const biome = biomeAt(pos);
    const terrain = q.terrainZones?.[zoneCellKey(pos)];

    // Hard cap & territory spacing checks for Tier 5 and Tier 6+ / Boss fauna
    const canSpawnApex =
      !inSafePerimeter &&
      apexCountInRadius < MAX_APEX_MOBS_IN_RADIUS &&
      !apexPositions.some((ap) => distanceM(pos, ap) < APEX_MIN_SEPARATION_M);
    const canSpawnTier5 =
      !inSafePerimeter &&
      !tier5Positions.some((t5) => distanceM(pos, t5) < TIER5_MIN_SEPARATION_M);

    let chosenTier: MobTrophicTier;
    let type: CreatureType | null = null;

    const bossRoll = hash01(cx, cy, epoch, 11);
    if (inPark && !inSafePerimeter && bossRoll < PARK_BOSS_CHANCE && canSpawnApex) {
      chosenTier = 7;
      type = BOSS_TYPES[Math.floor((bossRoll / PARK_BOSS_CHANCE) * BOSS_TYPES.length) % BOSS_TYPES.length];
    } else {
      const rawTierWeights = getEffectiveTierWeights(pLv, canSpawnApex).map(([t, w]) => {
        if (inSafePerimeter && t >= 3) return [t, 0] as [MobTrophicTier, number];
        if (t === 5 && !canSpawnTier5) return [t, 0] as [MobTrophicTier, number];
        return [t, w] as [MobTrophicTier, number];
      });
      chosenTier = pickTierRoll(rawTierWeights, hash01(cx, cy, epoch, 12));
      const tierCfg = getTierConfig(chosenTier);

      // Build intra-tier weighted pool (biome & day/night modulate species within the tier without breaking pyramid ratios)
      const memberWeights: [CreatureType, number][] = [];
      for (const m of tierCfg.members) {
        const def = CREATURES[m.type];
        if (!def) continue;
        if (inSafePerimeter && isSafeZoneExcludedMob(m.type, def)) continue;
        const bw = zoneWeight(def.biomes, biome, terrain);
        const biomeFactor = bw > 0 ? Math.max(0.35, Math.min(2.2, bw / 2.5)) : 0.35;
        const nightFactor = q.isNight ? Math.max(0.25, def.nightWeight) : 1;
        memberWeights.push([m.type, m.subWeight * biomeFactor * nightFactor]);
      }

      // Include active admin custom_* mobs that belong to this trophic tier
      for (const ct of customTypes) {
        const def = CREATURES[ct];
        if (!def) continue;
        if (inSafePerimeter && isSafeZoneExcludedMob(ct, def)) continue;
        if (getMobTrophicTier(ct, def) !== chosenTier) continue;
        const bw = zoneWeight(def.biomes, biome, terrain);
        memberWeights.push([ct, Math.max(0.15, bw * 0.12) * (q.isNight ? def.nightWeight : 1)]);
      }

      type = pickWeighted(memberWeights, hash01(cx, cy, epoch, 10)) ?? null;
    }

    if (!type) continue;
    if (inSafePerimeter && isSafeZoneExcludedMob(type, CREATURES[type])) continue;
    const id = `c:${cx}:${cy}:${epoch}`;
    if (!q.depleted[id]) {
      out.push({ id, kind: 'creature', type, lat: pos.lat, lng: pos.lng });
      if (chosenTier === 5) {
        tier5Positions.push(pos);
      } else if (chosenTier >= 6) {
        apexPositions.push(pos);
        if (distanceM(pos, q.center) <= APEX_CAP_RADIUS_M) {
          apexCountInRadius++;
        }
      }

      // Tier 1 (Abundant Prey) small pack clustering (2–3 total)
      const tierCfg = getTierConfig(chosenTier);
      if (chosenTier === 1 && tierCfg.packCluster && hash01(cx, cy, epoch, 13) < tierCfg.packCluster.chance) {
        const { minExtra, maxExtra, minOffsetM, maxOffsetM } = tierCfg.packCluster;
        const extraRange = Math.max(0, maxExtra - minExtra);
        const extraCount = minExtra + Math.floor(hash01(cx, cy, epoch, 14) * (extraRange + 1));
        for (let k = 1; k <= extraCount; k++) {
          const angle = hash01(cx, cy, epoch, 20 + k) * Math.PI * 2;
          const dist = minOffsetM + hash01(cx, cy, epoch, 30 + k) * (maxOffsetM - minOffsetM);
          const matePos = offsetM(pos, Math.cos(angle) * dist, Math.sin(angle) * dist);
          if (distanceM(matePos, q.center) > r) continue;
          if (q.safeZone && distanceM(matePos, q.safeZone.center) < q.safeZone.radiusM + SAFE_MARGIN_M) continue;
          if (q.sanctuaries?.some((c) => distanceM(matePos, c) < SANCTUARY_RADIUS_M)) continue;
          if (out.some((other) => distanceM(matePos, other) < PACKMATE_MIN_SEPARATION_M)) continue;
          const mateId = `c:${cx}:${cy}:${epoch}:p${k}`;
          if (!q.depleted[mateId]) {
            out.push({ id: mateId, kind: 'creature', type, lat: matePos.lat, lng: matePos.lng });
          }
        }
      }
    }
  }
  return out;
}

/** All entities within the radius, nearest first. */
export function generateWorld(q: WorldQuery): WorldEntity[] {
  const all: WorldEntity[] = [...generateNodes(q), ...generateCreatures(q)];
  return all
    .map((e) => ({ e, d: distanceM(q.center, e) }))
    .sort((a, b) => a.d - b.d)
    .map(({ e }) => e);
}
