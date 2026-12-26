export type SparkleKind = 'star' | 'mote' | 'glint';

export interface SparkleParticle {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  twinklePhase: number;
  twinkleSpeed: number;
  rotation: number;
  rotationSpeed: number;
  baseAlpha: number;
  kind: SparkleKind;
  colorIndex: 0 | 1 | 2;
}

export interface SparklePalette {
  colors: [string, string, string];
  isDark: boolean;
}

/**
 * Computes a calm, balanced particle count based on viewport area.
 * Keeps mobile airy (~24–32) and desktop lush without clutter (~46–64).
 */
export function computeSparkleCount(width: number, height: number): number {
  const safeW = Math.max(0, width);
  const safeH = Math.max(0, height);
  const area = safeW * safeH;
  const raw = Math.round(area / 21000);
  return Math.max(22, Math.min(68, raw));
}

/**
 * Deterministic-friendly PRNG fallback allowing tests to seed particle generation.
 */
export function createSparkle(
  width: number,
  height: number,
  rand: () => number = Math.random,
  spawnAtBottom = false
): SparkleParticle {
  const r = rand();
  const kind: SparkleKind = r < 0.44 ? 'star' : r < 0.84 ? 'mote' : 'glint';
  const colorRoll = rand();
  const colorIndex: 0 | 1 | 2 = colorRoll < 0.5 ? 0 : colorRoll < 0.82 ? 1 : 2;

  const size =
    kind === 'star'
      ? 3.2 + rand() * 4.4
      : kind === 'glint'
      ? 5.0 + rand() * 5.2
      : 1.8 + rand() * 3.1;

  const y = spawnAtBottom ? height + size * 3 + rand() * 28 : rand() * height;

  return {
    x: rand() * width,
    y,
    size,
    vx: (rand() - 0.5) * 4,
    vy: -(7 + rand() * 14),
    swayAmp: 6 + rand() * 14,
    swayFreq: 0.45 + rand() * 0.65,
    phase: rand() * Math.PI * 2,
    twinklePhase: rand() * Math.PI * 2,
    twinkleSpeed: kind === 'glint' ? 1.5 + rand() * 1.4 : 0.85 + rand() * 1.15,
    rotation: rand() * Math.PI * 2,
    rotationSpeed: (rand() - 0.5) * (kind === 'star' ? 0.32 : 0.16),
    baseAlpha: kind === 'mote' ? 0.34 + rand() * 0.32 : 0.52 + rand() * 0.38,
    kind,
    colorIndex,
  };
}

/**
 * Advances a single sparkle by dt seconds (clamped for tab-switch safety)
 * and wraps it smoothly back to the bottom when it drifts above the viewport.
 */
export function stepSparkle(
  p: SparkleParticle,
  dtSeconds: number,
  elapsedSeconds: number,
  width: number,
  height: number,
  rand: () => number = Math.random
): void {
  const dt = Math.min(Math.max(dtSeconds, 0), 0.05);
  const sway = Math.sin(elapsedSeconds * p.swayFreq + p.phase) * p.swayAmp * dt;

  p.x += p.vx * dt + sway;
  p.y += p.vy * dt;
  p.rotation += p.rotationSpeed * dt;
  p.twinklePhase += p.twinkleSpeed * dt;

  const margin = Math.max(24, p.size * 4);
  if (p.y < -margin) {
    p.y = height + margin * 0.6;
    p.x = rand() * Math.max(1, width);
    p.twinklePhase = rand() * Math.PI * 2;
  }

  if (p.x < -margin) {
    p.x = width + margin * 0.5;
  } else if (p.x > width + margin) {
    p.x = -margin * 0.5;
  }
}

/**
 * Returns a gentle twinkle opacity between 0 and 1 (scaled for light vs dark backgrounds).
 */
export function computeSparkleAlpha(p: SparkleParticle, isDark: boolean): number {
  const wave = 0.5 + 0.5 * Math.sin(p.twinklePhase);
  const shimmer = p.kind === 'glint' ? Math.pow(wave, 2.0) : 0.34 + 0.66 * wave;
  const modeScale = isDark ? 0.96 : 0.78;
  return Math.max(0, Math.min(1, p.baseAlpha * shimmer * modeScale));
}

/**
 * Parses a CSS hex color (#rgb or #rrggbb) into an "r, g, b" string for rgba() fills.
 * Returns null if the format isn't a valid hex string.
 */
export function hexToRgbTriplet(input: string): string | null {
  const value = input.trim();
  const shortMatch = /^#([0-9a-fA-F]{3})$/.exec(value);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('').map((c) => parseInt(c + c, 16));
    return `${r}, ${g}, ${b}`;
  }
  const fullMatch = /^#([0-9a-fA-F]{6})$/.exec(value);
  if (fullMatch) {
    const hex = fullMatch[1];
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return null;
}

/**
 * Draws a crisp 4-point romantic star sparkle centered at (0, 0).
 */
export function traceFourPointStar(
  ctx: CanvasRenderingContext2D,
  outerRadius: number,
  innerRatio = 0.28
): void {
  const inner = outerRadius * innerRatio;
  ctx.beginPath();
  ctx.moveTo(0, -outerRadius);
  ctx.quadraticCurveTo(inner, -inner, outerRadius, 0);
  ctx.quadraticCurveTo(inner, inner, 0, outerRadius);
  ctx.quadraticCurveTo(-inner, inner, -outerRadius, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -outerRadius);
  ctx.closePath();
}
