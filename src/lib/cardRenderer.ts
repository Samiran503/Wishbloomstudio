import {
  CARD_HEIGHT,
  CARD_WIDTH,
  cardFontOptions,
  cardTemplates,
} from '@/src/data/cardTemplates';
import type {
  CardCropShape,
  CardCustomizationState,
  CardTemplate,
} from '@/src/types';
import { drawCardStickers } from '@/src/lib/stickerRenderer';

export interface PhotoFrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const POLAROID_CENTER_X = 638;
const POLAROID_CENTER_Y = 398;
const POLAROID_ROTATION = 0.105; // ~6 degrees clockwise
const POLAROID_PHOTO_W = 490;
const POLAROID_PHOTO_H = 445;

/**
 * Shared photo frame geometry (in 1080×1350 card coordinates) so drag hit-testing
 * matches the rendered card pixel-for-pixel across both classic and Polaroid templates.
 */
export function getPhotoFrameRect(templateId?: string): PhotoFrameRect {
  if (templateId === 'polaroid-scrapbook') {
    return {
      x: POLAROID_CENTER_X - POLAROID_PHOTO_W / 2,
      y: POLAROID_CENTER_Y - POLAROID_PHOTO_H / 2 - 22,
      width: POLAROID_PHOTO_W,
      height: POLAROID_PHOTO_H,
    };
  }
  if (templateId === 'social-pink-post') {
    return {
      x: 244,
      y: 414,
      width: 592,
      height: 490,
    };
  }
  const width = 500;
  const height = 500;
  return {
    x: (CARD_WIDTH - width) / 2,
    y: 162,
    width,
    height,
  };
}

/**
 * Accurate hit-testing in logical card coordinates (handles Polaroid rotation).
 */
export function isPointInTemplatePhotoFrame(
  cardX: number,
  cardY: number,
  templateId: string
): boolean {
  if (templateId === 'polaroid-scrapbook') {
    const dx = cardX - POLAROID_CENTER_X;
    const dy = cardY - POLAROID_CENTER_Y;
    const cos = Math.cos(-POLAROID_ROTATION);
    const sin = Math.sin(-POLAROID_ROTATION);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;
    const halfW = POLAROID_PHOTO_W / 2;
    const top = -POLAROID_PHOTO_H / 2 - 22;
    const bottom = top + POLAROID_PHOTO_H;
    return localX >= -halfW && localX <= halfW && localY >= top && localY <= bottom;
  }

  const frame = getPhotoFrameRect(templateId);
  return (
    cardX >= frame.x &&
    cardX <= frame.x + frame.width &&
    cardY >= frame.y &&
    cardY <= frame.y + frame.height
  );
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function tracePhotoClip(
  ctx: CanvasRenderingContext2D,
  rect: PhotoFrameRect,
  shape: CardCropShape
) {
  const { x, y, width: w, height: h } = rect;
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.closePath();
  } else if (shape === 'arch') {
    const r = w / 2;
    const br = 36;
    ctx.beginPath();
    ctx.moveTo(x, y + h - br);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h - br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + br, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - br);
    ctx.closePath();
  } else {
    traceRoundedRect(ctx, x, y, w, h, 44);
  }
}

function drawBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor: string,
  centerColor: string,
  alpha = 0.85
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i += 1) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = cx + Math.cos(angle) * radius * 0.72;
    const py = cy + Math.sin(angle) * radius * 0.72;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.56, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  color: string,
  alpha = 0.9
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outer : outer * 0.32;
    const angle = (i * Math.PI) / 4;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotation: number,
  fill: string,
  stroke: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.55, -size * 1.1, 0, -size * 0.38);
  ctx.bezierCurveTo(size * 0.55, -size * 1.1, size, -size * 0.35, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawConfettiFlecks(
  ctx: CanvasRenderingContext2D,
  template: CardTemplate
) {
  const specks = [
    { x: 112, y: 120, r: 10, c: template.accentPrimary, rot: 0.4 },
    { x: 190, y: 185, r: 8, c: template.accentSecondary, rot: -0.6 },
    { x: 940, y: 132, r: 11, c: template.accentSecondary, rot: 0.25 },
    { x: 878, y: 215, r: 8, c: template.accentPrimary, rot: -0.4 },
    { x: 132, y: 1170, r: 10, c: template.accentSecondary, rot: 0.7 },
    { x: 950, y: 1185, r: 10, c: template.accentPrimary, rot: -0.3 },
    { x: 245, y: 1235, r: 7, c: template.accentPrimary, rot: 0.2 },
    { x: 830, y: 1225, r: 8, c: template.accentSecondary, rot: -0.5 },
    { x: 148, y: 540, r: 6, c: template.accentSecondary, rot: 0.9 },
    { x: 930, y: 560, r: 6, c: template.accentPrimary, rot: -0.8 },
  ];

  ctx.save();
  for (const s of specks) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = s.c;
    ctx.globalAlpha = template.isDark ? 0.85 : 0.72;
    ctx.fillRect(-s.r, -s.r * 0.42, s.r * 2, s.r * 0.84);
    ctx.restore();
  }
  ctx.restore();
}

