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

export interface PhotoFrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Shared photo frame geometry (in 1080×1350 card coordinates) so drag hit-testing
 * matches the rendered card pixel-for-pixel.
 */
export function getPhotoFrameRect(): PhotoFrameRect {
  const width = 500;
  const height = 500;
  return {
    x: (CARD_WIDTH - width) / 2,
    y: 162,
    width,
    height,
  };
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
  // Outer paper background
  ctx.fillStyle = template.bgOuter;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle soft corner aura on midnight/pastel cards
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

  // Inner stationery sheet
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

  // Outer ruled border
  ctx.lineWidth = template.motif === 'classic' ? 3 : 2.5;
  ctx.strokeStyle = template.borderColor;
  ctx.stroke();

  // Second hairline border for refined stationery finish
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

  // Motif-specific corner embellishments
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

  // If remaining words exist, append them cleanly with truncation if too wide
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

export function renderBirthdayCard(
  canvas: HTMLCanvasElement,
  state: CardCustomizationState,
  userPhoto: HTMLImageElement | null,
  emblemImage: HTMLImageElement | null
): void {
  if (canvas.width !== CARD_WIDTH) canvas.width = CARD_WIDTH;
  if (canvas.height !== CARD_HEIGHT) canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const template =
    cardTemplates.find((t) => t.id === state.templateId) ?? cardTemplates[0];
  const font =
    cardFontOptions.find((f) => f.id === state.fontId) ?? cardFontOptions[0];

  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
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
  const rect = getPhotoFrameRect();
  ctx.save();
  tracePhotoClip(ctx, rect, state.cropShape);
  ctx.fillStyle = template.badgeBg;
  ctx.fill();
  ctx.clip();

  if (userPhoto && userPhoto.naturalWidth > 0 && userPhoto.naturalHeight > 0) {
    const frameAspect = rect.width / rect.height;
    const imgAspect = userPhoto.naturalWidth / userPhoto.naturalHeight;

    let baseW = rect.width;
    let baseH = rect.height;
    if (imgAspect > frameAspect) {
      baseH = rect.height;
      baseW = baseH * imgAspect;
    } else {
      baseW = rect.width;
      baseH = baseW / imgAspect;
    }

    const scaledW = baseW * state.photoTransform.zoom;
    const scaledH = baseH * state.photoTransform.zoom;

    const maxPanX = Math.max(0, (scaledW - rect.width) / 2);
    const maxPanY = Math.max(0, (scaledH - rect.height) / 2);

    const drawX =
      rect.x + (rect.width - scaledW) / 2 + state.photoTransform.offsetX * maxPanX;
    const drawY =
      rect.y + (rect.height - scaledH) / 2 + state.photoTransform.offsetY * maxPanY;

    ctx.drawImage(userPhoto, drawX, drawY, scaledW, scaledH);
  } else {
    // Graceful editorial placeholder inside the photo slot
    const grad = ctx.createLinearGradient(
      rect.x,
      rect.y,
      rect.x + rect.width,
      rect.y + rect.height
    );
    if (template.isDark) {
      grad.addColorStop(0, '#442A63');
      grad.addColorStop(1, '#2D1B44');
    } else {
      grad.addColorStop(0, '#FCE4EC');
      grad.addColorStop(1, '#EDE7F6');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);

    drawBlossom(
      ctx,
      rect.x + rect.width / 2,
      rect.y + rect.height / 2 - 22,
      34,
      template.accentPrimary,
      template.accentSecondary,
      0.85
    );

    ctx.font = '500 26px "Poppins", ui-sans-serif, sans-serif';
    ctx.fillStyle = template.mutedTextColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'Upload a photo to personalize',
      rect.x + rect.width / 2,
      rect.y + rect.height / 2 + 54
    );
  }
  ctx.restore();

  // Photo Frame Border
  ctx.save();
  tracePhotoClip(ctx, rect, state.cropShape);
  ctx.lineWidth = 6;
  ctx.strokeStyle = template.accentSecondary;
  ctx.stroke();
  ctx.restore();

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
    ctx.font = `600 44px "Outfit", ui-sans-serif, sans-serif`;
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
    const emblemSize = 72;
    const emblemX = CARD_WIDTH / 2 - emblemSize / 2;
    const emblemY = 1178;

    if (emblemImage && emblemImage.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        CARD_WIDTH / 2,
        emblemY + emblemSize / 2,
        emblemSize / 2,
        0,
        Math.PI * 2
      );
      ctx.closePath();
      ctx.fillStyle = '#231438';
      ctx.fill();
      ctx.clip();

      const scale = 1.12;
      const w = emblemSize * scale;
      const h = emblemSize * scale;
      ctx.drawImage(
        emblemImage,
        CARD_WIDTH / 2 - w / 2,
        emblemY + emblemSize / 2 - h / 2,
        w,
        h
      );
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(
        CARD_WIDTH / 2,
        emblemY + emblemSize / 2,
        emblemSize / 2,
        0,
        Math.PI * 2
      );
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = template.accentSecondary;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 24px "Outfit", ui-sans-serif, sans-serif';
      ctx.fillStyle = template.mutedTextColor;
      ctx.fillText('WishBloom', CARD_WIDTH / 2, 1216);
      ctx.restore();
    }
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
