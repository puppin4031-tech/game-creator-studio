import type { PermanentStats } from './levelGrowth';

interface Snapshot {
  level?: number;
  xp?: number;
  lastTickAt?: number;
  lastActiveAt?: number;
  base?: { level: number } | null;
  pets?: unknown[];
  techs?: string[];
  civilizationTechs?: string[];
  techLevels?: Record<string, number>;
  developedArtifacts?: string[];
  eraBuildings?: Record<string, { level: number }>;
  shamanHiddenQuests?: Record<string, string>;
  permanentStats?: PermanentStats;
  questIndex?: number;
  languageLearned?: boolean;
  village?: { buildings?: unknown[] } | null;
  researchJobs?: unknown[];
  cookingJobs?: unknown[];
  smokeBatches?: unknown[];
}

/**
 * Compares two non-empty snapshots (`candidate` vs `current`).
 * - Never allows a lower-level / lower-XP reset to overwrite higher durable progression.
 * - When durable level & XP are equal (e.g. player sold items, built village tiles, queued jobs,
 *   or organized inventory without gaining XP), prefers the snapshot with the newer `lastActiveAt` / `lastTickAt` timestamp!
 */
export function preferSnapshot(
  candidate: Snapshot | null | undefined,
  current: Snapshot | null | undefined,
): boolean {
  if (!candidate) return false;
  if (!current) return true;

  const candLv = candidate.level ?? 1;
  const curLv = current.level ?? 1;
  if (candLv !== curLv) return candLv > curLv;

  const candXp = candidate.xp ?? 0;
  const curXp = current.xp ?? 0;
  if (candXp !== curXp) return candXp > curXp;

  // At identical (level, xp), if both have activity timestamps, strictly prefer the most recent edit
  // so selling items, placing/removing village buildings, or starting jobs is never reverted!
  const candTs = Math.max(candidate.lastActiveAt ?? 0, candidate.lastTickAt ?? 0);
  const curTs = Math.max(current.lastActiveAt ?? 0, current.lastTickAt ?? 0);
  if (candTs > 0 && curTs > 0 && candTs !== curTs) {
    return candTs > curTs;
  }

  const rank = (s: Snapshot) => [
    (s.developedArtifacts?.length ?? 0) +
      Object.values(s.eraBuildings ?? {}).reduce((a, b) => a + b.level, 0),
    Object.values(s.shamanHiddenQuests ?? {}).reduce((n, v) => n + (v === 'claimed' ? 2 : 1), 0),
    Object.values(s.permanentStats ?? {}).reduce((a, b) => a + (b ?? 0), 0),
    s.questIndex ?? 0,
    Number(s.languageLearned ?? false),
    s.base?.level ?? 0,
    (s.techs?.length ?? 0) +
      (s.civilizationTechs?.length ?? 0) +
      Object.values(s.techLevels ?? {}).reduce((a, b) => a + b, 0),
    s.village?.buildings?.length ?? 0,
    (s.researchJobs?.length ?? 0) + (s.cookingJobs?.length ?? 0) + (s.smokeBatches?.length ?? 0),
    s.pets?.length ?? 0,
    Math.max(s.lastActiveAt ?? 0, s.lastTickAt ?? 0),
  ];

  const a = rank(candidate);
  const b = rank(current);
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}
