/**
 * Crisp 16-bit pixel-art SVG data URIs (`shape-rendering="crispEdges"`) used as
 * built-in fallbacks whenever custom PNG sheets are not uploaded in `/admin/sprites`
 * under `building_trading_post` or `npc_wandering_merchant`.
 */

const encodeSvg = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

/**
 * 2x2 Trading Post (`building_trading_post`):
 * Wooden stall with striped leather awning, hanging shell sign, clay pots, dried meat & coiled rope.
 */
export const TRADING_POST_PIXEL_ART_URL = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">
  <!-- Ground shadow -->
  <rect x="2" y="27" width="28" height="3" fill="#1a110b" opacity="0.45"/>
  <!-- Back wooden posts -->
  <rect x="4" y="9" width="2" height="19" fill="#4a2e19"/>
  <rect x="26" y="9" width="2" height="19" fill="#4a2e19"/>
  <!-- Interior shade -->
  <rect x="6" y="12" width="20" height="10" fill="#2b1d14"/>
  <!-- Hanging jerky strips inside stall -->
  <rect x="9" y="13" width="2" height="4" fill="#991b1b"/>
  <rect x="12" y="13" width="2" height="5" fill="#b91c1c"/>
  <rect x="9" y="12" width="6" height="1" fill="#78350f"/>
  <!-- Striped leather awning (terracotta & parchment) -->
  <rect x="2" y="5" width="28" height="2" fill="#2b1d14"/>
  <rect x="3" y="7" width="4" height="5" fill="#c2410c"/>
  <rect x="7" y="7" width="4" height="5" fill="#fef3c7"/>
  <rect x="11" y="7" width="4" height="5" fill="#c2410c"/>
  <rect x="15" y="7" width="4" height="5" fill="#fef3c7"/>
  <rect x="19" y="7" width="4" height="5" fill="#c2410c"/>
  <rect x="23" y="7" width="4" height="5" fill="#fef3c7"/>
  <rect x="27" y="7" width="2" height="5" fill="#c2410c"/>
  <!-- Awning scalloped fringe -->
  <rect x="3" y="12" width="3" height="1" fill="#9a3412"/>
  <rect x="7" y="12" width="3" height="1" fill="#fde68a"/>
  <rect x="11" y="12" width="3" height="1" fill="#9a3412"/>
  <rect x="15" y="12" width="3" height="1" fill="#fde68a"/>
  <rect x="19" y="12" width="3" height="1" fill="#9a3412"/>
  <rect x="23" y="12" width="3" height="1" fill="#fde68a"/>
  <!-- Hanging Shell Sign -->
  <rect x="14" y="2" width="4" height="4" fill="#fef3c7"/>
  <rect x="13" y="3" width="6" height="2" fill="#fde68a"/>
  <rect x="15" y="3" width="2" height="2" fill="#f59e0b"/>
  <!-- Wooden front counter -->
  <rect x="3" y="19" width="26" height="2" fill="#b47b44"/>
  <rect x="4" y="21" width="24" height="7" fill="#8b5a2b"/>
  <rect x="4" y="23" width="24" height="1" fill="#5c3a1d"/>
  <rect x="4" y="26" width="24" height="2" fill="#4a2e19"/>
  <!-- Displayed goods: Clay Pot (left), Coiled Rope (center), Shell Pile (right) -->
  <rect x="7" y="16" width="4" height="3" fill="#d97706"/>
  <rect x="8" y="15" width="2" height="1" fill="#92400e"/>
  <rect x="14" y="17" width="4" height="2" fill="#d6b370"/>
  <rect x="15" y="16" width="2" height="1" fill="#a16207"/>
  <rect x="21" y="17" width="4" height="2" fill="#fef3c7"/>
  <rect x="22" y="16" width="2" height="1" fill="#fde68a"/>
</svg>
`);

/**
 * Cheeky Young Wandering Merchant (`npc_wandering_merchant`):
 * Oversized bundle backpack, spiky dark hair, sly grin, hide tunic, and white shell necklace.
 */
export const WANDERING_MERCHANT_PIXEL_ART_URL = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">
  <!-- Ground shadow -->
  <rect x="8" y="28" width="16" height="2" fill="#1a110b" opacity="0.4"/>
  <!-- Giant bundle backpack behind merchant -->
  <rect x="4" y="6" width="11" height="15" fill="#a16207"/>
  <rect x="5" y="5" width="9" height="2" fill="#ca8a04"/>
  <rect x="4" y="11" width="11" height="2" fill="#fef3c7"/>
  <rect x="4" y="16" width="11" height="1" fill="#4a2e19"/>
  <!-- Pot & rolled hide sticking out of bundle -->
  <rect x="6" y="3" width="4" height="3" fill="#ea580c"/>
  <rect x="11" y="2" width="3" height="4" fill="#fde68a"/>
  <!-- Legs & sandals -->
  <rect x="14" y="23" width="3" height="5" fill="#d69e72"/>
  <rect x="19" y="23" width="3" height="5" fill="#d69e72"/>
  <rect x="13" y="27" width="4" height="2" fill="#4a2e19"/>
  <rect x="19" y="27" width="4" height="2" fill="#4a2e19"/>
  <!-- Fur/leather merchant tunic -->
  <rect x="13" y="15" width="10" height="9" fill="#8b5a2b"/>
  <rect x="13" y="22" width="10" height="2" fill="#5c3a1d"/>
  <!-- Backpack strap across chest -->
  <rect x="13" y="16" width="2" height="6" fill="#4a2e19"/>
  <!-- White Shell Necklace -->
  <rect x="15" y="15" width="1" height="1" fill="#fef3c7"/>
  <rect x="17" y="16" width="2" height="2" fill="#fffbeb"/>
  <rect x="20" y="15" width="1" height="1" fill="#fef3c7"/>
  <!-- Arms -->
  <rect x="11" y="16" width="2" height="5" fill="#e2ab7f"/>
  <rect x="23" y="15" width="2" height="5" fill="#e2ab7f"/>
  <!-- Held gleaming shell in right hand -->
  <rect x="24" y="13" width="3" height="3" fill="#fde68a"/>
  <rect x="25" y="14" width="1" height="1" fill="#f59e0b"/>
  <!-- Head & spiky hair -->
  <rect x="14" y="7" width="9" height="8" fill="#e2ab7f"/>
  <rect x="13" y="5" width="11" height="3" fill="#2b1d14"/>
  <rect x="14" y="4" width="3" height="1" fill="#2b1d14"/>
  <rect x="19" y="4" width="3" height="1" fill="#2b1d14"/>
  <rect x="13" y="8" width="2" height="2" fill="#2b1d14"/>
  <!-- Headband -->
  <rect x="14" y="7" width="9" height="1" fill="#dc2626"/>
  <!-- Cheeky eyes & sly grin -->
  <rect x="16" y="10" width="2" height="1" fill="#1a110b"/>
  <rect x="20" y="10" width="2" height="1" fill="#1a110b"/>
  <rect x="17" y="13" width="4" height="1" fill="#7c2d12"/>
  <rect x="21" y="12" width="1" height="1" fill="#fffbeb"/>
</svg>
`);
