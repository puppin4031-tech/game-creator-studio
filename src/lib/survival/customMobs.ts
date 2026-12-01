import { CREATURES, type CreatureDef } from './entities';

export interface CustomMobRow {
  mob_id: string;
  name: string;
  hp: number;
  atk: number;
  temper: string;
  xp: number;
  spawn_weight: number;
  is_active: boolean;
  updated_at?: string;
}

const TEMPERS = new Set(['passive', 'neutral', 'aggressive']);
const LOCAL_OVERRIDES_CACHE_KEY = 'survival_mob_overrides_cache_v1';

/**
 * Immutable snapshot of every built-in creature's original code-defined defaults.
 * Captured once before any DB/local admin overrides are applied so resetting an override
 * cleanly restores the exact original HP, ATK, Name, XP, and Temper.
 */
export const BUILTIN_CREATURE_DEFAULTS: Record<string, CreatureDef> = Object.fromEntries(
  Object.entries(CREATURES).map(([id, def]) => [
    id,
    {
      ...def,
      loot: def.loot.map(l => ({ ...l })),
      biomes: { ...def.biomes },
    },
  ])
);

export const BUILTIN_MOB_IDS: string[] = Object.keys(BUILTIN_CREATURE_DEFAULTS);

export function isBuiltinMobId(mobId: string): boolean {
  return Object.prototype.hasOwnProperty.call(BUILTIN_CREATURE_DEFAULTS, mobId);
}

export function getBuiltinMobDefault(mobId: string): CreatureDef | undefined {
  return BUILTIN_CREATURE_DEFAULTS[mobId];
}

const registeredCustomIds = new Set<string>();

/** Convert an admin-created custom mob row into a full creature definition with safe generic loot. */
export function mobDefFromRow(r: CustomMobRow): CreatureDef {
  const rawW = Number(r.spawn_weight);
  const w = Math.max(0.5, Math.min(25, Number.isFinite(rawW) && rawW > 0 ? rawW * 2.5 : 3));
  return {
    name: r.name,
    sprite: 'mob-boar',
    hp: Math.max(1, Math.min(99999, Math.round(Number(r.hp) || 1))),
    atk: Math.max(0, Math.min(9999, Math.round(Number(r.atk) || 0))),
    temper: (TEMPERS.has(r.temper) ? r.temper : 'neutral') as CreatureDef['temper'],
    xp: Math.max(0, Math.min(99999, Math.round(Number(r.xp) || 0))),
    loot: [
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'hide', min: 1, max: 1, chance: 0.7 },
      { itemId: 'bone', min: 0, max: 1 },
    ],
    biomes: { plains: w, forest: w, rocky: w, wetland: w },
    nightWeight: 1.2,
  };
}

let customCatalogVersion = 0;

export function getCustomMobVersion(): number {
  return customCatalogVersion;
}

function saveOverridesToLocalCache(rows: CustomMobRow[]) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_OVERRIDES_CACHE_KEY, JSON.stringify(rows));
    }
  } catch {}
}

function loadOverridesFromLocalCache(): CustomMobRow[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(LOCAL_OVERRIDES_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as CustomMobRow[];
      }
    }
  } catch {}
  return [];
}

/**
 * Registers admin mob overrides and custom mobs into the shared runtime `CREATURES` table:
 * - Built-in mobs (`mob_id` in `BUILTIN_CREATURE_DEFAULTS`): overrides `name`, `hp`, `atk`, `xp`, `temper`
 *   in-place while preserving their original `sprite`, `loot`, `biomes`, `boss`, and `nightWeight`.
 * - New admin-created mobs: registered under `custom_${mob_id}` when `is_active === true`.
 */
export function registerCustomMobs(rows: CustomMobRow[], persistLocal = true) {
  const table = CREATURES as unknown as Record<string, CreatureDef>;

  // 1. Restore all built-in creatures to clean defaults before applying active overrides
  for (const [id, orig] of Object.entries(BUILTIN_CREATURE_DEFAULTS)) {
    table[id] = {
      ...orig,
      loot: orig.loot.map(l => ({ ...l })),
      biomes: { ...orig.biomes },
    };
  }

  // 2. Remove previously registered custom_* creatures
  for (const id of registeredCustomIds) delete table[id];
  registeredCustomIds.clear();

  // 3. Apply overrides and custom creatures
  for (const r of rows) {
    if (!r.is_active) continue;
    if (isBuiltinMobId(r.mob_id)) {
      const base = BUILTIN_CREATURE_DEFAULTS[r.mob_id];
      table[r.mob_id] = {
        ...base,
        name: r.name?.trim() ? r.name.trim() : base.name,
        hp: Math.max(1, Math.min(99999, Math.round(Number(r.hp) || base.hp))),
        atk: Math.max(0, Math.min(9999, Math.round(Number(r.atk) ?? base.atk))),
        xp: Math.max(0, Math.min(99999, Math.round(Number(r.xp) ?? base.xp))),
        temper: (TEMPERS.has(r.temper) ? r.temper : base.temper) as CreatureDef['temper'],
      };
    } else {
      const id = `custom_${r.mob_id}`;
      table[id] = mobDefFromRow(r);
      registeredCustomIds.add(id);
    }
  }

  if (persistLocal) {
    saveOverridesToLocalCache(rows);
  }
  customCatalogVersion++;
}

// Synchronously hydrate any locally cached admin mob overrides on boot for instant zero-flash rendering
const cachedRows = loadOverridesFromLocalCache();
if (cachedRows.length > 0) {
  registerCustomMobs(cachedRows, false);
}
