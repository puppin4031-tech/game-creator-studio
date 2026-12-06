import { expect, test } from 'bun:test';
import { recordSiegeImpact, siegeImpactProgress } from '../src/lib/sim/siegePresentation';
import { VILLAGE_BUILDINGS, buildingFootprintCells } from '../src/lib/survival/village';
import type { SimEnemy } from '../src/lib/sim/state';
import { createInitialSimState } from '../src/lib/sim/state';
import { tickVillageSim } from '../src/lib/sim/tick';
import type { VillageState } from '../src/lib/survival/village';

test('custom functional buildings retain the requested 1×1 footprint', () => {
  expect(VILLAGE_BUILDINGS.custom_intent_building.widthTiles).toBe(1);
  expect(VILLAGE_BUILDINGS.custom_intent_building.heightTiles).toBe(1);
  expect(buildingFootprintCells('custom_intent_building', 4, 5)).toEqual([{ x: 4, y: 5 }]);
});

test('wall attack presentation preserves enemy position, HP, attack and cooldown', () => {
  const enemy: SimEnemy = { id: 'raider', species: 'boar', name: 'Boar', x: 3, y: 4, hp: 75, maxHp: 75, atk: 11, speed: 1.05, facing: 1, attackCooldownSec: 0.95, hitFlashSec: 0, spawnDir: '북(N)' };
  recordSiegeImpact(enemy, { uid: 'granite-wall', x: 4, y: 4 }, 200, 1000);
  expect(enemy).toMatchObject({ x: 3, y: 4, hp: 75, atk: 11, attackCooldownSec: 0.95 });
  expect(enemy.siegeImpact?.destroyed).toBe(false);
  expect(siegeImpactProgress(enemy.siegeImpact, 1450)).toBeNull();
  recordSiegeImpact(enemy, { uid: 'granite-wall', x: 4, y: 4 }, 0, 2000);
  expect(enemy.siegeImpact?.destroyed).toBe(true);
  expect(siegeImpactProgress(enemy.siegeImpact, 2450)).toBe(0.5);
  expect(siegeImpactProgress(enemy.siegeImpact, 2900)).toBeNull();
});

test('actual granite wall attack emits presentation metadata and only existing damage', () => {
  const village: VillageState = { initialized: true, buildings: [{ uid: 'wall', buildingId: 'granite_wall', x: 4, y: 4, hp: 200, maxHp: 200 }] };
  const sim = createInitialSimState(village, 12);
  sim.phase = 'night'; sim.phaseTimerSec = 20; sim.residents = []; sim.flowDirty = false;
  sim.flowField.fill(100); sim.flowField[6 * sim.totalSize + 6] = 0;
  const enemy: SimEnemy = { id: 'boar', species: 'boar', name: 'Boar', x: 3.5, y: 4.5, hp: 75, maxHp: 75, atk: 11, speed: 1, facing: 1, attackCooldownSec: 0, hitFlashSec: 0, spawnDir: '북(N)' };
  sim.enemies = [enemy];
  tickVillageSim(sim, 0.1, village, { baseLevel: 1, playerLevel: 1, hasFoodInStorage: true });
  expect(sim.buildingHpMap.wall).toBe(189);
  expect(enemy.siegeImpact).toMatchObject({ buildingUid: 'wall', destroyed: false });
  expect(enemy.x).toBe(3.5); expect(enemy.y).toBe(4.5);
  sim.buildingHpMap.wall = 5; enemy.attackCooldownSec = 0;
  tickVillageSim(sim, 0.1, village, { baseLevel: 1, playerLevel: 1, hasFoodInStorage: true });
  expect(sim.buildingHpMap.wall).toBe(0);
  expect(enemy.siegeImpact?.destroyed).toBe(true);
});