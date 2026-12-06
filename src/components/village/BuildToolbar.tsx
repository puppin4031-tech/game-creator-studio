import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import BuildingIcon from './BuildingIcon';
import {
  Building2,
  Hammer,
  Info,
  Route,
  ShieldAlert,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  isArtisanUnlocked,
  VILLAGE_BUILDING_LIST,
  type ShamanSkillMap,
  type VillageBuildingCategory,
  type VillageBuildingDef,
  type VillageBuildingId,
  type VillageState,
} from '@/lib/survival/village';
import { hasAll } from '@/lib/survival/inventory';
import type { Stack } from '@/lib/survival/types';
import type { TerrainToolKind } from './VillageCanvas';
import { useLanguage } from '@/i18n/LanguageContext';

export type BottomDockTab = 'build' | 'facility' | 'tribe' | 'defense';

interface BuildToolbarProps {
  activeTab: BottomDockTab;
  onSelectTab: (tab: BottomDockTab) => void;
  buildMode: boolean;
  onToggleBuildMode: (on: boolean) => void;
  catFilter: 'all' | VillageBuildingCategory;
  onSelectCatFilter: (c: 'all' | VillageBuildingCategory) => void;
  selectedBuildId: VillageBuildingId;
  onSelectBuildId: (id: VillageBuildingId) => void;
  onInspectBuilding: (def: VillageBuildingDef) => void;
  lineDragMode: boolean;
  onToggleLineDragMode: () => void;
  terrainTool: TerrainToolKind;
  onSelectTerrainTool: (t: TerrainToolKind) => void;
  vState: VillageState;
  baseLevel: 1 | 2 | 3;
  playerLevel?: number;
  ownedPool: Stack[];
  shamanSkills?: ShamanSkillMap;
  spoiledCount: number;
  questAlert: boolean;
  children?: React.ReactNode;
}

