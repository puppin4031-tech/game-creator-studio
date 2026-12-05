import React from 'react';
import CharacterSprite from '@/components/survival/CharacterSprite';

interface NearbyPeerMarkerProps {
  id: string;
  name: string;
  x: number;
  y: number;
  worldScale: number;
  zIndex: number;
  spriteHeight: number;
  isAlly: boolean;
  bubbleText: React.ReactNode;
  onSelect: (peerId: string) => void;
}

/**
 * Strictly memoized nearby-player marker so periodic 500m presence polling
 * never causes map marker flicker when coordinates/state haven't changed.
 */
export const NearbyPeerMarker = React.memo(function NearbyPeerMarker({
  id,
  name,
  x,
  y,
  worldScale,
  zIndex,
  spriteHeight,
  isAlly,
  bubbleText,
  onSelect,
}: NearbyPeerMarkerProps) {
  return (
    <button
      type="button"
      aria-label={`${name} 상호작용`}
      onClick={(ev) => {
        ev.stopPropagation();
        onSelect(id);
      }}
      className="pointer-events-auto absolute flex min-h-11 min-w-11 flex-col items-center"
      style={{
        left: x,
        top: y,
        transform: `translate(-50%,-100%) scale(${worldScale})`,
        transformOrigin: 'center bottom',
        zIndex,
      }}
    >
      {bubbleText && (
        <span className="whitespace-nowrap rounded bg-card px-1.5 text-[11px]">
          {bubbleText}
        </span>
      )}
      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 bottom-0 h-2 w-8 -translate-x-1/2 translate-y-1/2 rounded-full bg-foreground/30 blur-[2px]"
        />
        <CharacterSprite height={spriteHeight} className="opacity-90 hue-rotate-90" />
      </div>
      <span
        className={`rounded px-1 text-[10px] ${
          isAlly ? 'bg-primary text-primary-foreground' : 'bg-background/80'
        }`}
      >
        {name}
      </span>
    </button>
  );
});
