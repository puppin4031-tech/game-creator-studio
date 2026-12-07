import { describe, expect, test } from 'bun:test';
import { ERA_ARTIFACTS, ERA_BUILDINGS, HISTORICAL_ERAS } from '../src/data/eraTechTree';
import { aggregateBaseYields, artifactResearchCost, buildEraBuilding, developEraArtifact, eraBenefits, eraForArtifacts, migrateEraProgress, settleEraYields, storageCapacityKg, scaledEraLoot } from '../src/lib/survival/eraProgression';
import { createStarterVillage } from '../src/lib/survival/village';
import { countOf } from '../src/lib/survival/inventory';
import { advanceSurvivalVitals } from '../src/lib/survival/metabolism';
import { petStats } from '../src/lib/survival/pets';
import type { Stack } from '../src/lib/survival/types';
const fresh = () => ({...migrateEraProgress(null),storage:[] as Stack[],backpack:[] as Stack[],techs:[] as string[],village:createStarterVillage()});
const building = (id:string,level=1) => ({eraBuildings:{[id]:{level,uid:id}}});
describe('historical civilization progression',()=>{
 test('exactly five sequential eras with 3/3/4/4/3 artifacts',()=>{
  expect(HISTORICAL_ERAS.map(e=>e.id)).toEqual([1,2,3,4,5]);
  expect(HISTORICAL_ERAS.map(e=>e.artifacts.length)).toEqual([3,3,4,4,3]);
 });
 test('new and legacy saves start in era one with no free research/buildings',()=>{
  expect(migrateEraProgress({level:20,techs:['iron']})).toMatchObject({currentEra:1,developedArtifacts:[],eraBuildings:{}});
 });
 test('malformed and future artifacts cannot skip a milestone',()=>{
  expect(migrateEraProgress({currentEra:5,developedArtifacts:['iron_farm','fake','handaxe'],eraBuildings:{iron_furnace:{level:999,uid:'x'}}})).toMatchObject({currentEra:1,developedArtifacts:['handaxe'],eraBuildings:{}});
 });
 test('each era advances only when all its key artifacts are developed',()=>{
  const ids:string[]=[];
  for(const era of HISTORICAL_ERAS){for(const id of era.artifacts.slice(0,-1))ids.push(id);expect(eraForArtifacts(ids)).toBe(era.id);ids.push(era.artifacts[era.artifacts.length-1]);expect(eraForArtifacts(ids)).toBe(Math.min(5,era.id+1));}
 });
 test('research pays storage first and takes only the remainder from backpack',()=>{
  const s=fresh();s.storage=[{itemId:'flint',count:2},{itemId:'branch',count:1}];s.backpack=[{itemId:'flint',count:2},{itemId:'branch',count:2}];
  const n=developEraArtifact(s,'handaxe');expect(n?.storage).toEqual([]);expect(countOf(n?.backpack??[],'flint')).toBe(1);expect(countOf(n?.backpack??[],'branch')).toBe(1);
  expect(n?.techs).toContain('knapping');expect(n?.developedArtifacts).toEqual(['handaxe']);
 });
 test('duplicate research, future research and missing materials never charge resources',()=>{
  const s=fresh();expect(developEraArtifact(s,'handaxe')).toBeNull();expect(developEraArtifact(s,'iron_farm')).toBeNull();s.developedArtifacts=['handaxe'];expect(developEraArtifact(s,'handaxe')).toBeNull();expect(s.storage).toEqual([]);
 });
 test('a linked blueprint requires its artifact, then places and upgrades one actual tile',()=>{
  const s=fresh();s.storage=[{itemId:'branch',count:400},{itemId:'hide',count:400}];expect(buildEraBuilding(s,'lean_to','x')).toBeNull();s.developedArtifacts=['handaxe'];
  const n=buildEraBuilding(s,'lean_to','x');expect(n?.eraBuildings.lean_to).toEqual({level:1,uid:'x'});expect(n?.village.buildings.find(b=>b.uid==='x')?.customName).toBe('막집');
  if(!n)throw Error('build failed');const u=buildEraBuilding(n,'lean_to','unused');expect(u?.eraBuildings.lean_to).toEqual({level:2,uid:'x'});expect(u?.village.buildings.filter(b=>b.uid==='x')).toHaveLength(1);
  if(!u)throw Error('upgrade failed');const max=buildEraBuilding(u,'lean_to','unused');expect(max?.eraBuildings.lean_to.level).toBe(3);if(!max)throw Error('max failed');expect(buildEraBuilding(max,'lean_to','unused')).toBeNull();
 });
 test('full map construction is atomic and loses no materials',()=>{
  const s=fresh();s.developedArtifacts=['handaxe'];s.storage=[{itemId:'branch',count:32},{itemId:'hide',count:8}];s.village.buildings=Array.from({length:144},(_,i)=>({uid:String(i),buildingId:'brazier',x:i%12,y:Math.floor(i/12),hp:100,maxHp:100}));
  expect(buildEraBuilding(s,'lean_to','new')).toBeNull();expect(s.storage[0].count).toBe(32);
 });
 test('timeless hearth/granary/brickworks/stoneworks/dolmen stack across all later eras',()=>{
  const eraBuildings=Object.fromEntries(['hearth','granary','brickworks','stoneworks','dolmen_temple'].map(id=>[id,{level:1,uid:id}]));
  expect(ERA_BUILDINGS.filter(b=>b.timeless).map(b=>b.id)).toEqual(['hearth','granary','brickworks','stoneworks','dolmen_temple']);
  expect(aggregateBaseYields({currentEra:5,eraBuildings})).toEqual({production:9,food:3,divinity:5,currency:0});
 });
 for(const [id,key,value] of [['hearth','food',1],['drying_rack','production',1],['granary','food',2],['brickworks','production',2],['stoneworks','production',7],['dolmen_temple','divinity',5],['iron_furnace','production',12],['great_temple','divinity',10]] as const){
  test(`${id} yields ${key} +${value}`,()=>expect(aggregateBaseYields(building(id))[key]).toBe(value));
 }
 test('upgrade yields add once per building level, not once per UI visit',()=>expect(aggregateBaseYields(building('stoneworks',3)).production).toBe(21));
 test('lean-to improves rest HP recovery by exactly 20%',()=>expect(eraBenefits(building('lean_to')).restMult).toBe(1.2));
 test('watchtower increases defense range by exactly 25%',()=>expect(eraBenefits(building('watchtower')).defenseRangeMult).toBe(1.25));
 test('pit-house village increases max tribe from 10 to 13',()=>expect(10+eraBenefits(building('pit_village')).tribeBonus).toBe(13));
 test('granary increases storage capacity by exactly 50%',()=>expect(storageCapacityKg(building('granary'))/storageCapacityKg({})).toBe(1.5));
 test('animal pen improves hatch speed and pet growth by exactly 20%',()=>{
  const mult=eraBenefits(building('animal_pen')).petGrowthMult;expect(mult).toBe(1.2);expect(petStats(1,mult).maxHp).toBe(96);expect(petStats(1,mult).attack).toBeCloseTo(14.4);expect(1200/mult).toBe(1000);
 });
 test('moat reduces raid damage by exactly 40%',()=>expect(100*eraBenefits(building('moat')).raidDamageMult).toBe(60));
 test('trading post improves trade and expedition rewards by exactly 50%',()=>expect(scaledEraLoot(building('trading_post'),[{itemId:'shell',count:10}])).toEqual([{itemId:'shell',count:15}]));
 test('bronze furnace and iron furnace unlock distinct smelting',()=>{expect(eraBenefits(building('bronze_furnace'))).toMatchObject({bronze:true,iron:false});expect(eraBenefits(building('iron_furnace')).iron).toBe(true)});
 test('great temple applies permanent tribe-wide growth without expiring timers',()=>expect(eraBenefits(building('great_temple')).tribeBuff).toBe(1.1));
 test('production speeds crafting and boosts new equipment durability',()=>expect(eraBenefits(building('stoneworks'))).toMatchObject({craftSpeed:1.35,gearDurability:1.07}));
 test('divinity improves both mastery XP and paid artifact research',()=>{
  expect(eraBenefits(building('great_temple')).masteryMult).toBe(1.5);expect(artifactResearchCost(building('great_temple'),'handaxe')).toEqual([{itemId:'flint',count:2},{itemId:'branch',count:2}]);
 });
 test('food/currency income settles once and clamps offline collection to 24h',()=>{
  const s={...building('hearth'),hunger:50,lastTickAt:0,eraYieldAt:0,storage:[] as Stack[]};const n=settleEraYields(s,3_600_000);expect(countOf(n.storage,'cooked_meat')).toBe(1);expect(settleEraYields(n,3_600_000).storage).toEqual(n.storage);expect(countOf(settleEraYields(s,48*3_600_000).storage,'cooked_meat')).toBe(24);
  expect(countOf(settleEraYields({...s,...building('trading_post')},3_600_000).storage,'shell')).toBe(1);
 });
 test('food offsets hunger loss during an offline return',()=>{
  const s={...building('hearth'),hp:100,hunger:50,lastTickAt:0,eraYieldAt:0,storage:[] as Stack[]};const n=advanceSurvivalVitals(settleEraYields(s,3_600_000),3_600_000);expect(n.hunger).toBeGreaterThanOrEqual(50);
 });
 test('new research tree has no fossil research dependencies',()=>expect(ERA_ARTIFACTS.flatMap(a=>a.cost).some(c=>c.itemId.includes('fossil'))).toBe(false));
});
