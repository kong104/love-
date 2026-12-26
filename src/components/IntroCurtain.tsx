import React, { useState } from 'react';
import { Heart, Music } from 'lucide-react';

interface IntroCurtainProps {
  herName: string;
  myName: string;
  onOpen: (startMusic: boolean, x: number, y: number) => void;
}

export function IntroCurtain({ herName, myName, onOpen }: IntroCurtainProps) {
  const [opening, setOpening] = useState(false);

  const handleOpen = (e: React.MouseEvent<HTMLButtonElement>, startMusic: boolean) => {
    if (opening) return;
    setOpening(true);
    const rect = e.currentTarget.getBoundingClientRect();
    onOpen(startMusic, rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Private gift invitation for ${herName}`}
      className={`fixed inset-0 z-50 flex items-center justify-center p-6 transition-all duration-700 ease-out ${
        opening ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 85% 70% at 50% 45%, var(--bg-canvas-alt) 0%, var(--bg-canvas) 78%)',
      }}
    >
      <div className="max-w-md w-full text-center relative px-8 py-14 sm:px-12 sm:py-16 rounded-[36px] bg-[var(--bg-surface)]/92 border border-[var(--gold)]/35 shadow-[0_32px_90px_-30px_var(--envelope-shadow)]">
        <div
          className="absolute inset-3 rounded-[28px] border border-[var(--gold)]/20 pointer-events-none"
          aria-hidden="true"
        />

        <p className="text-xs tracking-[0.24em] uppercase text-[var(--gold)] font-medium mb-4">
          Private Delivery
        </p>

        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight leading-tight">
          For You, <span className="italic text-[var(--accent)]">{herName}</span>
        </h1>

        <p className="mt-4 text-sm text-[var(--ink-secondary)] leading-relaxed">
          {myName} prepared a little keepsake just for you.
        </p>

        <div className="mt-10 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={(e) => handleOpen(e, true)}
            className="group min-h-[54px] px-9 rounded-full bg-[var(--accent)] text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 shadow-[0_14px_34px_-10px_var(--accent-glow)] hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
            <span>Tap to Open</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleOpen(e, false)}
            className="min-h-[40px] px-4 rounded-full text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Music className="w-3.5 h-3.5" />
            <span>Open quietly without music</span>
          </button>
        </div>
      </div>
    </div>
  );
}
