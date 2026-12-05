import React from 'react';

interface SafeZoneRingProps {
  x: number;
  y: number;
  radiusPx: number;
  zIndex?: number;
}

/**
 * Memoized soft-emerald dashed 50m Safe Zone perimeter ring around Main Base & Forward Bases.
 * Strictly pointer-events-none and React.memo-wrapped so it never causes map flicker.
 */
export const SafeZoneRing = React.memo(function SafeZoneRing({
  x,
  y,
  radiusPx,
  zIndex = 2,
}: SafeZoneRingProps) {
  const size = Math.max(8, Math.round(radiusPx * 2));
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute rounded-full border-2 border-dashed border-emerald-400/75 bg-emerald-500/[0.07] shadow-[0_0_16px_rgba(16,185,129,0.18)]"
      style={{
        left: x,
        top: y,
        width: size,
        height: size,
        transform: 'translate(-50%, -50%)',
        zIndex,
      }}
    />
  );
});
