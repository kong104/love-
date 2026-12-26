import React, { useEffect, useRef } from 'react';
import {
  SparklePalette,
  SparkleParticle,
  computeSparkleAlpha,
  computeSparkleCount,
  createSparkle,
  hexToRgbTriplet,
  stepSparkle,
  traceFourPointStar,
} from '../utils/sparkleLogic';

function readThemePalette(): SparklePalette {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-mode') === 'dark';
  const styles = window.getComputedStyle(root);

  const gold = hexToRgbTriplet(styles.getPropertyValue('--gold')) ?? (isDark ? '223, 192, 131' : '184, 145, 74');
  const heart = hexToRgbTriplet(styles.getPropertyValue('--heart-color')) ?? (isDark ? '240, 117, 156' : '212, 93, 130');
  const pearl = isDark ? '255, 245, 240' : '240, 196, 178';

  return {
    colors: [gold, heart, pearl],
    isDark,
  };
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  p: SparkleParticle,
  palette: SparklePalette
): void {
  const alpha = computeSparkleAlpha(p, palette.isDark);
  if (alpha <= 0.01) return;

  const rgb = palette.colors[p.colorIndex];
  ctx.save();
  ctx.translate(p.x, p.y);

  if (p.kind === 'mote') {
    const radius = p.size * 2.8;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    glow.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.9).toFixed(3)})`);
    glow.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.32).toFixed(3)})`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft ambient halo behind every star/glint sparkle
    const haloRadius = p.size * (p.kind === 'glint' ? 3.2 : 2.5);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRadius);
    halo.addColorStop(0, `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`);
    halo.addColorStop(0.5, `rgba(${rgb}, ${(alpha * 0.16).toFixed(3)})`);
    halo.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp twinkling 4-point star core
    ctx.rotate(p.rotation);
    const scale = p.kind === 'glint' ? 0.72 + 0.42 * (0.5 + 0.5 * Math.sin(p.twinklePhase)) : 1;
    const outer = p.size * 1.45 * scale;
    traceFourPointStar(ctx, outer, p.kind === 'glint' ? 0.18 : 0.28);
    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
    ctx.fill();

    // Tiny luminous center highlight
    ctx.fillStyle = `rgba(255, 252, 246, ${(alpha * (palette.isDark ? 0.85 : 0.65)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.7, p.size * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function SparkleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let palette = readThemePalette();
    let particles: SparkleParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const syncSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = computeSparkleCount(width, height);
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => createSparkle(width, height));
      } else if (particles.length < targetCount) {
        while (particles.length < targetCount) {
          particles.push(createSparkle(width, height));
        }
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        drawSparkle(ctx, particles[i], palette);
      }
    };

    const animate = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      elapsed += Math.min(Math.max(dt, 0), 0.05);

      for (let i = 0; i < particles.length; i++) {
        stepSparkle(particles[i], dt, elapsed, width, height);
      }

      renderFrame();
      rafId = window.requestAnimationFrame(animate);
    };

    const start = () => {
      if (prefersReducedMotion) {
        renderFrame();
        return;
      }
      if (!rafId && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    syncSize();
    start();

    const handleResize = () => {
      syncSize();
      if (prefersReducedMotion) renderFrame();
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    // React immediately when theme or dark mode changes
    const observer = new MutationObserver(() => {
      palette = readThemePalette();
      if (prefersReducedMotion) renderFrame();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-mode'],
    });

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="sparkle-canvas"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
