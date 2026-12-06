/**
 * Built-in pixel artwork used whenever custom sheets are not uploaded in `/admin/sprites`
 * under `building_trading_post` or `npc_wandering_merchant`. Drawn in the same style as
 * the other village buildings and NPCs.
 */
import tradingPostArt from '@/assets/survival/buildings/trading_post.webp.asset.json';
import wanderingMerchantArt from '@/assets/survival/wandering_merchant.webp.asset.json';

export const TRADING_POST_PIXEL_ART_URL: string = tradingPostArt.url;
export const WANDERING_MERCHANT_PIXEL_ART_URL: string = wanderingMerchantArt.url;
