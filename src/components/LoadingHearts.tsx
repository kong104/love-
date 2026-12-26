import React from 'react';
import { Heart } from 'lucide-react';

interface LoadingHeartsProps {
  label?: string;
}

export function LoadingHearts({ label = 'Unwrapping your surprise...' }: LoadingHeartsProps) {
  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-6">
      <div className="flex items-center gap-3 mb-6">
        <Heart
          className="w-6 h-6 text-[var(--gold)] animate-heart-beat"
          fill="currentColor"
          style={{ animationDelay: '0.15s' }}
        />
        <Heart className="w-10 h-10 text-[var(--accent)] animate-heart-beat" fill="currentColor" />
        <Heart
          className="w-6 h-6 text-[var(--gold)] animate-heart-beat"
          fill="currentColor"
          style={{ animationDelay: '0.3s' }}
        />
      </div>
      <p className="font-display text-2xl sm:text-3xl text-center tracking-tight">{label}</p>
      <p className="mt-2 text-xs text-[var(--ink-muted)]">Just a moment</p>
    </main>
  );
}
