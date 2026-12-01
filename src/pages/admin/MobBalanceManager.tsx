import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Crown,
  Film,
  Heart,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Swords,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import CreatureSprite from '@/components/survival/CreatureSprite';
import { CUSTOM_CATALOG_KEY, useCustomCatalog } from '@/hooks/useCustomCatalog';
import {
  BUILTIN_CREATURE_DEFAULTS,
  BUILTIN_MOB_IDS,
  isBuiltinMobId,
  type CustomMobRow,
} from '@/lib/survival/customMobs';
import type { CreatureDef } from '@/lib/survival/entities';

type CategoryFilter = 'all' | 'small' | 'heavy' | 'boss' | 'custom' | 'edited';

interface MobEditorEntry {
  /** DB `mob_id` (e.g. `wolf`, `boss_mammoth`, or custom slug without `custom_` prefix) */
  dbMobId: string;
  /** Runtime key used by CreatureSprite (`wolf`, `boss_mammoth`, or `custom_<slug>`) */
  runtimeId: string;
  isBuiltin: boolean;
  isBoss: boolean;
  category: 'small' | 'heavy' | 'boss' | 'custom';
  defaultName: string;
  defaultHp: number;
  defaultAtk: number;
  defaultXp: number;
  defaultTemper: CreatureDef['temper'];
  spawnWeight: number;
  dbRow?: CustomMobRow;
}

interface DraftStats {
  name: string;
  hp: number;
  atk: number;
  xp: number;
  temper: CreatureDef['temper'];
}

const SMALL_MOB_IDS = new Set(['rabbit', 'dodo', 'boar', 'wolf', 'raptor', 'eagle']);

const TEMPER_OPTIONS: { value: CreatureDef['temper']; label: string; color: string }[] = [
  { value: 'passive', label: '도망', color: 'text-sky-600 dark:text-sky-400' },
  { value: 'neutral', label: '반격', color: 'text-amber-600 dark:text-amber-400' },
  { value: 'aggressive', label: '선공', color: 'text-rose-600 dark:text-rose-400' },
];

function formatErr(e: unknown): string {
  if (!e) return '알 수 없는 오류';
  if (typeof e === 'string') return e;
  const anyE = e as Record<string, unknown>;
  return String(anyE.message || anyE.details || anyE.hint || e);
}

/** Simple combat power index for easy tier comparison across mobs */
function computeCombatPower(hp: number, atk: number): number {
  return Math.round(hp + atk * 5);
}

