/**
 * Zero-dependency HTML5 canvas confetti launcher styled in WishBloom's palette.
 * Respects prefers-reduced-motion automatically.
 */

import { playConfettiPop } from './sound';

export type ConfettiTheme = 'bloom' | 'gold-rose' | 'lavender';

export interface ConfettiOptions {
  originX?: number; // 0 to 1 viewport width ratio
  originY?: number; // 0 to 1 viewport height ratio
  count?: number;
  spread?: number;
  theme?: ConfettiTheme;
  silent?: boolean;
}

const palettes: Record<ConfettiTheme, string[]> = {
  bloom: ['#FA7518', '#F5B749', '#FFB47B', '#C2410C', '#FFECDC', '#1F1B18'],
  'gold-rose': ['#FA7518', '#F5B749', '#FF9A4D', '#FFF3E6', '#C2410C', '#FFD09A'],
  lavender: ['#C8B6E2', '#EDE7F6', '#9F86C0', '#E8A0BF', '#D6AD60'],
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'rect' | 'circle' | 'ribbon';
  alpha: number;
  drag: number;
  gravity: number;
  life: number;
  maxLife: number;
}

let activeCanvas: HTMLCanvasElement | null = null;
let particles: Particle[] = [];
let rafId: number | null = null;

function ensureCanvas(): HTMLCanvasElement {
  if (activeCanvas && document.body.contains(activeCanvas)) {
    return activeCanvas;
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '60';
  document.body.appendChild(canvas);
  activeCanvas = canvas;
  return canvas;
}

function resizeCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

function animate() {
  if (!activeCanvas) return;
  const ctx = activeCanvas.getContext('2d');
  if (!ctx) return;

  resizeCanvas(activeCanvas);
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.clearRect(0, 0, w, h);

  particles = particles.filter((p) => p.life < p.maxLife && p.y < h + 40);

  for (const p of particles) {
    p.life += 1;
    p.vx *= p.drag;
    p.vy = p.vy * p.drag + p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.vRot;

    const fadeStart = p.maxLife * 0.65;
    if (p.life > fadeStart) {
      p.alpha = Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart));
    }

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;

    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'ribbon') {
      ctx.fillRect(-p.size * 0.85, -p.size * 0.25, p.size * 1.7, p.size * 0.5);
    } else {
      ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
    }
    ctx.restore();
  }

  if (particles.length > 0) {
    rafId = window.requestAnimationFrame(animate);
  } else {
    rafId = null;
    ctx.clearRect(0, 0, w, h);
    activeCanvas.remove();
    activeCanvas = null;
  }
}

export function launchConfetti(options: ConfettiOptions = {}): void {
  if (typeof window === 'undefined') return;
  const {
    originX = 0.5,
    originY = 0.38,
    count = 68,
    spread = Math.PI * 0.82,
    theme = 'bloom',
    silent = false,
  } = options;

  if (!silent) {
    playConfettiPop();
  }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = ensureCanvas();
  resizeCanvas(canvas);
  const colors = palettes[theme];
  const shapes: Particle['shape'][] = ['rect', 'circle', 'ribbon'];

  const startX = window.innerWidth * originX;
  const startY = window.innerHeight * originY;

  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const speed = 5 + Math.random() * 9.5;
    particles.push({
      x: startX + (Math.random() - 0.5) * 18,
      y: startY + (Math.random() - 0.5) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      alpha: 1,
      drag: 0.985,
      gravity: 0.2 + Math.random() * 0.08,
      life: 0,
      maxLife: 95 + Math.random() * 55,
    });
  }

  if (rafId === null) {
    rafId = window.requestAnimationFrame(animate);
  }
}

export function launchConfettiFromElement(
  element: HTMLElement | null,
  theme: ConfettiTheme = 'bloom',
  count = 48,
  silent = false
): void {
  if (!element || typeof window === 'undefined') {
    launchConfetti({ theme, count, silent });
    return;
  }
  const rect = element.getBoundingClientRect();
  launchConfetti({
    originX: (rect.left + rect.width / 2) / window.innerWidth,
    originY: (rect.top + rect.height / 2) / window.innerHeight,
    count,
    spread: Math.PI * 0.72,
    theme,
    silent,
  });
}
