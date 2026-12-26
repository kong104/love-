import React, { useEffect, useRef, useState } from 'react';

export interface ConfettiTrigger {
  id: number;
  x: number;
  y: number;
  count?: number;
}

interface FloatingHeartsProps {
  confettiTrigger: ConfettiTrigger | null;
  loveEmojisEnabled?: boolean;
}

interface TrailHeart {
  id: number;
  x: number;
  y: number;
  driftX: number;
  size: number;
  gold: boolean;
  emoji?: string;
}

interface ConfettiParticle {
  id: number;
  originX: number;
  originY: number;
  tx: number;
  ty: number;
  rotation: number;
  scale: number;
  size: number;
  gold: boolean;
  emoji?: string;
}

const LOVE_EMOJIS = ['❤️', '💕', '💖', '🌹', '💌', '✨', '🥰', '💘'];

const AMBIENT_HEARTS = [
  { left: '5%', size: 15, delay: '0s', duration: '18s', gold: false, emoji: '💕' },
  { left: '15%', size: 11, delay: '4s', duration: '21s', gold: true, emoji: '✨' },
  { left: '26%', size: 16, delay: '8s', duration: '19s', gold: false, emoji: '❤️' },
  { left: '39%', size: 12, delay: '2s', duration: '23s', gold: true, emoji: '🌹' },
  { left: '52%', size: 15, delay: '10s', duration: '20s', gold: false, emoji: '💖' },
  { left: '66%', size: 13, delay: '6s', duration: '17s', gold: false, emoji: '💌' },
  { left: '79%', size: 16, delay: '12s', duration: '22s', gold: true, emoji: '💕' },
  { left: '91%', size: 13, delay: '3s', duration: '19s', gold: false, emoji: '🥰' },
];

function HeartSvg({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className} style={style}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function FloatingHearts({ confettiTrigger, loveEmojisEnabled = true }: FloatingHeartsProps) {
  const [trail, setTrail] = useState<TrailHeart[]>([]);
  const [bursts, setBursts] = useState<ConfettiParticle[]>([]);
  const lastSpawnRef = useRef(0);
  const idRef = useRef(1);

  // Subtle floating hearts following cursor / touch finger
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const spawnTrail = (clientX: number, clientY: number) => {
      const now = Date.now();
      if (now - lastSpawnRef.current < 130) return;
      lastSpawnRef.current = now;

      const id = idRef.current++;
      const useEmoji = loveEmojisEnabled && Math.random() > 0.45;
      const heart: TrailHeart = {
        id,
        x: clientX,
        y: clientY,
        driftX: (Math.random() - 0.5) * 44,
        size: useEmoji ? 13 + Math.random() * 6 : 10 + Math.random() * 8,
        gold: Math.random() > 0.65,
        emoji: useEmoji ? LOVE_EMOJIS[id % LOVE_EMOJIS.length] : undefined,
      };
      setTrail((prev) => [...prev.slice(-14), heart]);
      window.setTimeout(() => {
        setTrail((prev) => prev.filter((item) => item.id !== id));
      }, 980);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'touch') {
        spawnTrail(e.clientX, e.clientY);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [loveEmojisEnabled]);

  // Confetti hearts explosion triggered by primary surprise buttons
  useEffect(() => {
    if (!confettiTrigger) return;
    const count = confettiTrigger.count ?? 28;
    const newParticles: ConfettiParticle[] = [];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const distance = 90 + Math.random() * 210;
      const useEmoji = loveEmojisEnabled && i % 2 === 0;
      newParticles.push({
        id: idRef.current++,
        originX: confettiTrigger.x,
        originY: confettiTrigger.y,
        tx: Math.cos(angle) * distance,
        ty: Math.sin(angle) * distance - 75,
        rotation: (Math.random() - 0.5) * 180,
        scale: 0.75 + Math.random() * 0.85,
        size: 14 + Math.random() * 14,
        gold: i % 3 === 0,
        emoji: useEmoji ? LOVE_EMOJIS[i % LOVE_EMOJIS.length] : undefined,
      });
    }

    setBursts((prev) => [...prev, ...newParticles]);
    const ids = new Set(newParticles.map((p) => p.id));
    const timer = window.setTimeout(() => {
      setBursts((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1450);

    return () => window.clearTimeout(timer);
  }, [confettiTrigger, loveEmojisEnabled]);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      {/* Ambient rising hearts & optional love emojis */}
      {AMBIENT_HEARTS.map((heart, idx) => (
        <span
          key={idx}
          className="animate-float-up absolute bottom-[-28px] select-none leading-none"
          style={{
            left: heart.left,
            animationDelay: heart.delay,
            animationDuration: heart.duration,
            color: heart.gold ? 'var(--heart-alt)' : 'var(--heart-color)',
            opacity: loveEmojisEnabled ? 0.34 : 0.22,
            fontSize: loveEmojisEnabled && idx % 2 === 0 ? `${heart.size + 4}px` : undefined,
          }}
        >
          {loveEmojisEnabled && idx % 2 === 0 ? (
            heart.emoji
          ) : (
            <HeartSvg style={{ width: heart.size, height: heart.size }} />
          )}
        </span>
      ))}

      {/* Cursor / finger trail hearts & love emojis */}
      {trail.map((heart) => (
        <span
          key={heart.id}
          className="animate-cursor-heart fixed select-none leading-none"
          style={
            {
              left: heart.x,
              top: heart.y,
              color: heart.gold ? 'var(--gold)' : 'var(--accent)',
              fontSize: heart.emoji ? `${heart.size}px` : undefined,
              '--drift-x': `${heart.driftX}px`,
            } as React.CSSProperties
          }
        >
          {heart.emoji ? heart.emoji : <HeartSvg style={{ width: heart.size, height: heart.size }} />}
        </span>
      ))}

      {/* Confetti explosion hearts & love emojis */}
      {bursts.map((p) => (
        <span
          key={p.id}
          className="animate-confetti-heart fixed select-none leading-none"
          style={
            {
              left: p.originX,
              top: p.originY,
              color: p.gold ? 'var(--gold)' : 'var(--accent)',
              fontSize: p.emoji ? `${p.size + 4}px` : undefined,
              '--tx': `${p.tx}px`,
              '--ty': `${p.ty}px`,
              '--r': `${p.rotation}deg`,
              '--s': p.scale,
            } as React.CSSProperties
          }
        >
          {p.emoji ? p.emoji : <HeartSvg style={{ width: p.size, height: p.size }} />}
        </span>
      ))}
    </div>
  );
}