function drawTemplateBackground(
  ctx: CanvasRenderingContext2D,
  template: CardTemplate
) {
  ctx.fillStyle = template.bgOuter;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const topGlow = ctx.createRadialGradient(
    CARD_WIDTH * 0.5,
    CARD_HEIGHT * 0.26,
    40,
    CARD_WIDTH * 0.5,
    CARD_HEIGHT * 0.26,
    560
  );
  if (template.isDark) {
    topGlow.addColorStop(0, 'rgba(232,160,191,0.16)');
    topGlow.addColorStop(1, 'rgba(37,23,56,0)');
  } else {
    topGlow.addColorStop(0, 'rgba(255,255,255,0.45)');
    topGlow.addColorStop(1, 'rgba(255,255,255,0)');
  }
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const margin = 44;
  traceRoundedRect(
    ctx,
    margin,
    margin,
    CARD_WIDTH - margin * 2,
    CARD_HEIGHT - margin * 2,
    44
  );
  ctx.fillStyle = template.bgInner;
  ctx.fill();

  ctx.lineWidth = template.motif === 'classic' ? 3 : 2.5;
  ctx.strokeStyle = template.borderColor;
  ctx.stroke();

  const innerMargin = 62;
  traceRoundedRect(
    ctx,
    innerMargin,
    innerMargin,
    CARD_WIDTH - innerMargin * 2,
    CARD_HEIGHT - innerMargin * 2,
    30
  );
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = template.isDark
    ? 'rgba(214,173,96,0.45)'
    : 'rgba(53,40,58,0.12)';
  ctx.stroke();

  if (template.motif === 'floral') {
    drawBlossom(ctx, 108, 108, 22, '#F7CBD9', '#D6AD60', 0.92);
    drawBlossom(ctx, 146, 86, 13, '#E8A0BF', '#FFF9F0', 0.8);
    drawBlossom(ctx, 972, 108, 22, '#F7CBD9', '#D6AD60', 0.92);
    drawBlossom(ctx, 934, 86, 13, '#E8A0BF', '#FFF9F0', 0.8);
    drawBlossom(ctx, 108, 1242, 18, '#F7CBD9', '#D6AD60', 0.85);
    drawBlossom(ctx, 972, 1242, 18, '#F7CBD9', '#D6AD60', 0.85);
  } else if (template.motif === 'lavender') {
    drawBlossom(ctx, 106, 112, 19, '#DDD1EE', '#D6AD60', 0.92);
    drawBlossom(ctx, 974, 112, 19, '#DDD1EE', '#D6AD60', 0.92);
    drawFourPointStar(ctx, 152, 92, 11, '#D6AD60', 0.85);
    drawFourPointStar(ctx, 928, 92, 11, '#D6AD60', 0.85);
    drawBlossom(ctx, 108, 1242, 16, '#E8DDF5', '#BFA9DC', 0.9);
    drawBlossom(ctx, 972, 1242, 16, '#E8DDF5', '#BFA9DC', 0.9);
  } else if (template.motif === 'classic') {
    drawFourPointStar(ctx, 100, 100, 14, '#D6AD60', 0.9);
    drawFourPointStar(ctx, 980, 100, 14, '#D6AD60', 0.9);
    drawFourPointStar(ctx, 100, 1250, 14, '#D6AD60', 0.9);
    drawFourPointStar(ctx, 980, 1250, 14, '#D6AD60', 0.9);
    drawBlossom(ctx, 540, 96, 11, '#FCE4EC', '#D6AD60', 0.9);
  } else if (template.motif === 'confetti') {
    drawConfettiFlecks(ctx, template);
    drawFourPointStar(ctx, 124, 156, 15, '#D6AD60', 0.9);
    drawFourPointStar(ctx, 956, 156, 15, '#D6AD60', 0.9);
    drawFourPointStar(ctx, 180, 1220, 12, '#E8A0BF', 0.85);
    drawFourPointStar(ctx, 900, 1220, 12, '#E8A0BF', 0.85);
  } else if (template.motif === 'midnight') {
    drawFourPointStar(ctx, 116, 116, 18, '#D6AD60', 0.95);
    drawFourPointStar(ctx, 168, 156, 9, '#F7D6E4', 0.8);
    drawFourPointStar(ctx, 964, 116, 18, '#D6AD60', 0.95);
    drawFourPointStar(ctx, 912, 162, 10, '#F7D6E4', 0.8);
    drawFourPointStar(ctx, 130, 1218, 14, '#D6AD60', 0.85);
    drawFourPointStar(ctx, 950, 1218, 14, '#D6AD60', 0.85);
    drawBlossom(ctx, 98, 660, 12, '#E8A0BF', '#D6AD60', 0.65);
    drawBlossom(ctx, 982, 660, 12, '#E8A0BF', '#D6AD60', 0.65);
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const testLine = `${current} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        break;
      }
    }
  }
  lines.push(current);

  const usedWords = lines.join(' ').split(/\s+/).length;
  if (usedWords < words.length) {
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lastIdx] = `${last}…`;
  }

  return lines;
}

function drawUserPhotoInsideBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  state: CardCustomizationState,
  userPhoto: HTMLImageElement | null,
  template: CardTemplate
) {
  if (userPhoto && userPhoto.naturalWidth > 0 && userPhoto.naturalHeight > 0) {
    const frameAspect = width / height;
    const imgAspect = userPhoto.naturalWidth / userPhoto.naturalHeight;

    let baseW = width;
    let baseH = height;
    if (imgAspect > frameAspect) {
      baseH = height;
      baseW = baseH * imgAspect;
    } else {
      baseW = width;
      baseH = baseW / imgAspect;
    }

    const scaledW = baseW * state.photoTransform.zoom;
    const scaledH = baseH * state.photoTransform.zoom;

    const maxPanX = Math.max(0, (scaledW - width) / 2);
    const maxPanY = Math.max(0, (scaledH - height) / 2);

    const drawX =
      x + (width - scaledW) / 2 + state.photoTransform.offsetX * maxPanX;
    const drawY =
      y + (height - scaledH) / 2 + state.photoTransform.offsetY * maxPanY;

    ctx.drawImage(userPhoto, drawX, drawY, scaledW, scaledH);
  } else {
    const grad = ctx.createLinearGradient(x, y, x + width, y + height);
    if (template.isDark) {
      grad.addColorStop(0, '#442A63');
      grad.addColorStop(1, '#2D1B44');
    } else if (template.motif === 'polaroid') {
      grad.addColorStop(0, '#F6E8D8');
      grad.addColorStop(1, '#ECD4C0');
    } else {
      grad.addColorStop(0, '#FCE4EC');
      grad.addColorStop(1, '#EDE7F6');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);

    drawBlossom(
      ctx,
      x + width / 2,
      y + height / 2 - 22,
      32,
      template.motif === 'polaroid' ? '#E4B898' : template.accentPrimary,
      template.accentSecondary,
      0.88
    );

    ctx.font = '500 24px "Poppins", ui-sans-serif, sans-serif';
    ctx.fillStyle = template.mutedTextColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Upload a photo to personalize', x + width / 2, y + height / 2 + 54);
  }
}

function drawEmblemStamp(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  template: CardTemplate,
  emblemImage: HTMLImageElement | null
) {
  if (emblemImage && emblemImage.naturalWidth > 0) {
    const badgeH = Math.round(size * 0.72);
    const badgeW = Math.round(badgeH * 2.85);
    const x = centerX - badgeW / 2;
    const y = centerY - badgeH / 2;

    ctx.save();
    traceRoundedRect(ctx, x, y, badgeW, badgeH, 12);
    ctx.fillStyle = '#FA7518';
    ctx.fill();
    ctx.clip();

    // Crop the centered horizontal wordmark from the square orange logo cleanly
    const imgW = emblemImage.naturalWidth;
    const imgH = emblemImage.naturalHeight;
    const cropW = imgW * 0.9;
    const cropH = cropW / (badgeW / badgeH);
    const sx = (imgW - cropW) / 2;
    const sy = (imgH - cropH) / 2;
    ctx.drawImage(emblemImage, sx, sy, cropW, cropH, x, y, badgeW, badgeH);
    ctx.restore();

    ctx.save();
    traceRoundedRect(ctx, x, y, badgeW, badgeH, 12);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(31,27,24,0.16)';
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 24px "Outfit", ui-sans-serif, sans-serif';
    ctx.fillStyle = template.mutedTextColor;
    ctx.fillText('WishBloom Studio', centerX, centerY);
    ctx.restore();
  }
}

function drawAgeBadgeStamp(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  label: string,
  template: CardTemplate,
  rotation = 0.09
) {
  const text = label.trim();
  if (!text) return;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  ctx.font = '600 24px "Outfit", ui-sans-serif, sans-serif';
  const measured = ctx.measureText(text).width;
  const padX = 26;
  const badgeW = Math.min(320, Math.max(128, measured + padX * 2));
  const badgeH = 54;

  // Soft lift shadow
  ctx.save();
  ctx.shadowColor = 'rgba(53,40,58,0.18)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 6;
  traceRoundedRect(ctx, -badgeW / 2, -badgeH / 2, badgeW, badgeH, badgeH / 2);
  ctx.fillStyle = template.isDark ? '#FA7518' : '#1F1B18';
  ctx.fill();
  ctx.restore();

  // Delicate inner gold border
  traceRoundedRect(ctx, -badgeW / 2 + 4, -badgeH / 2 + 4, badgeW - 8, badgeH - 8, (badgeH - 8) / 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = template.isDark ? 'rgba(53,40,58,0.28)' : 'rgba(250,117,24,0.82)';
  ctx.stroke();

  // Badge label
  ctx.fillStyle = template.isDark ? '#251738' : '#FFF9F0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1, badgeW - 28);
  ctx.restore();
}

/**
 * Hand-crafted warm cream & peach boho Polaroid scrapbook birthday card renderer.
 * Mirrors the uploaded reference theme while letting users swap in their own photo,
 * drag/zoom inside the tilted Polaroid frame, customize text, and export as PNG.
 */
function renderPolaroidScrapbookCard(
  ctx: CanvasRenderingContext2D,
  state: CardCustomizationState,
  template: CardTemplate,
  userPhoto: HTMLImageElement | null,
  emblemImage: HTMLImageElement | null
) {
  const font =
    cardFontOptions.find((f) => f.id === state.fontId) ?? cardFontOptions[0];

  // Warm cream base
  ctx.fillStyle = '#FCF3E6';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Top-right soft peach organic brush wash
  ctx.save();
  ctx.fillStyle = '#F3DBC9';
  ctx.beginPath();
  ctx.arc(885, 220, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(243,219,201,0.75)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(885, 220, 342, 1.8, 3.1);
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(885, 220, 366, 1.9, 2.9);
  ctx.stroke();
  ctx.restore();

  // Bottom-left soft peach organic brush wash
  ctx.save();
  ctx.fillStyle = '#F4DFCE';
  ctx.beginPath();
  ctx.arc(170, 1215, 285, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,223,206,0.75)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(170, 1215, 306, 4.3, 5.8);
  ctx.stroke();
  ctx.restore();

  // Top-left hanging patterned bunting flags
  ctx.save();
  ctx.strokeStyle = '#3B3026';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(45, 78);
  ctx.quadraticCurveTo(235, 118, 435, 12);
  ctx.stroke();

  const flags = [
    {
      points: [
        [102, 86],
        [192, 88],
        [184, 186],
        [147, 152],
        [114, 190],
      ],
      fill: '#EED67E',
      pattern: 'zigzag',
    },
    {
      points: [
        [214, 83],
        [296, 62],
        [318, 162],
        [272, 134],
        [246, 178],
      ],
      fill: '#AC8166',
      pattern: 'stripe',
    },
    {
      points: [
        [316, 56],
        [394, 28],
        [434, 122],
        [384, 102],
        [366, 146],
      ],
      fill: '#E7C18E',
      pattern: 'dots',
    },
  ];

  flags.forEach((f) => {
    ctx.save();
    ctx.beginPath();
    f.points.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();
    ctx.clip();

    if (f.pattern === 'zigzag') {
      ctx.strokeStyle = '#6A4E38';
      ctx.lineWidth = 2;
      for (let row = 0; row < 5; row += 1) {
        ctx.beginPath();
        const y = 96 + row * 20;
        for (let col = 0; col < 10; col += 1) {
          const x = 96 + col * 11;
          ctx.lineTo(x, y + (col % 2 === 0 ? -5 : 5));
        }
        ctx.stroke();
      }
    } else if (f.pattern === 'stripe') {
      ctx.strokeStyle = 'rgba(255,248,236,0.68)';
      ctx.lineWidth = 2.5;
      for (let s = -40; s < 140; s += 16) {
        ctx.beginPath();
        ctx.moveTo(200 + s, 50);
        ctx.lineTo(240 + s, 185);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = '#6A4E38';
      ctx.lineWidth = 1.8;
      for (let row = 0; row < 5; row += 1) {
        const y = 40 + row * 19;
        for (let col = 0; col < 5; col += 1) {
          ctx.beginPath();
          ctx.arc(325 + col * 24, y, 10, 0, Math.PI, false);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  });
  ctx.restore();

  // Mid-left floating peach mini heart cluster
  drawMiniHeart(ctx, 182, 312, 24, -0.15, '#F4CBA0', '#C49A76');
  drawMiniHeart(ctx, 152, 355, 22, -0.45, '#F7D6B2', '#C49A76');
  drawMiniHeart(ctx, 205, 366, 20, 0.2, '#F1C192', '#C49A76');
  drawMiniHeart(ctx, 174, 398, 22, -0.2, '#F6D2AE', '#C49A76');
  drawMiniHeart(ctx, 214, 412, 18, 0.35, '#F4CBA0', '#C49A76');

  // Mid-left trio of whimsical balloons (gold wave, shimmer gold, dark polka-dot)
  ctx.save();
  ctx.strokeStyle = '#4B4138';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(104, 578);
  ctx.bezierCurveTo(102, 645, 138, 665, 130, 725);
  ctx.moveTo(154, 594);
  ctx.bezierCurveTo(160, 645, 146, 680, 142, 728);
  ctx.moveTo(212, 574);
  ctx.bezierCurveTo(218, 640, 176, 668, 162, 722);
  ctx.stroke();

  // Left wavy gold balloon
  ctx.save();
  ctx.translate(104, 535);
  ctx.rotate(-0.22);
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 44, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#CBA75E';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,248,230,0.85)';
  ctx.lineWidth = 3;
  for (let row = -3; row <= 3; row += 1) {
    ctx.beginPath();
    for (let x = -42; x <= 42; x += 6) {
      const y = row * 14 + Math.sin(x * 0.18) * 3.5;
      if (x === -42) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Center shimmer gold balloon
  ctx.save();
  ctx.translate(154, 550);
  ctx.beginPath();
  ctx.ellipse(0, 0, 41, 46, 0, 0, Math.PI * 2);
  const goldGrad = ctx.createRadialGradient(-10, -14, 6, 0, 0, 50);
  goldGrad.addColorStop(0, '#ECCF7F');
  goldGrad.addColorStop(1, '#B88D44');
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.restore();

  // Right charcoal polka-dot balloon
  ctx.save();
  ctx.translate(212, 532);
  ctx.rotate(0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 45, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#36333B';
  ctx.fill();
  ctx.fillStyle = '#E4C271';
  const dots = [
    [-16, -22],
    [10, -24],
    [-4, -2],
    [-22, 10],
    [16, 4],
    [-6, 24],
    [18, 24],
  ];
  dots.forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  ctx.restore();

  // Tilted White Polaroid Frame with kraft masking tape
  ctx.save();
  ctx.translate(POLAROID_CENTER_X, POLAROID_CENTER_Y);
  ctx.rotate(POLAROID_ROTATION);

  const frameW = 556;
  const frameH = 612;
  const frameX = -frameW / 2;
  const frameY = -frameH / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(53,40,58,0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(frameX, frameY, frameW, frameH);
  ctx.restore();

  ctx.strokeStyle = 'rgba(53,40,58,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  // Photo window inside Polaroid
  const pX = -POLAROID_PHOTO_W / 2;
  const pY = -POLAROID_PHOTO_H / 2 - 22;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pX, pY, POLAROID_PHOTO_W, POLAROID_PHOTO_H);
  ctx.clip();
  drawUserPhotoInsideBox(
    ctx,
    pX,
    pY,
    POLAROID_PHOTO_W,
    POLAROID_PHOTO_H,
    state,
    userPhoto,
    template
  );
  ctx.restore();

  ctx.strokeStyle = 'rgba(53,40,58,0.09)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pX, pY, POLAROID_PHOTO_W, POLAROID_PHOTO_H);

  // Optional Age / Milestone note handwritten on the white Polaroid chin
  if (state.ageBadge.trim()) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#634D32';
    ctx.font = 'italic 600 32px "Playfair Display", Georgia, serif';
    ctx.fillText(state.ageBadge.trim(), 0, pY + POLAROID_PHOTO_H + 54, POLAROID_PHOTO_W - 24);
    ctx.restore();
  }

  // Textured kraft brown masking tape across the top edge
  ctx.save();
  ctx.rotate(-0.02);
  const tapeX = -112;
  const tapeY = frameY - 26;
  const tapeW = 224;
  const tapeH = 60;
  ctx.fillStyle = 'rgba(182, 139, 92, 0.9)';
  ctx.beginPath();
  ctx.moveTo(tapeX, tapeY + 4);
  ctx.lineTo(tapeX + tapeW, tapeY);
  ctx.lineTo(tapeX + tapeW - 6, tapeY + 18);
  ctx.lineTo(tapeX + tapeW + 3, tapeY + 36);
  ctx.lineTo(tapeX + tapeW - 4, tapeY + tapeH);
  ctx.lineTo(tapeX + 5, tapeY + tapeH - 3);
  ctx.lineTo(tapeX - 3, tapeY + 34);
  ctx.lineTo(tapeX + 6, tapeY + 16);
  ctx.closePath();
  ctx.fill();

  // Soft crinkled tape sheen lines
  ctx.strokeStyle = 'rgba(255,244,224,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tapeX + 26, tapeY + 8);
  ctx.lineTo(tapeX + 46, tapeY + tapeH - 8);
  ctx.moveTo(tapeX + 112, tapeY + 6);
  ctx.lineTo(tapeX + 138, tapeY + tapeH - 6);
  ctx.moveTo(tapeX + 172, tapeY + 10);
  ctx.lineTo(tapeX + 188, tapeY + tapeH - 12);
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Mid-right cocoa-brown organic dot accent
  ctx.save();
  ctx.fillStyle = '#A1795F';
  ctx.beginPath();
  ctx.ellipse(978, 728, 48, 44, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bottom-right pair of zigzag brown balloons
  ctx.save();
  ctx.strokeStyle = '#3F342C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(744, 1218);
  ctx.bezierCurveTo(732, 1272, 682, 1280, 690, 1348);
  ctx.moveTo(816, 1264);
  ctx.bezierCurveTo(806, 1304, 756, 1304, 742, 1350);
  ctx.stroke();

  // Back lighter tan balloon
  ctx.save();
  ctx.translate(744, 1138);
  ctx.rotate(-0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 74, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#C9AC96';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,248,236,0.75)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    const y = -26 + row * 28;
    for (let x = -60; x <= 60; x += 14) {
      ctx.lineTo(x, y + (x % 28 === 0 ? -7 : 7));
    }
    ctx.stroke();
  }
  ctx.restore();

  // Front cocoa-brown balloon
  ctx.save();
  ctx.translate(822, 1188);
  ctx.rotate(0.24);
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 76, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#A1795F';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(232,202,118,0.82)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    const y = -26 + row * 28;
    for (let x = -62; x <= 62; x += 14) {
      ctx.lineTo(x, y + (x % 28 === 0 ? -7 : 7));
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Left-aligned expressive Greeting + Recipient Name
  const rawGreeting = state.greeting.trim() || 'Happy Birthday';
  const rawName = state.name.trim();
  const words = rawGreeting.split(/\s+/);
  const line1 = words.length > 1 ? words[0] : rawGreeting;
  const line2Base = words.length > 1 ? words.slice(1).join(' ') : '';
  const line2 = [line2Base, rawName].filter(Boolean).join(' ');

  const headingScale = font.id === 'great-vibes' ? 1.24 : 0.92;
  const headingSize = Math.round(92 * headingScale);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = state.textColor;
  ctx.font = `${font.headingWeight} ${headingSize}px ${font.cssFamily}`;
  ctx.fillText(line1, 86, 800, 620);
  if (line2) {
    ctx.fillText(line2, 86, 898, 740);
  }
  ctx.restore();

  // Left-aligned serif birthday message
  const messageText = state.message.trim();
  let sigY = 1236;
  if (messageText) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = state.textColor;
    ctx.globalAlpha = 0.88;
    ctx.font = '400 30px "Playfair Display", Georgia, serif';
    const lines = wrapTextLines(ctx, messageText, 515, 6);
    const lineHeight = 44;
    const msgStartY = 982;
    lines.forEach((line, i) => {
      ctx.fillText(line, 90, msgStartY + i * lineHeight);
    });
    sigY = Math.min(msgStartY + lines.length * lineHeight + 24, 1265);
    ctx.restore();
  }

  // Signature
  const sigText = state.signature.trim();
  if (sigText) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#6E5A47';
    ctx.font = 'italic 500 26px "Playfair Display", Georgia, serif';
    ctx.fillText(sigText, 90, sigY, 500);
    ctx.restore();
  }

  // Optional WishBloom emblem stamp tucked neatly bottom-right
  if (state.showEmblem) {
    drawEmblemStamp(ctx, 972, 1238, 66, template, emblemImage);
  }
}

function renderSocialPostCard(
  ctx: CanvasRenderingContext2D,
  state: CardCustomizationState,
  template: CardTemplate,
  userPhoto: HTMLImageElement | null,
  emblemImage: HTMLImageElement | null
) {
  // Soft pink background
  ctx.fillStyle = '#FCE4EC';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Background repeated vertical outline text watermark "BIRTHDAY"
  ctx.save();
  ctx.font = '700 84px "Outfit", ui-sans-serif, sans-serif';
  ctx.fillStyle = 'rgba(166, 85, 107, 0.08)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let y = 100; y <= 1300; y += 220) {
    ctx.fillText('BIRTHDAY', 140, y);
    ctx.fillText('BIRTHDAY', 940, y);
  }
  ctx.restore();

  // Top Header: HAPPY BIRTHDAY in dark mauve / plum (#5A3344)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5A3344';

  ctx.font = '600 52px "Outfit", ui-sans-serif, sans-serif';
  ctx.fillText('HAPPY', CARD_WIDTH / 2, 145);

  ctx.font = '700 110px "Outfit", ui-sans-serif, sans-serif';
  ctx.fillText('BIRTHDAY', CARD_WIDTH / 2, 245);
  ctx.restore();

  // Center White Card Window (Social media post card)
  const cardX = 220;
  const cardY = 320;
  const cardW = 640;
  const cardH = 670;

  ctx.save();
  ctx.shadowColor = 'rgba(90, 51, 68, 0.16)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 16;
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(90, 51, 68, 0.08)';
  ctx.lineWidth = 2;
  traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.stroke();

  // Top-right 3 dots (...)
  ctx.save();
  ctx.fillStyle = '#7A5262';
  const dotX = cardX + cardW - 46;
  const dotY = cardY + 34;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(dotX + i * 11, dotY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Photo box inside white card
  const pX = cardX + 24;
  const pY = cardY + 64;
  const pW = cardW - 48;
  const pH = 500;

  ctx.save();
  traceRoundedRect(ctx, pX, pY, pW, pH, 22);
  ctx.clip();
  drawUserPhotoInsideBox(ctx, pX, pY, pW, pH, state, userPhoto, template);
  ctx.restore();

  ctx.save();
  traceRoundedRect(ctx, pX, pY, pW, pH, 22);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(90,51,68,0.08)';
  ctx.stroke();
  ctx.restore();

  // Bottom of white card: engagement icons (Heart, Comment bubble, Share arrow)
  const iconY = cardY + cardH - 52;
  const iconX = cardX + 36;

  // Red Heart
  ctx.save();
  drawMiniHeart(ctx, iconX + 12, iconY, 20, 0, '#E63946', '#D62828');
  ctx.restore();

  // Comment Bubble
  ctx.save();
  ctx.strokeStyle = '#7A5262';
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#7A5262';
  ctx.beginPath();
  const cx = iconX + 64;
  const cy = iconY;
  traceRoundedRect(ctx, cx - 14, cy - 11, 28, 22, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - 6, cy, 2, 0, Math.PI * 2);
  ctx.arc(cx, cy, 2, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Share Arrow
  ctx.save();
  ctx.strokeStyle = '#7A5262';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const sx = iconX + 116;
  const sy = iconY;
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy + 10);
  ctx.lineTo(sx + 10, sy - 10);
  ctx.moveTo(sx, sy - 10);
  ctx.lineTo(sx + 10, sy - 10);
  ctx.lineTo(sx + 10, sy);
  ctx.stroke();
  ctx.restore();

  // Below white card: Birthday message & signature
  const msgY = cardY + cardH + 42;
  const messageText = state.message.trim();
  if (messageText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = state.textColor;
    ctx.globalAlpha = 0.9;
    ctx.font = '400 30px "Poppins", ui-sans-serif, sans-serif';
    const lines = wrapTextLines(ctx, messageText, 840, 3);
    const lineHeight = 44;
    lines.forEach((line, i) => {
      ctx.fillText(line, CARD_WIDTH / 2, msgY + i * lineHeight);
    });
    ctx.restore();
  }

  // Signature
  const sigText = state.signature.trim();
  if (sigText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7A5262';
    ctx.font = 'italic 500 26px "Playfair Display", Georgia, serif';
    ctx.fillText(sigText, CARD_WIDTH / 2, cardY + cardH + 155, 800);
    ctx.restore();
  }

  // WishBloom Emblem stamp
  if (state.showEmblem) {
    drawEmblemStamp(ctx, CARD_WIDTH / 2, 1238, 68, template, emblemImage);
  }
}

export function renderBirthdayCard(
  canvas: HTMLCanvasElement,
  state: CardCustomizationState,
  userPhoto: HTMLImageElement | null,
  emblemImage: HTMLImageElement | null,
  options?: { selectedStickerId?: string | null }
): void {
  if (canvas.width !== CARD_WIDTH) canvas.width = CARD_WIDTH;
  if (canvas.height !== CARD_HEIGHT) canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const template =
    cardTemplates.find((t) => t.id === state.templateId) ?? cardTemplates[0];

  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  if (template.motif === 'polaroid') {
    renderPolaroidScrapbookCard(ctx, state, template, userPhoto, emblemImage);
    if (state.stickers.length > 0) {
      drawCardStickers(ctx, state.stickers, options?.selectedStickerId);
    }
    return;
  }

  if (template.motif === 'social') {
    renderSocialPostCard(ctx, state, template, userPhoto, emblemImage);
    if (state.stickers.length > 0) {
      drawCardStickers(ctx, state.stickers, options?.selectedStickerId);
    }
    return;
  }

  const font =
    cardFontOptions.find((f) => f.id === state.fontId) ?? cardFontOptions[0];

  drawTemplateBackground(ctx, template);

  // Subtle top label
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 22px "Poppins", ui-sans-serif, sans-serif';
  ctx.fillStyle = template.mutedTextColor;
  ctx.fillText('A BIRTHDAY WISH FOR YOU', CARD_WIDTH / 2, 118);
  ctx.restore();

  // Photo Frame
  const rect = getPhotoFrameRect(state.templateId);
  ctx.save();
  tracePhotoClip(ctx, rect, state.cropShape);
  ctx.fillStyle = template.badgeBg;
  ctx.fill();
  ctx.clip();

  drawUserPhotoInsideBox(
    ctx,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    state,
    userPhoto,
    template
  );
  ctx.restore();

  // Photo Frame Border
  ctx.save();
  tracePhotoClip(ctx, rect, state.cropShape);
  ctx.lineWidth = 6;
  ctx.strokeStyle = template.accentSecondary;
  ctx.stroke();
  ctx.restore();

  // Optional Age / Milestone stamp tucked gracefully near upper-right edge of frame
  if (state.ageBadge.trim()) {
    drawAgeBadgeStamp(ctx, rect.x + rect.width - 36, rect.y + 42, state.ageBadge, template, 0.08);
  }

  // Small divider below photo
  const dividerY = rect.y + rect.height + 52;
  ctx.save();
  ctx.strokeStyle = template.accentSecondary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CARD_WIDTH / 2 - 80, dividerY);
  ctx.lineTo(CARD_WIDTH / 2 + 80, dividerY);
  ctx.stroke();
  drawFourPointStar(ctx, CARD_WIDTH / 2, dividerY, 10, template.accentSecondary, 1);
  ctx.restore();

  // Greeting Heading
  const greetingText = state.greeting.trim() || 'Happy Birthday';
  const greetingSize = Math.round(70 * font.headingScale);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = state.textColor;
  ctx.font = `${font.headingWeight} ${greetingSize}px ${font.cssFamily}`;
  ctx.fillText(greetingText, CARD_WIDTH / 2, dividerY + 76, 860);
  ctx.restore();

  // Recipient Name
  const nameText = state.name.trim();
  let messageStartY = dividerY + 150;
  if (nameText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = template.isDark ? '#F5C4D9' : '#8D4062';
    ctx.font = '600 44px "Outfit", ui-sans-serif, sans-serif';
    ctx.fillText(nameText, CARD_WIDTH / 2, dividerY + 148, 840);
    ctx.restore();
    messageStartY = dividerY + 216;
  }

  // Birthday Message Body (wrapped nicely)
  const messageText = state.message.trim();
  if (messageText) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = state.textColor;
    ctx.globalAlpha = template.isDark ? 0.92 : 0.88;
    ctx.font = '400 30px "Poppins", ui-sans-serif, sans-serif';
    const lines = wrapTextLines(ctx, messageText, 780, 4);
    const lineHeight = 46;
    lines.forEach((line, i) => {
      ctx.fillText(line, CARD_WIDTH / 2, messageStartY + i * lineHeight);
    });
    ctx.restore();
    messageStartY += lines.length * lineHeight + 28;
  }

  // Signature
  const sigText = state.signature.trim();
  if (sigText) {
    const sigY = Math.min(messageStartY + 10, 1126);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = template.mutedTextColor;
    ctx.font = 'italic 500 28px "Playfair Display", Georgia, serif';
    ctx.fillText(sigText, CARD_WIDTH / 2, sigY, 760);
    ctx.restore();
  }

  // Optional WishBloom circular emblem footer stamp
  if (state.showEmblem) {
    drawEmblemStamp(ctx, CARD_WIDTH / 2, 1214, 72, template, emblemImage);
  }

  // Draggable cute birthday stickers on top of everything
  if (state.stickers.length > 0) {
    drawCardStickers(ctx, state.stickers, options?.selectedStickerId);
  }
}

export function downloadCanvasAsPng(
  canvas: HTMLCanvasElement,
  filename: string
): void {
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function canvasToPngFile(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<File | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        resolve(new File([blob], filename, { type: 'image/png' }));
      },
      'image/png',
      1.0
    );
  });
}