export default function BuildToolbar({
  activeTab,
  onSelectTab,
  buildMode,
  onToggleBuildMode,
  catFilter,
  onSelectCatFilter,
  selectedBuildId,
  onSelectBuildId,
  onInspectBuilding,
  lineDragMode,
  onToggleLineDragMode,
  terrainTool,
  onSelectTerrainTool,
  vState,
  baseLevel,
  playerLevel = 1,
  ownedPool,
  shamanSkills,
  spoiledCount,
  questAlert,
  children,
}: BuildToolbarProps) {
  const { tFac } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const dockTabs = [
    { id: 'build', icon: Hammer, label: tFac('vbar.tabBuild') },
    { id: 'facility', icon: Building2, label: tFac('vbar.tabFacility') },
    { id: 'tribe', icon: Users, label: tFac('vbar.tabTribe') },
    { id: 'defense', icon: ShieldAlert, label: tFac('vbar.tabDefense') },
  ] as const;
  const filteredCatalog = VILLAGE_BUILDING_LIST.filter(
    b => b.id !== 'custom_intent_building' && (catFilter === 'all' || b.category === catFilter)
  );

  return (
    <div className="relative text-xs text-foreground" data-village-ui="true">
      <div className="flex items-center justify-center gap-3 border-t border-border bg-background py-1" role="group" aria-label="거점 메뉴">
        {dockTabs.map(({ id, icon: Icon, label }) => (
          <Button key={id} type="button" variant={expanded && activeTab === id ? 'default' : 'ghost'} size="icon"
            className="relative h-11 w-11" aria-label={label} title={label} aria-expanded={expanded && activeTab === id}
            onClick={() => {
              const next = !expanded || activeTab !== id;
              setExpanded(next);
              onSelectTab(id);
              if (id !== 'build') onToggleBuildMode(false);
            }}>
            <Icon className="!h-6 !w-6" />
            {id === 'facility' && (spoiledCount > 0 || questAlert) && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive" />}
          </Button>
        ))}
      </div>
      {expanded && <section aria-label={dockTabs.find(t => t.id === activeTab)?.label}
        className="absolute inset-x-0 bottom-full z-30 max-h-[45dvh] overflow-y-auto overscroll-contain rounded-t-md border border-border bg-background p-2 shadow-lg">
        <div className="sticky top-0 z-10 mb-1 flex items-center justify-between bg-background">
          <b>{dockTabs.find(t => t.id === activeTab)?.label}</b>
          <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="거점 메뉴 닫기" onClick={() => setExpanded(false)}><X className="!h-4 !w-4" /></Button>
        </div>
      {/* Tab 1: Build & SimCity Terrain / Road Tools */}
      {activeTab === 'build' && (
        <div className="space-y-2">
          {/* Category Filter + Continuous Wall Drag + Road / Forest Clear Tools */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div role="tablist" aria-label="건설 시설 분류" className="flex max-w-full gap-1 overflow-x-auto">
              {(
                [
                  ['all', tFac('vbar.catAll')],
                  ['wall', tFac('vbar.catWall')],
                  ['facility', tFac('vbar.catFacility')],
                  ['decor', tFac('vbar.catDecor')],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={catFilter === id && terrainTool === 'none'}
                  onClick={() => {
                    onSelectTerrainTool('none');
                    onSelectCatFilter(id);
                  }}
                  className={`pixel-btn h-11 px-2 text-[11px] font-bold ${
                    catFilter === id && terrainTool === 'none'
                      ? 'bg-accent text-accent-foreground'
                      : 'bg-card text-card-foreground border border-border'
                  }`}
                >
                  {label}
                </Button>
              ))}
            </div>

            {/* SimCity Road Paving, Terrain Clearing, and Continuous Wall Drag Toggle */}
            <div className="flex flex-wrap items-center gap-1">
              <Button
                type="button"
                onClick={onToggleLineDragMode}
                className={`pixel-btn h-11 px-2 text-[10px] font-bold border ${
                  lineDragMode
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-[#140e0a] text-amber-200/80 border-[#4a3322]'
                }`}
                title="손가락으로 끌어서 성벽이나 오솔길을 한 줄로 연속 설치합니다"
              >
                {tFac('vbar.lineDrag', { state: lineDragMode ? 'ON' : 'OFF' })}
              </Button>

              <Button
                type="button"
                onClick={() => { onSelectTerrainTool(terrainTool === 'path' ? 'none' : 'path'); onToggleBuildMode(true); setExpanded(false); }}
                className={`pixel-btn flex items-center gap-1 h-11 px-2 text-[10px] font-bold border ${
                  terrainTool === 'path'
                    ? 'bg-accent text-accent-foreground border-accent'
                    : 'bg-[#140e0a] text-amber-200/80 border-[#4a3322]'
                }`}
                title="오솔길 도로를 깔면 짐꾼과 주민의 이동·물류 속도가 +60% 빨라집니다"
              >
                <Route className="h-3 w-3" />
                {tFac('vbar.pathPave')}
              </Button>

              <Button
                type="button"
                onClick={() => { onSelectTerrainTool(terrainTool === 'clear' ? 'none' : 'clear'); onToggleBuildMode(true); setExpanded(false); }}
                className={`pixel-btn flex items-center gap-1 h-11 px-2 text-[10px] font-bold border ${
                  terrainTool === 'clear'
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-[#140e0a] text-amber-200/80 border-[#4a3322]'
                }`}
                title="숲·바위 지형을 개간해 건설 부지를 확보하거나 도로를 잔디로 되돌립니다"
              >
                <Trees className="h-3 w-3" />
                {tFac('vbar.clearTerrain')}
              </Button>
            </div>
          </div>

          {terrainTool !== 'none' ? (
            <div className="rounded border border-amber-500/40 bg-amber-950/30 p-2 text-[11px] text-amber-200">
              {terrainTool === 'path'
                ? '🛣️ [오솔길 포장 모드] 맵 타일을 탭하거나 드래그해 작업장과 창고 사이에 오솔길을 연결하세요 (짐꾼 운반 속도 +60%).'
                : '🪓 [지형 개간 모드] 숲·암석 타일이나 기존 오솔길을 탭해 평지(잔디)로 개간합니다. (주의: 벌목장·제련소 옆 숲/암석은 남겨두면 생산 시너지를 줍니다!)'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 overflow-y-auto">
              {filteredCatalog.map(def => {
                const artisanOk = isArtisanUnlocked(shamanSkills, def.id);
                const playerLvOk = !def.minPlayerLevel || playerLevel >= def.minPlayerLevel;
                const unlocked = baseLevel >= def.unlockBaseLevel && artisanOk && playerLvOk;
                const affordable = hasAll(ownedPool, def.cost);
                const count = vState.buildings.filter(b => b.buildingId === def.id).length;
                const capped = def.maxCount !== undefined && count >= def.maxCount;
                const active = selectedBuildId === def.id;

                return (
                  <div
                    key={def.id}
                    className={`flex items-center justify-between border-b border-border transition-colors ${
                      active
                        ? 'bg-accent/20 text-foreground font-bold'
                        : !unlocked
                          ? 'opacity-50'
                          : affordable && !capped
                            ? 'hover:bg-muted'
                            : 'opacity-75'
                    }`}
                  >
                    <Button
                      type="button"
                      disabled={!unlocked || capped}
                      onClick={() => { onSelectBuildId(def.id); onToggleBuildMode(true); setExpanded(false); }}
                      variant="ghost" className="flex h-auto min-h-11 flex-1 items-center justify-start gap-1.5 px-1 py-1.5 text-left min-w-0"
                    >
                      <BuildingIcon buildingId={def.id} />
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-xs font-bold">{tFac(`vb.${def.id}`) === `vb.${def.id}` ? def.name : tFac(`vb.${def.id}`)}</span>
                          {active && <span className="text-[10px] text-primary">✓</span>}
                        </div>
                        <div className="flex items-center gap-1 text-[9px]">
                          <span className="px-1 text-muted-foreground">
                            {tFac('vbar.tiles', { n: def.widthTiles * def.heightTiles, w: def.widthTiles, h: def.heightTiles })}
                          </span>
                          {!unlocked ? (
                            <span className="text-destructive font-semibold">
                              {!playerLvOk ? `족장 Lv.${def.minPlayerLevel}` : `Lv.${def.unlockBaseLevel}`}
                            </span>
                          ) : capped ? (
                            <span className="text-muted-foreground">{tFac('vbar.capped')}</span>
                          ) : !affordable ? (
                            <span className="text-destructive font-semibold">{tFac('vbar.noMats')}</span>
                          ) : (
                            <span className="text-primary font-semibold">{tFac('vbar.canPlace')}</span>
                          )}
                        </div>
                      </div>
                    </Button>
                    <Button
                      type="button"
                      aria-label={`${def.name} 상세 정보`}
                      onClick={e => {
                        e.stopPropagation();
                        onInspectBuilding(def);
                      }}
                      variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Other Tabs Content Rendered via FacilityDrawer children */}
      {activeTab !== 'build' && children}
      </section>}
    </div>
  );
}
