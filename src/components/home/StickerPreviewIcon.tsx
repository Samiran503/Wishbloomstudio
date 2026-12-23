import { useEffect, useRef } from 'react';
import { drawStickerVector } from '@/src/lib/stickerRenderer';
import type { CardStickerType } from '@/src/types';

interface StickerPreviewIconProps {
  type: CardStickerType;
  size?: number;
  className?: string;
}

/**
 * Renders the exact canvas vector sticker as a crisp high-DPI thumbnail so
 * the sticker tray matches what lands on the final exported PNG card.
 */
export function StickerPreviewIcon({
  type,
  size = 44,
  className,
}: StickerPreviewIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.translate(size / 2, size / 2);
    const scale = (size / 140) * 0.92;
    ctx.scale(scale, scale);
    drawStickerVector(ctx, type);
  }, [type, size]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      aria-hidden="true"
      className={className}
    />
  );
}
