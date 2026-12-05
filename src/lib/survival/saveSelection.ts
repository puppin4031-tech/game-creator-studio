import type { PermanentStats } from './levelGrowth';
interface Snapshot {
  level?: number; xp?: number; lastTickAt?: number; base?: { level: number } | null;
  pets?: unknown[]; techs?: string[]; civilizationTechs?: string[]; techLevels?: Record<string, number>;
  developedArtifacts?: string[]; eraBuildings?: Record<string, { level: number }>;
  shamanHiddenQuests?: Record<string, string>; permanentStats?: PermanentStats;
  questIndex?: number; languageLearned?: boolean;
}
/** Durable progress outranks consumables; every recovery path uses the same timestamp tie. */
export function preferSnapshot(candidate: Snapshot | null | undefined, current: Snapshot | null | undefined): boolean {
  if (!candidate) return false;
  if (!current) return true;
  const rank = (s: Snapshot) => [s.level ?? 1, s.xp ?? 0,
    (s.developedArtifacts?.length ?? 0) + Object.values(s.eraBuildings ?? {}).reduce((a, b) => a + b.level, 0),
    Object.values(s.shamanHiddenQuests ?? {}).reduce((n, v) => n + (v === 'claimed' ? 2 : 1), 0),
    Object.values(s.permanentStats ?? {}).reduce((a, b) => a + b, 0),
    s.questIndex ?? 0, Number(s.languageLearned ?? false), s.base?.level ?? 0,
    (s.techs?.length ?? 0) + (s.civilizationTechs?.length ?? 0) + Object.values(s.techLevels ?? {}).reduce((a, b) => a + b, 0),
    s.pets?.length ?? 0, s.lastTickAt ?? 0];
  const a = rank(candidate), b = rank(current);
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}