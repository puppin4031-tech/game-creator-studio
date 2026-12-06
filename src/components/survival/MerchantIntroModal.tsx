import React from 'react';
import { WANDERING_MERCHANT_PIXEL_ART_URL, TRADING_POST_PIXEL_ART_URL } from '@/assets/survival/tradingPostPixelArt';
import { useSpriteAnimations } from '@/hooks/useSpriteAnimations';
import SpriteAnimator from '@/components/survival/SpriteAnimator';
import { useLanguage } from '@/i18n/LanguageContext';

interface MerchantIntroModalProps {
  open: boolean;
  onAccept: () => void;
  onLater: () => void;
}

/**
 * Level 5 Unlock Event Popup:
 * Cheeky young wandering merchant (with oversized bundle & shell necklace) asking to set up
 * his 2x2 Trading Post stall connected to the nationwide Merchant Brothers Network.
 */
export const MerchantIntroModal: React.FC<MerchantIntroModalProps> = ({
  open,
  onAccept,
  onLater,
}) => {
  const { t } = useLanguage();
  const { data: npcAnim } = useSpriteAnimations('npc_wandering_merchant');
  const { data: postAnim } = useSpriteAnimations('building_trading_post');

  if (!open) return null;

  const npcSheet = npcAnim?.idle;
  const postSheet = postAnim?.idle;

  return (
    <div
      className="fixed inset-0 z-[2300] flex items-center justify-center bg-black/65 p-3 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t('market.introTitle')}
    >
      <div className="pixelated w-full max-w-[350px] overflow-hidden rounded-2xl border-4 border-[#2b1d14] bg-[#3a2518] text-amber-100 shadow-[5px_5px_0_0_#1a110b] font-pixel">
        {/* Carved-Wood Header */}
        <div className="flex items-center justify-between gap-2 border-b-3 border-[#2b1d14] bg-[#8b5a2b] px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base leading-none">🐚</span>
            <h2 className="truncate text-sm font-extrabold text-amber-50">
              {t('market.introTitle')}
            </h2>
          </div>
          <span className="shrink-0 rounded bg-[#2b1d14] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
            Lv.5
          </span>
        </div>

        <div className="space-y-3 p-3.5">
          {/* Portrait + 2x2 Stall Preview */}
          <div className="flex items-center justify-center gap-3 rounded-xl border-2 border-[#2b1d14] bg-[#2b1d14]/80 p-3">
            <div className="flex flex-col items-center gap-1">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-[#8b5a2b] bg-[#4a2e19] shadow-inner">
                {npcSheet?.url ? (
                  <SpriteAnimator
                    url={npcSheet.url}
                    frames={npcSheet.frame_count}
                    fps={npcSheet.fps}
                    height={52}
                    fallback={<img src={WANDERING_MERCHANT_PIXEL_ART_URL} alt="" className="pixelated h-13 w-13 object-contain" />}
                  />
                ) : (
                  <img
                    src={WANDERING_MERCHANT_PIXEL_ART_URL}
                    alt=""
                    className="pixelated h-14 w-14 object-contain"
                  />
                )}
              </div>
              <span className="text-[10px] font-bold text-amber-300">
                {t('market.merchantName')}
              </span>
            </div>

            <span className="text-lg text-amber-400">⇄</span>

            <div className="flex flex-col items-center gap-1">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-[#8b5a2b] bg-[#4a2e19] shadow-inner">
                {postSheet?.url ? (
                  <SpriteAnimator
                    url={postSheet.url}
                    frames={postSheet.frame_count}
                    fps={postSheet.fps}
                    height={52}
                    fallback={<img src={TRADING_POST_PIXEL_ART_URL} alt="" className="pixelated h-13 w-13 object-contain" />}
                  />
                ) : (
                  <img
                    src={TRADING_POST_PIXEL_ART_URL}
                    alt=""
                    className="pixelated h-14 w-14 object-contain"
                  />
                )}
              </div>
              <span className="text-[10px] font-bold text-emerald-300">
                2×2 {t('market.buildingName')}
              </span>
            </div>
          </div>

          {/* Speech Bubble */}
          <div className="rounded-xl border-2 border-[#8b5a2b] bg-[#2b1d14]/90 p-3 text-xs leading-relaxed text-amber-50">
            “{t('market.introQuote')}”
          </div>

          {/* Merchant Brothers Network Note */}
          <p className="rounded-lg border border-[#5c3a1d] bg-[#2b1d14]/50 px-2.5 py-2 text-[11px] leading-snug text-amber-200/90">
            💡 {t('market.introBrothersHint')}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col gap-1.5 pt-1">
            <button
              type="button"
              onClick={onAccept}
              className="pixelated min-h-11 w-full rounded-xl border-2 border-[#2b1d14] bg-gradient-to-r from-amber-500 to-amber-400 px-3 py-2 text-xs font-extrabold text-[#1a110b] shadow-[2px_2px_0_0_#1a110b] hover:brightness-105 active:translate-y-[1px]"
            >
              {t('market.introAcceptBtn')}
            </button>
            <button
              type="button"
              onClick={onLater}
              className="pixelated min-h-9 w-full rounded-xl border-2 border-[#2b1d14] bg-[#5c3a1d] px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-[#734824]"
            >
              {t('market.introLaterBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
