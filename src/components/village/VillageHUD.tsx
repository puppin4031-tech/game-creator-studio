import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Rotate3d,
  Swords,
} from 'lucide-react';
import type { HeatmapOverlayKind, SimDayPhase } from '@/lib/sim/state';
import { useLanguage } from '@/i18n/LanguageContext';

interface VillageHUDProps {
  baseLevel: 1 | 2 | 3;
  gridSize: number;
  eraTitleBadge: string;
  onOpenCivTech: () => void;
  woodCount: number;
  stoneCount: number;
  foodCount: number;
  freshnessPct: number;
  spoiledCount: number;
  onOpenSmokehouse: () => void;
  totalWallHp: number;
  residentCount: number;
  happinessPct: number;
  needs: { foodPct: number; warmthPct: number; shelterPct: number };
  phase: SimDayPhase;
  dayNumber: number;
  upcomingRaidDir: string;
  onTriggerNightSiege: () => void;
  heatmap: HeatmapOverlayKind;
  onSelectHeatmap: (h: HeatmapOverlayKind) => void;
  isoView: boolean;
  onToggleIsoView: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  totalReadyBubbles: number;
  onHarvestAllBubbles?: () => void;
  baseUpgradeStatus?: 'idle' | 'working' | 'ready';
  onOpenBaseUpgrade?: () => void;
}

