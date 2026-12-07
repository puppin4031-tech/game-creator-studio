import { customBuildingArtKey } from '@/lib/survival/buildingPresentation';
import custom_arrow_tower from '@/assets/survival/buildings/custom_arrow_tower.webp.asset.json';
import custom_healing_shelter from '@/assets/survival/buildings/custom_healing_shelter.webp.asset.json';
import custom_reinforced_storage from '@/assets/survival/buildings/custom_reinforced_storage.webp.asset.json';
import custom_beacon_tower from '@/assets/survival/buildings/custom_beacon_tower.webp.asset.json';
import custom_weatherproof_hut from '@/assets/survival/buildings/custom_weatherproof_hut.webp.asset.json';
import custom_spiked_barrier from '@/assets/survival/buildings/custom_spiked_barrier.webp.asset.json';
import type { PlacedVillageBuilding, VillageBuildingId } from '@/lib/survival/village';
import woodPillar from '@/assets/survival/building-icons/wood_pillar.webp.asset.json';
import branchFence from '@/assets/survival/building-icons/branch_fence.webp.asset.json';
import logPalisade from '@/assets/survival/building-icons/log_palisade.webp.asset.json';
import stoneWall from '@/assets/survival/building-icons/stone_wall.webp.asset.json';
import graniteWall from '@/assets/survival/building-icons/granite_wall.webp.asset.json';
import marbleWall from '@/assets/survival/building-icons/marble_wall.webp.asset.json';
import campfire from '@/assets/survival/building-icons/campfire.webp.asset.json';
import tribalHall from '@/assets/survival/building-icons/tribal_hall.webp.asset.json';
import wanderingShaman from '@/assets/survival/building-icons/wandering_shaman.webp.asset.json';
import brazier from '@/assets/survival/building-icons/brazier.webp.asset.json';
import torch from '@/assets/survival/building-icons/torch.webp.asset.json';
import primitiveStorage from '@/assets/survival/building-icons/primitive_storage.webp.asset.json';
import lumberHut from '@/assets/survival/building-icons/lumber_hut.webp.asset.json';
import smokehouse from '@/assets/survival/building-icons/smokehouse.webp.asset.json';
import primitiveTavern from '@/assets/survival/building-icons/primitive_tavern.webp.asset.json';
import tribeShelter from '@/assets/survival/building-icons/tribe_shelter.webp.asset.json';
import dinoShelter from '@/assets/survival/building-icons/dino_shelter.webp.asset.json';
import expeditionBarracks from '@/assets/survival/building-icons/expedition_barracks.webp.asset.json';
import buildWorkshop from '@/assets/survival/building-icons/build_workshop.webp.asset.json';
import stoneSmeltery from '@/assets/survival/building-icons/stone_smeltery.webp.asset.json';
import ancientAltar from '@/assets/survival/building-icons/ancient_altar.webp.asset.json';
import shamanTent from '@/assets/survival/building-icons/shaman_tent.webp.asset.json';
import goldenTotem from '@/assets/survival/building-icons/golden_totem.webp.asset.json';
import rexSkull from '@/assets/survival/building-icons/rex_skull.webp.asset.json';
import flowerBed from '@/assets/survival/building-icons/flower_bed.webp.asset.json';
import { TRADING_POST_PIXEL_ART_URL } from '@/assets/survival/tradingPostPixelArt';
import hutImg from '@/assets/survival/base-hut.png';
import caveImg from '@/assets/survival/base-cave.png';

const BUILDING_ICONS: Record<VillageBuildingId, { url: string }> = {
  wood_pillar: woodPillar,
  branch_fence: branchFence,
  log_palisade: logPalisade,
  stone_wall: stoneWall,
  granite_wall: graniteWall,
  marble_wall: marbleWall,
  campfire: campfire,
  tribal_hall: tribalHall,
  wandering_shaman: wanderingShaman,
  brazier: brazier,
  torch: torch,
  primitive_storage: primitiveStorage,
  lumber_hut: lumberHut,
  smokehouse: smokehouse,
  primitive_tavern: primitiveTavern,
  tribe_shelter: tribeShelter,
  dino_shelter: dinoShelter,
  expedition_barracks: expeditionBarracks,
  build_workshop: buildWorkshop,
  stone_smeltery: stoneSmeltery,
  ancient_altar: ancientAltar,
  shaman_tent: shamanTent,
  golden_totem: goldenTotem,
  rex_skull: rexSkull,
  flower_bed: flowerBed,
  building_trading_post: { url: TRADING_POST_PIXEL_ART_URL },
  custom_intent_building: buildWorkshop,
};

const CUSTOM_ICONS: Record<string, { url: string }> = {
  custom_arrow_tower,
  custom_healing_shelter,
  custom_reinforced_storage,
  custom_beacon_tower,
  custom_weatherproof_hut,
  custom_spiked_barrier,
};

interface BuildingIconProps {
  placed?: PlacedVillageBuilding;
  buildingId: VillageBuildingId;
  baseLevel?: 1 | 2 | 3;
  className?: string;
}

/** Visual-only artwork; building identity and construction rules stay unchanged. */
export default function BuildingIcon({ buildingId, placed, baseLevel, className = 'h-7 w-7' }: BuildingIconProps) {
  const customKey = placed ? customBuildingArtKey(placed) : null;
  const centralUpgradeUrl =
    buildingId === 'campfire' && baseLevel && baseLevel >= 2
      ? baseLevel >= 3
        ? caveImg
        : hutImg
      : null;
  const art = customKey
    ? CUSTOM_ICONS[customKey] ?? BUILDING_ICONS[buildingId]
    : centralUpgradeUrl
      ? { url: centralUpgradeUrl }
      : BUILDING_ICONS[buildingId];
  return (
    <img
      src={art.url}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`shrink-0 object-contain pixelated ${className}`}
    />
  );
}