export default function MobBalanceManager() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: catalog, isLoading, error } = useCustomCatalog();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftStats>>({});
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [bulkSaving, setBulkSaving] = useState(false);

  // Build unified list of all built-in + custom mobs merged with DB rows
  const mobEntries = useMemo<MobEditorEntry[]>(() => {
    const dbByMobId = new Map<string, CustomMobRow>();
    for (const row of catalog?.mobs ?? []) {
      dbByMobId.set(row.mob_id, row);
    }

    const list: MobEditorEntry[] = BUILTIN_MOB_IDS.map(id => {
      const def = BUILTIN_CREATURE_DEFAULTS[id];
      const cat: MobEditorEntry['category'] = def.boss
        ? 'boss'
        : SMALL_MOB_IDS.has(id)
          ? 'small'
          : 'heavy';
      return {
        dbMobId: id,
        runtimeId: id,
        isBuiltin: true,
        isBoss: !!def.boss,
        category: cat,
        defaultName: def.name,
        defaultHp: def.hp,
        defaultAtk: def.atk,
        defaultXp: def.xp,
        defaultTemper: def.temper,
        spawnWeight: 1,
        dbRow: dbByMobId.get(id),
      };
    });

    for (const row of catalog?.mobs ?? []) {
      if (isBuiltinMobId(row.mob_id)) continue;
      list.push({
        dbMobId: row.mob_id,
        runtimeId: `custom_${row.mob_id}`,
        isBuiltin: false,
        isBoss: false,
        category: 'custom',
        defaultName: row.name,
        defaultHp: row.hp,
        defaultAtk: row.atk,
        defaultXp: row.xp,
        defaultTemper: (row.temper as CreatureDef['temper']) || 'neutral',
        spawnWeight: row.spawn_weight,
        dbRow: row,
      });
    }

    return list;
  }, [catalog?.mobs]);

  // Hydrate initial drafts whenever catalog loads/refreshes (without clobbering active unsaved edits)
  useEffect(() => {
    setDrafts(prev => {
      const next = { ...prev };
      for (const m of mobEntries) {
        if (!next[m.dbMobId]) {
          next[m.dbMobId] = {
            name: m.dbRow?.name ?? m.defaultName,
            hp: m.dbRow?.hp ?? m.defaultHp,
            atk: m.dbRow?.atk ?? m.defaultAtk,
            xp: m.dbRow?.xp ?? m.defaultXp,
            temper: (m.dbRow?.temper as CreatureDef['temper']) ?? m.defaultTemper,
          };
        }
      }
      return next;
    });
  }, [mobEntries]);

  const getCurrentSaved = (m: MobEditorEntry): DraftStats => ({
    name: m.dbRow?.name ?? m.defaultName,
    hp: m.dbRow?.hp ?? m.defaultHp,
    atk: m.dbRow?.atk ?? m.defaultAtk,
    xp: m.dbRow?.xp ?? m.defaultXp,
    temper: (m.dbRow?.temper as CreatureDef['temper']) ?? m.defaultTemper,
  });

  const isDirty = (m: MobEditorEntry): boolean => {
    const d = drafts[m.dbMobId];
    if (!d) return false;
    const saved = getCurrentSaved(m);
    return (
      d.name.trim() !== saved.name.trim() ||
      Number(d.hp) !== Number(saved.hp) ||
      Number(d.atk) !== Number(saved.atk) ||
      Number(d.xp) !== Number(saved.xp) ||
      d.temper !== saved.temper
    );
  };

  const dirtyEntries = useMemo(() => mobEntries.filter(m => isDirty(m)), [mobEntries, drafts]);

  const updateDraft = <K extends keyof DraftStats>(
    mobId: string,
    key: K,
    val: DraftStats[K]
  ) => {
    setDrafts(prev => {
      const cur = prev[mobId];
      if (!cur) return prev;
      return { ...prev, [mobId]: { ...cur, [key]: val } };
    });
    setRowErrors(prev => {
      if (!prev[mobId]) return prev;
      const next = { ...prev };
      delete next[mobId];
      return next;
    });
  };

  const saveOne = async (m: MobEditorEntry, silentToast = false): Promise<boolean> => {
    const d = drafts[m.dbMobId];
    if (!d) return false;

    const cleanName = d.name.trim();
    const cleanHp = Math.max(1, Math.round(Number(d.hp) || 1));
    const cleanAtk = Math.max(0, Math.round(Number(d.atk) || 0));
    const cleanXp = Math.max(0, Math.round(Number(d.xp) || 0));

    if (!cleanName) {
      setRowErrors(prev => ({ ...prev, [m.dbMobId]: '몬스터 이름을 입력해 주세요.' }));
      return false;
    }

    setSavingIds(prev => ({ ...prev, [m.dbMobId]: true }));
    setRowErrors(prev => {
      const next = { ...prev };
      delete next[m.dbMobId];
      return next;
    });

    try {
      const { data: u } = await supabase.auth.getUser();
      const nowIso = new Date().toISOString();

      const { error: upErr } = await supabase.from('survival_custom_mobs').upsert(
        {
          mob_id: m.dbMobId,
          name: cleanName,
          hp: cleanHp,
          atk: cleanAtk,
          xp: cleanXp,
          temper: d.temper,
          spawn_weight: m.spawnWeight,
          is_active: true,
          updated_by: u.user?.id ?? null,
          updated_at: nowIso,
        },
        { onConflict: 'mob_id' }
      );

      if (upErr) throw upErr;

      // Immediately verify persistence in DB
      const { data: verified, error: verifyErr } = await supabase
        .from('survival_custom_mobs')
        .select('*')
        .eq('mob_id', m.dbMobId)
        .maybeSingle();

      if (verifyErr || !verified) {
        throw new Error(
          verifyErr ? formatErr(verifyErr) : 'DB 저장 후 행 검증에 실패했습니다 (권한 또는 RLS 정책 확인 필요).'
        );
      }

      setDrafts(prev => ({
        ...prev,
        [m.dbMobId]: {
          name: verified.name,
          hp: verified.hp,
          atk: verified.atk,
          xp: verified.xp,
          temper: verified.temper as CreatureDef['temper'],
        },
      }));

      await qc.invalidateQueries({ queryKey: CUSTOM_CATALOG_KEY });
      if (!silentToast) {
        toast.success(`✅ [${verified.name}] 저장 완료 (HP ${verified.hp} · 공격력 ${verified.atk})`);
      }
      return true;
    } catch (e) {
      const msg = formatErr(e);
      setRowErrors(prev => ({ ...prev, [m.dbMobId]: `Supabase 저장 실패: ${msg}` }));
      if (!silentToast) {
        toast.error(`❌ [${cleanName}] 저장 실패: ${msg}`);
      }
      return false;
    } finally {
      setSavingIds(prev => ({ ...prev, [m.dbMobId]: false }));
    }
  };

  const saveAllDirty = async () => {
    if (!dirtyEntries.length) return;
    setBulkSaving(true);
    let okCount = 0;
    let failCount = 0;
    for (const m of dirtyEntries) {
      const ok = await saveOne(m, true);
      if (ok) okCount++;
      else failCount++;
    }
    setBulkSaving(false);
    if (failCount === 0) {
      toast.success(`✅ 변경된 몬스터 ${okCount}종이 모두 DB에 저장되었습니다!`);
    } else {
      toast.error(`저장 완료 ${okCount}건 / 실패 ${failCount}건 (카드 내 오류 메시지를 확인하세요)`);
    }
  };

  const resetToDefault = async (m: MobEditorEntry) => {
    if (!m.isBuiltin) return;
    setSavingIds(prev => ({ ...prev, [m.dbMobId]: true }));
    setRowErrors(prev => {
      const next = { ...prev };
      delete next[m.dbMobId];
      return next;
    });

    try {
      if (m.dbRow) {
        const { error: delErr } = await supabase
          .from('survival_custom_mobs')
          .delete()
          .eq('mob_id', m.dbMobId);
        if (delErr) throw delErr;
      }

      setDrafts(prev => ({
        ...prev,
        [m.dbMobId]: {
          name: m.defaultName,
          hp: m.defaultHp,
          atk: m.defaultAtk,
          xp: m.defaultXp,
          temper: m.defaultTemper,
        },
      }));

      await qc.invalidateQueries({ queryKey: CUSTOM_CATALOG_KEY });
      toast.success(`↺ [${m.defaultName}] 기본 능력치로 복원했습니다.`);
    } catch (e) {
      const msg = formatErr(e);
      setRowErrors(prev => ({ ...prev, [m.dbMobId]: `복원 실패: ${msg}` }));
      toast.error(`복원 실패: ${msg}`);
    } finally {
      setSavingIds(prev => ({ ...prev, [m.dbMobId]: false }));
    }
  };

  const filteredMobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mobEntries.filter(m => {
      if (category === 'edited' && !m.dbRow && !isDirty(m)) return false;
      if (category !== 'all' && category !== 'edited' && m.category !== category) return false;
      if (!q) return true;
      const d = drafts[m.dbMobId];
      return (
        m.dbMobId.toLowerCase().includes(q) ||
        m.defaultName.toLowerCase().includes(q) ||
        (d?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [mobEntries, category, search, drafts]);

  const editedCount = mobEntries.filter(m => m.isBuiltin && !!m.dbRow).length;

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Swords className="h-6 w-6 text-primary" />
            몬스터 능력치 관리
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            모든 선사시대 몹, 우두머리 보스, 커스텀 몹의 <b>이름 · 체력(HP) · 전투력(공격력) · 경험치 · 성향</b>을 실시간으로 수정합니다. 저장 즉시 인게임 월드맵과 전투에 반영됩니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {dirtyEntries.length > 0 && (
            <Button
              type="button"
              onClick={saveAllDirty}
              disabled={bulkSaving}
              className="gap-1.5 font-bold shadow"
            >
              {bulkSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              변경된 {dirtyEntries.length}종 일괄 저장
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/admin/sprites?target=mob:boar')}
            className="gap-1.5 text-xs font-semibold"
          >
            <Film className="h-4 w-4" />
            스프라이트 스튜디오
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card/70 p-3">
        <div className="relative min-w-[200px] flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="몬스터 이름 또는 ID 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-9 pl-8 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', `전체 (${mobEntries.length})`],
              ['small', '🐾 소형·야수'],
              ['heavy', '🦁 맹수·대형'],
              ['boss', '👑 우두머리 보스'],
              ['custom', '✨ 커스텀 몹'],
              ['edited', `📝 수정됨 (${editedCount})`],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={category === key ? 'default' : 'outline'}
              onClick={() => setCategory(key)}
              className="text-xs font-semibold"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span>몬스터 능력치 DB를 불러오는 중...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border-2 border-destructive bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>목록을 불러오지 못했습니다: {formatErr(error)}</span>
        </div>
      )}

      {/* Mob Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredMobs.map(m => {
          const d = drafts[m.dbMobId] ?? getCurrentSaved(m);
          const dirty = isDirty(m);
          const saving = !!savingIds[m.dbMobId];
          const errMsg = rowErrors[m.dbMobId];
          const cp = computeCombatPower(Number(d.hp) || 0, Number(d.atk) || 0);
          const defaultCp = computeCombatPower(m.defaultHp, m.defaultAtk);

          return (
            <div
              key={m.dbMobId}
              data-mob-editor-card={m.dbMobId}
              className={`flex flex-col justify-between gap-3 rounded-lg border bg-card p-4 transition-all ${
                dirty
                  ? 'border-amber-500 ring-1 ring-amber-500/40'
                  : m.isBoss
                    ? 'border-rose-500/40 hover:border-rose-500/70'
                    : 'hover:border-primary/40'
              }`}
            >
              {/* Card Header: Sprite Preview + Badges + ID */}
              <div className="flex items-start gap-3">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/60 p-1">
                  <CreatureSprite type={m.runtimeId} height={52} />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {m.isBoss && (
                      <Badge variant="destructive" className="gap-1 px-1.5 py-0 text-[10px]">
                        <Crown className="h-3 w-3" /> 우두머리
                      </Badge>
                    )}
                    {!m.isBuiltin && (
                      <Badge className="gap-1 bg-indigo-600 px-1.5 py-0 text-[10px]">
                        <Sparkles className="h-3 w-3" /> 커스텀
                      </Badge>
                    )}
                    {m.isBuiltin && m.dbRow ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-500/60 bg-emerald-500/10 px-1.5 py-0 text-[10px] font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        <Check className="mr-0.5 h-3 w-3" /> DB 수정됨
                      </Badge>
                    ) : m.isBuiltin ? (
                      <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                        기본값
                      </Badge>
                    ) : null}
                    {dirty && (
                      <Badge
                        variant="outline"
                        className="border-amber-500 bg-amber-500/15 px-1.5 py-0 text-[10px] font-bold text-amber-600 dark:text-amber-400"
                      >
                        미저장 변경
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate rounded bg-muted px-1.5 py-0.5 text-[11px] font-mono text-muted-foreground">
                      mob:{m.runtimeId}
                    </code>
                    <span className="shrink-0 text-[11px] font-bold text-primary">
                      전투력 지수 {cp}
                      {m.isBuiltin && cp !== defaultCp && (
                        <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                          (기본 {defaultCp})
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Error Banner */}
              {errMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-1.5 rounded border border-destructive bg-destructive/10 p-2 text-[11px] text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="break-all">{errMsg}</span>
                </div>
              )}

              {/* Editable Form Fields */}
              <div className="space-y-2.5">
                {/* Name */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">몬스터 이름</Label>
                    {m.isBuiltin && d.name !== m.defaultName && (
                      <span className="text-[10px] text-muted-foreground">
                        기본: {m.defaultName}
                      </span>
                    )}
                  </div>
                  <Input
                    value={d.name}
                    maxLength={40}
                    onChange={e => updateDraft(m.dbMobId, 'name', e.target.value)}
                    placeholder="몬스터 이름"
                    className="h-9 text-sm font-medium"
                  />
                </div>

                {/* HP / ATK / XP */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="flex items-center gap-1 text-xs font-semibold">
                      <Heart className="h-3 w-3 text-rose-500" /> 체력 (HP)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={99999}
                      value={d.hp}
                      onChange={e => updateDraft(m.dbMobId, 'hp', Number(e.target.value))}
                      className="h-9 text-sm font-mono font-bold"
                    />
                    {m.isBuiltin && (
                      <span className="block text-[10px] text-muted-foreground">
                        기본 {m.defaultHp}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="flex items-center gap-1 text-xs font-semibold">
                      <Swords className="h-3 w-3 text-amber-500" /> 전투력 (ATK)
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      max={9999}
                      value={d.atk}
                      onChange={e => updateDraft(m.dbMobId, 'atk', Number(e.target.value))}
                      className="h-9 text-sm font-mono font-bold"
                    />
                    {m.isBuiltin && (
                      <span className="block text-[10px] text-muted-foreground">
                        기본 {m.defaultAtk}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">처치 XP</Label>
                    <Input
                      type="number"
                      min={0}
                      max={99999}
                      value={d.xp}
                      onChange={e => updateDraft(m.dbMobId, 'xp', Number(e.target.value))}
                      className="h-9 text-sm font-mono"
                    />
                    {m.isBuiltin && (
                      <span className="block text-[10px] text-muted-foreground">
                        기본 {m.defaultXp}
                      </span>
                    )}
                  </div>
                </div>

                {/* Temper Selector */}
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">전투 성향</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TEMPER_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateDraft(m.dbMobId, 'temper', opt.value)}
                        className={`h-8 rounded border text-xs font-bold transition-all ${
                          d.temper === opt.value
                            ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                            : 'border-border bg-background hover:bg-muted'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center gap-1.5 pt-1">
                <Button
                  type="button"
                  size="sm"
                  disabled={saving || (!dirty && !!m.dbRow)}
                  onClick={() => saveOne(m)}
                  className="h-9 flex-1 gap-1.5 font-bold"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {dirty ? '변경사항 저장' : m.dbRow ? '저장됨' : 'DB에 저장'}
                </Button>

                {m.isBuiltin && (m.dbRow || dirty) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={() => resetToDefault(m)}
                    title="기본 체력·전투력·이름으로 복원"
                    className="h-9 px-2.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/admin/sprites?target=${encodeURIComponent(`mob:${m.runtimeId}`)}`)}
                  title="이 몬스터의 스프라이트 편집으로 이동"
                  className="h-9 px-2.5 text-xs"
                >
                  <Film className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {!isLoading && filteredMobs.length === 0 && (
        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          조건에 맞는 몬스터가 없습니다.
        </div>
      )}
    </div>
  );
}
