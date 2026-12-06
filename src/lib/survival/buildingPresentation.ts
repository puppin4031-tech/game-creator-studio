import type { PlacedVillageBuilding, VillageBuildingDef } from './village';

/** Artwork is derived from existing saved mechanics, not an AI-provided sprite/NPC identity. */
export function customBuildingArtKey(building: Pick<PlacedVillageBuilding, 'buildingId' | 'customCategory' | 'customMechanics'>): string | null {
  if (building.buildingId !== 'custom_intent_building') return null;
  const mechanics = building.customMechanics ?? [];
  if (mechanics.includes('AUTO_ARROW')) return 'custom_arrow_tower';
  if (mechanics.includes('NIGHT_VISION')) return 'custom_beacon_tower';
  if (mechanics.includes('HEAL_AURA')) return 'custom_healing_shelter';
  if (mechanics.includes('STORAGE_UP')) return 'custom_reinforced_storage';
  if (building.customCategory === 'fence' || mechanics.includes('WALL_BLOCK')) return 'custom_spiked_barrier';
  if (building.customCategory === 'tower') return 'custom_arrow_tower';
  return 'custom_weatherproof_hut';
}

export function buildingDisplayScale(def: Pick<VillageBuildingDef, 'category'>, customCategory?: PlacedVillageBuilding['customCategory']): number {
  return def.category === 'wall' || customCategory === 'fence' ? 1 : 0.8;
}