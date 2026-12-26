import React, { useState } from 'react';
import { Heart, RotateCw } from 'lucide-react';
import { QualityCard } from '../types/gift';
import { RevealSection } from './RevealSection';

interface QualitiesSectionProps {
  qualities: QualityCard[];
  title?: string;
}

export function QualitiesSection({ qualities, title = 'Little Things About You' }: QualitiesSectionProps) {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setFlippedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <RevealSection id="qualities" className="py-20 sm:py-28 px-5 sm:px-8 border-t border-[var(--border-hairline)]">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
            Everything I Adore
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight mb-3">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[var(--ink-muted)]">
            Tap any card to turn it over and read what I love most.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {qualities.map((quality, index) => {
            const isFlipped = Boolean(flippedIds[quality.id]);
            const num = String(index + 1).padStart(2, '0');

            return (
              <div key={quality.id} className="flip-scene h-56 sm:h-60">
                <button
                  type="button"
                  onClick={() => toggleCard(quality.id)}
                  aria-pressed={isFlipped}
                  aria-label={`${quality.title} — ${isFlipped ? quality.text : 'Tap to reveal note'}`}
                  className={`flip-card w-full h-full text-left cursor-pointer rounded-3xl ${
                    isFlipped ? 'is-flipped' : ''
                  }`}
                >
                  {/* Front face */}
                  <div className="flip-face absolute inset-0 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_10px_30px_-20px_var(--envelope-shadow)] hover:border-[var(--border-accent)] transition-colors p-7 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                      <span className="tabular-nums tracking-widest">{num}</span>
                      <RotateCw className="w-3.5 h-3.5 text-[var(--gold)]" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display text-3xl font-medium text-[var(--ink-primary)] mb-2">
                        {quality.title}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)]">Tap to reveal</p>
                    </div>
                  </div>

                  {/* Back face */}
                  <div
                    className="flip-face flip-face-back absolute inset-0 rounded-3xl bg-[var(--bg-canvas-alt)] border border-[var(--border-accent)] shadow-[0_16px_40px_-16px_var(--accent-glow)] p-7 flex flex-col items-center justify-center text-center"
                  >
                    <Heart className="w-5 h-5 text-[var(--accent)] fill-current mb-4" aria-hidden="true" />
                    <p className="font-display italic text-2xl sm:text-[26px] leading-snug text-[var(--ink-primary)] mb-3">
                      {quality.text}
                    </p>
                    <span className="text-xs text-[var(--ink-muted)]">{quality.title}</span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
