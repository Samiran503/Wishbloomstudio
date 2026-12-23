import type { CardStickerInstance, CardStickerType } from '@/src/types';

export const STICKER_BASE_RADIUS = 64;

/**
 * Draws a single hand-crafted vector birthday sticker centered at (0, 0)
 * within an approximate radius of STICKER_BASE_RADIUS (64px) before scale.
 * Pure canvas primitives guarantee identical crisp rendering across mobile,
 * desktop, and exported 1080×1350 PNG files (no OS emoji inconsistencies).
 */
export function drawStickerVector(
  ctx: CanvasRenderingContext2D,
  type: CardStickerType
): void {
  switch (type) {
    case 'cake': {
      // Soft plate
      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = '#D6AD60';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 42, 50, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sponge base
      ctx.fillStyle = '#F7DFC3';
      ctx.beginPath();
      ctx.roundRect(-38, 0, 76, 40, 10);
      ctx.fill();

      // Cream filling stripe
      ctx.fillStyle = '#E8A0BF';
      ctx.fillRect(-38, 17, 76, 8);

      // Frosted top with gentle drips
      ctx.fillStyle = '#FFF6F9';
      ctx.beginPath();
      ctx.moveTo(-40, 6);
      ctx.lineTo(-40, -6);
      ctx.quadraticCurveTo(-40, -14, -30, -14);
      ctx.lineTo(30, -14);
      ctx.quadraticCurveTo(40, -14, 40, -6);
      ctx.lineTo(40, 6);
      ctx.quadraticCurveTo(30, 16, 22, 4);
      ctx.quadraticCurveTo(12, 18, 2, 5);
      ctx.quadraticCurveTo(-8, 18, -18, 4);
      ctx.quadraticCurveTo(-29, 16, -40, 6);
      ctx.closePath();
      ctx.fill();

      // Candle
      ctx.fillStyle = '#D6AD60';
      ctx.beginPath();
      ctx.roundRect(-5, -40, 10, 28, 3);
      ctx.fill();
      ctx.strokeStyle = '#FFF9F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -30);
      ctx.lineTo(4, -34);
      ctx.moveTo(-4, -22);
      ctx.lineTo(4, -26);
      ctx.stroke();

      // Warm candle flame
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.ellipse(0, -50, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF7D6';
      ctx.beginPath();
      ctx.ellipse(0, -49, 3.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny berry topper
      ctx.fillStyle = '#C95A85';
      ctx.beginPath();
      ctx.arc(-20, -16, 6, 0, Math.PI * 2);
      ctx.arc(20, -16, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'balloon': {
      // Strings
      ctx.strokeStyle = '#6E566E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.quadraticCurveTo(-26, 36, -6, 56);
      ctx.moveTo(20, 4);
      ctx.quadraticCurveTo(26, 30, 6, 56);
      ctx.stroke();

      // Back lavender/gold balloon
      ctx.save();
      ctx.translate(20, -22);
      ctx.rotate(0.18);
      ctx.fillStyle = '#D6AD60';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(-9, -11, 6, 11, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front blush balloon
      ctx.save();
      ctx.translate(-18, -14);
      ctx.rotate(-0.16);
      ctx.fillStyle = '#E88EB2';
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-10, -12, 6.5, 12, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'heart': {
      const drawHeartPath = (cx: number, cy: number, s: number, rot: number, color: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.42);
        ctx.bezierCurveTo(-s, -s * 0.25, -s * 0.65, -s * 1.05, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.65, -s * 1.05, s, -s * 0.25, 0, s * 0.42);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      };

      drawHeartPath(22, -24, 24, 0.25, '#D6AD60');
      drawHeartPath(-8, 12, 42, -0.1, '#E07AA2');
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-22, -6, 6, 10, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sparkles': {
      const drawSpark = (cx: number, cy: number, r: number, color: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const rad = i % 2 === 0 ? r : r * 0.28;
          const angle = (i * Math.PI) / 4;
          const px = Math.cos(angle) * rad;
          const py = Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawSpark(-8, -4, 38, '#E0B454');
      drawSpark(30, -26, 20, '#E8A0BF');
      drawSpark(24, 24, 16, '#E0B454');
      drawSpark(-34, 26, 12, '#A78BCA');
      break;
    }

    case 'party-hat': {
      // Cone body
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(38, 36);
      ctx.quadraticCurveTo(0, 50, -38, 36);
      ctx.closePath();
      ctx.fillStyle = '#E89BBE';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.strokeStyle = '#FFF9F0';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-40, -10);
      ctx.lineTo(40, -24);
      ctx.moveTo(-44, 16);
      ctx.lineTo(44, 2);
      ctx.stroke();

      ctx.fillStyle = '#D6AD60';
      ctx.beginPath();
      ctx.arc(-14, 26, 5, 0, Math.PI * 2);
      ctx.arc(14, 20, 5, 0, Math.PI * 2);
      ctx.arc(2, -16, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Brim dots
      ctx.fillStyle = '#D6AD60';
      [-28, -14, 0, 14, 28].forEach((bx) => {
        ctx.beginPath();
        ctx.arc(bx, 38 + (bx === 0 ? 4 : Math.abs(bx) < 20 ? 2 : -1), 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Top pom-pom
      ctx.fillStyle = '#D6AD60';
      ctx.beginPath();
      ctx.arc(0, -46, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7DF9C';
      ctx.beginPath();
      ctx.arc(-3, -49, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'gift': {
      // Box body
      ctx.fillStyle = '#F7CBD9';
      ctx.beginPath();
      ctx.roundRect(-36, -6, 72, 48, 8);
      ctx.fill();

      // Lid
      ctx.fillStyle = '#E89BBE';
      ctx.beginPath();
      ctx.roundRect(-42, -22, 84, 20, 6);
      ctx.fill();

      // Gold vertical ribbon
      ctx.fillStyle = '#D6AD60';
      ctx.fillRect(-7, -22, 14, 64);

      // Gold bow loops
      ctx.strokeStyle = '#D6AD60';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(-18, -32, 16, 10, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(18, -32, 16, 10, 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#B88D44';
      ctx.beginPath();
      ctx.arc(0, -24, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-42, 22);
      ctx.lineTo(-46, -18);
      ctx.lineTo(-18, 0);
      ctx.lineTo(0, -32);
      ctx.lineTo(18, 0);
      ctx.lineTo(46, -18);
      ctx.lineTo(42, 22);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -32, 0, 26);
      grad.addColorStop(0, '#F5D882');
      grad.addColorStop(1, '#C9983A');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#9C7224';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Base band
      ctx.fillStyle = '#A87C28';
      ctx.beginPath();
      ctx.roundRect(-42, 18, 84, 12, 5);
      ctx.fill();

      // Pearls / gems
      ctx.fillStyle = '#FFF9F0';
      [
        [-46, -20],
        [0, -34],
        [46, -20],
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#E88EB2';
      ctx.beginPath();
      ctx.arc(0, 8, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'blossom': {
      for (let i = 0; i < 5; i += 1) {
        const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const px = Math.cos(angle) * 24;
        const py = Math.sin(angle) * 24;
        ctx.fillStyle = i % 2 === 0 ? '#F4B8CF' : '#EFA4C2';
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#D6AD60';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF4D4';
      ctx.beginPath();
      ctx.arc(-3, -3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? 48 : 22;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const starGrad = ctx.createLinearGradient(0, -48, 0, 48);
      starGrad.addColorStop(0, '#F7DC88');
      starGrad.addColorStop(1, '#CC9B3C');
      ctx.fillStyle = starGrad;
      ctx.fill();
      ctx.strokeStyle = '#FFF9F0';
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }

    case 'confetti': {
      // Festive streamers + specks cluster
      ctx.lineCap = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#E88EB2';
      ctx.beginPath();
      ctx.moveTo(-36, -18);
      ctx.bezierCurveTo(-18, -42, 0, -4, 18, -32);
      ctx.stroke();

      ctx.strokeStyle = '#D6AD60';
      ctx.beginPath();
      ctx.moveTo(-34, 18);
      ctx.bezierCurveTo(-10, -2, 8, 42, 34, 12);
      ctx.stroke();

      ctx.strokeStyle = '#A78BCA';
      ctx.beginPath();
      ctx.moveTo(-8, -34);
      ctx.bezierCurveTo(6, -12, -2, 18, 22, 38);
      ctx.stroke();

      const flecks = [
        { x: -38, y: 0, c: '#D6AD60', r: 6 },
        { x: 38, y: -12, c: '#E88EB2', r: 6.5 },
        { x: -16, y: 36, c: '#A78BCA', r: 5.5 },
        { x: 20, y: -38, c: '#D6AD60', r: 5 },
      ];
      flecks.forEach((f) => {
        ctx.fillStyle = f.c;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
  }
}

/**
 * Draws all placed stickers onto the card canvas. When selectedStickerId is
 * passed (live preview only), renders a subtle dashed halo for easy dragging.
 */
export function drawCardStickers(
  ctx: CanvasRenderingContext2D,
  stickers: CardStickerInstance[],
  selectedStickerId?: string | null
): void {
  stickers.forEach((sticker) => {
    ctx.save();
    ctx.translate(sticker.x, sticker.y);
    ctx.rotate((sticker.rotation * Math.PI) / 180);
    ctx.scale(sticker.scale, sticker.scale);

    // Subtle lift shadow so stickers pop gently against every template
    ctx.shadowColor = 'rgba(53,40,58,0.16)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;

    drawStickerVector(ctx, sticker.type);

    if (selectedStickerId && sticker.id === selectedStickerId) {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#63415C';
      ctx.lineWidth = 3 / Math.max(0.5, sticker.scale);
      ctx.setLineDash([10 / Math.max(0.5, sticker.scale), 7 / Math.max(0.5, sticker.scale)]);
      ctx.beginPath();
      ctx.arc(0, 0, STICKER_BASE_RADIUS + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  });
}

/**
 * Returns the topmost sticker hit by logical card coordinates (cardX, cardY),
 * or null if none was hit.
 */
export function hitTestSticker(
  cardX: number,
  cardY: number,
  stickers: CardStickerInstance[]
): CardStickerInstance | null {
  for (let i = stickers.length - 1; i >= 0; i -= 1) {
    const s = stickers[i];
    const dx = cardX - s.x;
    const dy = cardY - s.y;
    const radius = (STICKER_BASE_RADIUS + 12) * s.scale;
    if (dx * dx + dy * dy <= radius * radius) {
      return s;
    }
  }
  return null;
}