const PHASE_BADGE: Record<SimDayPhase, { icon: string; label: string; color: string }> = {
  day: { icon: '☀️', label: '낮 (생산·건설)', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  dusk: { icon: '🌅', label: '해질녘 (습격 예고)', color: 'bg-orange-500/25 text-orange-200 border-orange-500/50 animate-pulse' },
  night: { icon: '🌙', label: '밤 (방어전 진행 중!)', color: 'bg-rose-600/30 text-rose-200 border-rose-500/60 animate-pulse' },
  dawn: { icon: '🌄', label: '새벽 (전투 결산)', color: 'bg-emerald-500/25 text-emerald-200 border-emerald-500/40' },
};

const HEATMAP_BTNS: { id: HeatmapOverlayKind; label: string }[] = [
  { id: 'none', label: '기본 맵' },
  { id: 'light', label: '🔥 온기·빛' },
  { id: 'defense', label: '🛡️ 방어망' },
  { id: 'happiness', label: '😊 상권·행복' },
  { id: 'traffic', label: '🛣️ 물류·도로' },
];

export default function VillageHUD({
  baseLevel,
  gridSize,
  eraTitleBadge,
  onOpenCivTech,
  woodCount,
  stoneCount,
  foodCount,
  freshnessPct,
  spoiledCount,
  onOpenSmokehouse,
  totalWallHp,
  residentCount,
  happinessPct,
  needs,
  phase,
  dayNumber,
  upcomingRaidDir,
  onTriggerNightSiege,
  heatmap,
  onSelectHeatmap,
  isoView,
  onToggleIsoView,
  collapsed,
  onToggleCollapsed,
  totalReadyBubbles,
  onHarvestAllBubbles,
  baseUpgradeStatus = 'idle',
  onOpenBaseUpgrade,
}: VillageHUDProps) {
  const { lang, t, tFac } = useLanguage();
  const phaseMeta = PHASE_BADGE[phase];
  const displayRaidDir =
    lang === 'ko'
      ? upcomingRaidDir
      : (upcomingRaidDir.match(/\(([^)]+)\)/)?.[1] ?? upcomingRaidDir);

  if (collapsed) {
    return (
      <div
        className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#8b5a2b] bg-[#2b1d14]/95 px-2.5 py-1.5 text-xs text-amber-100 shadow-md"
        onPointerDown={e => e.stopPropagation()}
        onTouchStart={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onToggleCollapsed();
          }}
          aria-expanded={false}
          aria-label={t('village.expand')}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <span className="truncate font-bold text-amber-200 leading-tight">
            {t('village.title', { size: gridSize, level: baseLevel })}
          </span>
          <span className="shrink-0 whitespace-nowrap text-[10px] text-amber-300/80">
            {phaseMeta.icon} {t('village.day', { day: dayNumber })}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {onOpenBaseUpgrade && (baseLevel < 3 || baseUpgradeStatus !== 'idle') && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onOpenBaseUpgrade();
              }}
              className={`pixel-btn rounded px-1.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${
                baseUpgradeStatus === 'ready'
                  ? 'animate-pulse bg-emerald-400 text-black hover:bg-emerald-300'
                  : baseUpgradeStatus === 'working'
                    ? 'border border-amber-400/70 bg-amber-900/70 text-amber-200'
                    : 'border border-amber-400/60 bg-[#3b281c] text-amber-200 hover:bg-[#4e3525]'
              }`}
            >
              {baseUpgradeStatus === 'ready'
                ? '✨ 승급 완료!'
                : baseUpgradeStatus === 'working'
                  ? '🔨 승급 중'
                  : `⬆️ ${baseLevel === 1 ? '뼈 움막' : '동굴 거처'}`}
            </button>
          )}
          {totalReadyBubbles > 0 && onHarvestAllBubbles && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onHarvestAllBubbles();
              }}
              className="pixel-btn animate-pulse rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-black hover:bg-amber-300 whitespace-nowrap"
            >
              ✨ {totalReadyBubbles}
            </button>
          )}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onToggleCollapsed();
            }}
            aria-label={t('village.expand')}
            title={t('village.expand')}
            className="pixel-btn flex h-6 w-6 items-center justify-center rounded border border-[#8b5a2b] bg-[#1e150f] text-amber-200 hover:bg-[#3b281c] active:scale-95"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg border-2 border-[#8b5a2b] bg-[#2b1d14]/95 p-2 text-xs text-amber-100 shadow-md space-y-1.5"
      onPointerDown={e => e.stopPropagation()}
      onTouchStart={e => e.stopPropagation()}
    >
      {/* Row 1: Title, Dynamic Grid Size, Day/Night Clock, Siege Trigger & Collapse Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <b className="text-sm text-amber-200 truncate leading-tight">
            {t('village.title', { size: gridSize, level: baseLevel })}
          </b>
          {onOpenBaseUpgrade && (baseLevel < 3 || baseUpgradeStatus !== 'idle') && (
            <button
              type="button"
              onClick={onOpenBaseUpgrade}
              className={`pixel-btn rounded px-1.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${
                baseUpgradeStatus === 'ready'
                  ? 'animate-pulse bg-emerald-400 text-black hover:bg-emerald-300'
                  : baseUpgradeStatus === 'working'
                    ? 'border border-amber-400/70 bg-amber-900/70 text-amber-200'
                    : 'border border-emerald-400/60 bg-emerald-950/70 text-emerald-200 hover:bg-emerald-900/70'
              }`}
            >
              {baseUpgradeStatus === 'ready'
                ? '✨ 거점 발전 완료!'
                : baseUpgradeStatus === 'working'
                  ? '🔨 거점 발전 공사 중'
                  : `⬆️ 거점 승급 (${baseLevel === 1 ? '뼈 움막' : '동굴 거처'})`}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCivTech}
            className="pixel-btn rounded border border-amber-500/50 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/25 whitespace-nowrap"
          >
            {eraTitleBadge}
          </button>
          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${phaseMeta.color}`}>
            {phaseMeta.icon} {t('village.day', { day: dayNumber })} · {tFac(`vhud.phase.${phase}`)}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {totalReadyBubbles > 0 && onHarvestAllBubbles && (
            <button
              type="button"
              onClick={onHarvestAllBubbles}
              className="pixel-btn animate-pulse rounded bg-amber-400 px-2 py-1 text-[11px] font-extrabold text-black hover:bg-amber-300 whitespace-nowrap"
            >
              {t('village.harvestAll', { count: totalReadyBubbles })}
            </button>
          )}
          {phase !== 'night' && (
            <button
              type="button"
              onClick={onTriggerNightSiege}
              className="pixel-btn flex items-center gap-1 rounded border border-rose-500/60 bg-rose-900/60 px-2 py-1 text-[10px] font-bold text-rose-100 hover:bg-rose-800 whitespace-nowrap"
              title={t('village.nightRaid', { dir: displayRaidDir })}
            >
              <Swords className="h-3 w-3 text-rose-300 shrink-0" />
              {t('village.nightRaid', { dir: displayRaidDir })}
            </button>
          )}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onToggleCollapsed();
            }}
            aria-expanded={true}
            aria-label={t('village.collapse')}
            title={t('village.collapse')}
            className="pixel-btn flex h-6 w-6 items-center justify-center rounded border border-[#8b5a2b] bg-[#1e150f] text-amber-200 hover:bg-[#3b281c] active:scale-95"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Compact Core Resources + SimCity Resident Needs & Heatmap/Perspective Strip */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#4a3322] pt-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="whitespace-nowrap">
            🪵 {t('village.wood')} <b className="text-amber-300">{woodCount}</b>
          </span>
          <span className="whitespace-nowrap">
            🪨 {t('village.stone')} <b className="text-amber-300">{stoneCount}</b>
          </span>
          <span className="whitespace-nowrap">
            🍖 {t('village.food')} <b className="text-amber-300">{foodCount}</b> ({freshnessPct}%)
          </span>
          {spoiledCount > 0 && (
            <button
              type="button"
              onClick={onOpenSmokehouse}
              className="rounded bg-lime-900/60 px-1.5 py-0.2 text-[10px] font-bold text-lime-300 underline whitespace-nowrap"
            >
              🤢 {spoiledCount}
            </button>
          )}
          <span className="whitespace-nowrap">
            🛡️ {t('village.wall')} <b className="text-sky-300">{totalWallHp}</b>
          </span>
          <span className="whitespace-nowrap">
            👥 {t('village.pop')} <b className="text-emerald-300">{t('village.popUnit', { count: residentCount })}</b>
          </span>
          <span
            className="rounded bg-emerald-950/60 border border-emerald-600/40 px-1.5 py-0.2 text-[10px] font-bold text-emerald-300 whitespace-nowrap"
            title={`Food ${needs.foodPct}% · Warmth ${needs.warmthPct}% · Shelter ${needs.shelterPct}%`}
          >
            {t('village.happiness', { pct: happinessPct })}
          </span>
        </div>

        {/* Heatmap Overlay Selector & Perspective Toggle (Zoom disabled for crisp clamped camera) */}
        <div className="flex flex-wrap items-center gap-1">
          <div className="flex items-center rounded border border-[#4a3322] bg-[#140e0a] p-0.5">
            {HEATMAP_BTNS.map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectHeatmap(b.id)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                  heatmap === b.id
                    ? 'bg-amber-600 text-white'
                    : 'text-amber-200/70 hover:text-amber-100'
                }`}
              >
                {tFac(`vhud.map.${b.id}`)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleIsoView}
            className="pixel-btn flex items-center gap-0.5 rounded border border-[#8b5a2b] bg-[#1e150f] px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-[#3b281c] whitespace-nowrap"
          >
            <Rotate3d className="h-3 w-3 shrink-0" />
            {isoView ? t('village.iso') : t('village.topdown')}
          </button>
        </div>
      </div>
    </div>
  );
}
