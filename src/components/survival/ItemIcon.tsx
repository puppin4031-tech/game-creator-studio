import React from 'react';
import type { SpriteKey } from '@/lib/survival/spriteMeta';

const spriteUrls = import.meta.glob('../../assets/survival/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

export const ItemIcon: React.FC<{ k: SpriteKey; size?: number; className?: string }> = ({
  k,
  size = 18,
  className = '',
}) => {
  const src = spriteUrls[`../../assets/survival/${k}.png`];
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      draggable={false}
      className={`pixelated shrink-0 object-contain select-none ${className}`}
    />
  );
};
