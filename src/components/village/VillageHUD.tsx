import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Rotate3d,
  Swords,
} from 'lucide-react';
import type { HeatmapOverlayKind, SimDayPhase } from '@/lib/sim/state';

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
}: VillageHUDProps) {
  const phaseMeta = PHASE_BADGE[phase];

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
          aria-label="부족거점 상단 정보 펼치기"
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <span className="truncate font-bold text-amber-200">
            🔥 부족거점 ({gridSize}×{gridSize}) Lv.{baseLevel}
          </span>
          <span className="shrink-0 text-[10px] text-amber-300/80">
            {phaseMeta.icon} {dayNumber}일차
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {totalReadyBubbles > 0 && onHarvestAllBubbles && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onHarvestAllBubbles();
              }}
              className="pixel-btn animate-pulse rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-black hover:bg-amber-300"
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
            aria-label="상단 정보 펼치기"
            title="상단 정보 펼치기"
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
        <div className="flex flex-wrap items-center gap-1.5">
          <b className="text-sm text-amber-200">
            🔥 부족거점 ({gridSize}×{gridSize}) · Lv.{baseLevel}
          </b>
          <button
            type="button"
            onClick={onOpenCivTech}
            className="pixel-btn rounded border border-amber-500/50 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/25"
          >
            {eraTitleBadge}
          </button>
          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${phaseMeta.color}`}>
            {phaseMeta.icon} {dayNumber}일차 · {phaseMeta.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {totalReadyBubbles > 0 && onHarvestAllBubbles && (
            <button
              type="button"
              onClick={onHarvestAllBubbles}
              className="pixel-btn animate-pulse rounded bg-amber-400 px-2 py-1 text-[11px] font-extrabold text-black hover:bg-amber-300"
            >
              ✨ 일괄 수확 ({totalReadyBubbles})
            </button>
          )}
          {phase !== 'night' && (
            <button
              type="button"
              onClick={onTriggerNightSiege}
              className="pixel-btn flex items-center gap-1 rounded border border-rose-500/60 bg-rose-900/60 px-2 py-1 text-[10px] font-bold text-rose-100 hover:bg-rose-800"
              title={`${upcomingRaidDir} 방면 야간 습격 방어전 즉시 시작`}
            >
              <Swords className="h-3 w-3 text-rose-300" />
              밤 습격 ({upcomingRaidDir})
            </button>
          )}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onToggleCollapsed();
            }}
            aria-expanded={true}
            aria-label="상단 정보 접기"
            title="상단 정보 접기"
            className="pixel-btn flex h-6 w-6 items-center justify-center rounded border border-[#8b5a2b] bg-[#1e150f] text-amber-200 hover:bg-[#3b281c] active:scale-95"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Compact Core Resources + SimCity Resident Needs & Heatmap/Perspective Strip */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#4a3322] pt-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span title="보유 목재 (통나무+나뭇가지)">
            🪵 목재 <b className="text-amber-300">{woodCount}</b>
          </span>
          <span title="보유 석재 (부싯돌+돌)">
            🪨 석재 <b className="text-amber-300">{stoneCount}</b>
          </span>
          <span title="보유 식량 및 신선도">
            🍖 식량 <b className="text-amber-300">{foodCount}</b> ({freshnessPct}%)
          </span>
          {spoiledCount > 0 && (
            <button
              type="button"
              onClick={onOpenSmokehouse}
              className="rounded bg-lime-900/60 px-1.5 py-0.2 text-[10px] font-bold text-lime-300 underline"
            >
              🤢 상한음식 {spoiledCount}
            </button>
          )}
          <span title="총 성벽 내구도">
            🛡️ 성벽 <b className="text-sky-300">{totalWallHp}</b>
          </span>
          <span title="거점 상주 인구">
            👥 인구 <b className="text-emerald-300">{residentCount}명</b>
          </span>
          <span
            className="rounded bg-emerald-950/60 border border-emerald-600/40 px-1.5 py-0.2 text-[10px] font-bold text-emerald-300"
            title={`식량 ${needs.foodPct}% · 온기 ${needs.warmthPct}% · 쉼터 ${needs.shelterPct}%`}
          >
            😊 행복도 {happinessPct}%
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
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                  heatmap === b.id
                    ? 'bg-amber-600 text-white'
                    : 'text-amber-200/70 hover:text-amber-100'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleIsoView}
            className="pixel-btn flex items-center gap-0.5 rounded border border-[#8b5a2b] bg-[#1e150f] px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-[#3b281c]"
            title="진정한 2.5D 아이소메트릭 / 탑다운 전환"
          >
            <Rotate3d className="h-3 w-3" />
            {isoView ? '아이소' : '탑다운'}
          </button>
        </div>
      </div>
    </div>
  );
}
