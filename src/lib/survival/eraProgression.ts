import { ERA_ARTIFACTS, ERA_BUILDINGS, HISTORICAL_ERAS, type EraId, type BaseYields } from '@/data/eraTechTree';
import { addStacks, countOf, removeStacks, stackWeight } from './inventory';
import { buildingAtTile, buildingFootprintCells, ensureVillageState, getVillageGridSize, placeVillageBuilding, VILLAGE_BUILDINGS, type VillageState } from './village';
import type { Stack } from './types';

export interface EraBuildingState { level: number; uid: string }
export interface EraProgress {
  currentEra: EraId;
  developedArtifacts: string[];
  eraBuildings: Record<string, EraBuildingState>;
  eraYieldAt?: number;
}
export function eraForArtifacts(ids: string[]): EraId {
  let era: EraId = 1;
  for (const def of HISTORICAL_ERAS.slice(0, 4)) {
    if (!def.artifacts.every(id => ids.includes(id))) break;
    era = (def.id + 1) as EraId;
  }
  return era;
}
export function migrateEraProgress(raw: unknown): EraProgress {
  const p = raw && typeof raw === 'object' ? raw as Partial<EraProgress> : {};
  const ids = new Set(Array.isArray(p.developedArtifacts) ? p.developedArtifacts.filter(id => typeof id === 'string') : []);
  const developedArtifacts: string[] = [];
  // Ignore future-era records that have no prerequisite milestone evidence.
  for (const era of HISTORICAL_ERAS) {
    if (era.id > eraForArtifacts(developedArtifacts)) break;
    developedArtifacts.push(...era.artifacts.filter(id => ids.has(id)));
  }
  const eraBuildings: Record<string, EraBuildingState> = {};
  for (const def of ERA_BUILDINGS) {
    const entry = p.eraBuildings?.[def.id];
    if (entry && typeof entry.uid === 'string' && Number.isInteger(entry.level) && entry.level >= 1 && entry.level <= 3 && developedArtifacts.includes(def.artifact)) {
      eraBuildings[def.id] = { level: entry.level, uid: entry.uid };
    }
  }
  return { currentEra: eraForArtifacts(developedArtifacts), developedArtifacts, eraBuildings,
    eraYieldAt: typeof p.eraYieldAt === 'number' && Number.isFinite(p.eraYieldAt) ? Math.min(Date.now(), p.eraYieldAt) : Date.now() };
}
export function aggregateBaseYields(p: Partial<EraProgress>): BaseYields {
  const total: BaseYields = { production:0, food:0, divinity:0, currency:0 };
  for (const def of ERA_BUILDINGS) {
    const level = p.eraBuildings?.[def.id]?.level ?? 0;
    if (!Number.isInteger(level) || level < 1 || level > 3) continue;
    for (const key of Object.keys(total) as (keyof BaseYields)[]) total[key] += (def.yields[key] ?? 0) * level;
  }
  return total;
}
export function eraBenefits(p: Partial<EraProgress>) {
  const y = aggregateBaseYields(p);
  const has = (id: string) => (p.eraBuildings?.[id]?.level ?? 0) > 0;
  return { yields:y, craftSpeed:1 + y.production * .05, gearDurability:1 + Math.min(.5, y.production * .01),
    researchSpeed:1 + y.divinity * .05, masteryMult:1 + y.divinity * .05,
    foodPerHour:y.food, restMult:has('lean_to') ? 1.2 : 1,
    defenseRangeMult:has('watchtower') ? 1.25 : 1, tribeBonus:has('pit_village') ? 3 : 0,
    storageMult:has('granary') ? 1.5 : 1, petGrowthMult:has('animal_pen') ? 1.2 : 1,
    raidDamageMult:has('moat') ? .6 : 1, tradeMult:has('trading_post') ? 1.5 : 1,
    tribeBuff:has('great_temple') ? 1.1 : 1, cooking:has('hearth'), bronze:has('bronze_furnace'), iron:has('iron_furnace') };
}
export function eraBuildingCost(id: string, level: number): Stack[] {
  return (ERA_BUILDINGS.find(b => b.id === id)?.cost ?? []).map(s => ({ ...s, count:s.count * (level + 1) }));
}
export function artifactResearchCost(p: Partial<EraProgress>, id: string): Stack[] {
  const speed = eraBenefits(p).researchSpeed;
  return (ERA_ARTIFACTS.find(a => a.id === id)?.cost ?? []).map(s => ({...s, count:Math.max(1, Math.ceil(s.count / speed))}));
}
function pay(p: {storage:Stack[]; backpack:Stack[]}, cost:Stack[]) {
  if (!cost.every(c => countOf(addStacks(p.storage,p.backpack),c.itemId) >= c.count)) return null;
  let storage = p.storage, backpack = p.backpack;
  for (const c of cost) {
    const take = Math.min(countOf(storage,c.itemId), c.count);
    storage = removeStacks(storage,[{itemId:c.itemId,count:take}]) ?? storage;
    backpack = removeStacks(backpack,[{itemId:c.itemId,count:c.count-take}]) ?? backpack;
  }
  return {storage,backpack};
}
interface EraSave extends EraProgress { storage:Stack[]; backpack:Stack[]; village?:VillageState; altar?:boolean; techs:string[] }
export function developEraArtifact<T extends EraSave>(p:T,id:string): T | null {
  const def = ERA_ARTIFACTS.find(a => a.id === id);
  if (!def || def.era > p.currentEra || p.developedArtifacts.includes(id)) return null;
  const paid = pay(p, artifactResearchCost(p,id));
  if (!paid) return null;
  const developedArtifacts = [...p.developedArtifacts,id];
  return {...p,...paid,developedArtifacts,currentEra:eraForArtifacts(developedArtifacts),techs:Array.from(new Set([...p.techs,...(def.grantsTechs ?? [])]))};
}
export function buildEraBuilding<T extends EraSave>(p:T,id:string,uid:string):T | null {
  const def = ERA_BUILDINGS.find(b => b.id === id);
  const level = p.eraBuildings[id]?.level ?? 0;
  if (!def || def.era > p.currentEra || !p.developedArtifacts.includes(def.artifact) || level >= 3) return null;
  const paid = pay(p,eraBuildingCost(id,level));
  if (!paid) return null;
  let village = ensureVillageState(p.village,!!p.altar);
  let tileUid = p.eraBuildings[id]?.uid;
  if (!tileUid) {
    const size = getVillageGridSize(village.shamanLevel);
    let slot: {x:number;y:number} | undefined;
    for (let y=0; y<size && !slot; y++) for (let x=0; x<size && !slot; x++) {
      const cells=buildingFootprintCells(def.art,x,y);
      if (cells.every(c => c.x>=0 && c.y>=0 && c.x<size && c.y<size && !buildingAtTile(village,c.x,c.y))) slot={x,y};
    }
    if (!slot) return null;
    tileUid=uid;
    village=placeVillageBuilding(village,def.art,slot.x,slot.y,uid);
    village={...village,buildings:village.buildings.map(b => b.uid===uid ? {...b,customName:def.name,customDesc:def.effect} : b)};
  } else {
    if (!village.buildings.some(b => b.uid===tileUid)) return null;
    village={...village,buildings:village.buildings.map(b => b.uid===tileUid ? {...b,maxHp:VILLAGE_BUILDINGS[def.art].maxHp*(level+1),hp:VILLAGE_BUILDINGS[def.art].maxHp*(level+1)} : b)};
  }
  return {...p,...paid,village,eraBuildings:{...p.eraBuildings,[id]:{level:level+1,uid:tileUid}}};
}
export function settleEraYields<T extends Partial<EraProgress> & {storage:Stack[];hunger:number;lastTickAt:number}>(p:T,now:number):T {
  const at=p.eraYieldAt ?? now;
  const hours=Math.max(0,Math.floor((now-at)/3_600_000));
  const y=aggregateBaseYields(p);
  // Food income compensates hunger elapsed since the last vital settlement, including offline time.
  const elapsed=Math.max(0,now-p.lastTickAt)/3_600_000;
  return {...p,hunger:Math.min(100,p.hunger+y.food*elapsed*10),
    storage:hours>0 ? addStacks(p.storage,[...(y.food ? [{itemId:'cooked_meat' as const,count:y.food*Math.min(24,hours)}] : []),...(y.currency ? [{itemId:'shell' as const,count:y.currency*Math.min(24,hours)}] : [])]) : p.storage,
    eraYieldAt:hours>0 ? at+hours*3_600_000 : at};
}
export function storageCapacityKg(p:Partial<EraProgress>) { return 1000*eraBenefits(p).storageMult; }
export function scaledEraLoot(p:Partial<EraProgress>,loot:Stack[]) { return loot.map(s => ({...s,count:Math.floor(s.count*eraBenefits(p).tradeMult)})); }
export function canStoreEraStack(p:Partial<EraProgress> & {storage:Stack[]},items:Stack[]) { return stackWeight(addStacks(p.storage,items))<=storageCapacityKg(p); }
