import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { pickNextReasonIndex } from '../utils/giftLogic';
import { RevealSection } from './RevealSection';

interface ReasonsSectionProps {
  reasons: string[];
  title?: string;
  onHeartBurst: (x: number, y: number, count?: number) => void;
}

export function ReasonsSection({
  reasons,
  title = 'Reasons Why I Like You',
  onHeartBurst,
}: ReasonsSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (currentIndex >= reasons.length) {
      setCurrentIndex(0);
    }
  }, [reasons.length, currentIndex]);

  const safeReasons = reasons.length > 0 ? reasons : ['I just love you.'];
  const currentText = safeReasons[currentIndex] || safeReasons[0];

  const handleNextReason = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextIdx = pickNextReasonIndex(safeReasons.length, currentIndex);
    setCurrentIndex(nextIdx);
    setPulseKey((k) => k + 1);
    const rect = e.currentTarget.getBoundingClientRect();
    onHeartBurst(rect.left + rect.width / 2, rect.top, 14);
  };

  return (
    <RevealSection id="reasons" className="py-20 sm:py-28 px-5 sm:px-8 border-t border-[var(--border-hairline)]">
      <div className="max-w-3xl mx-auto text-center">
        <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
          From My Heart
        </p>
        <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight mb-10">
          {title}
        </h2>

        <div className="relative rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_18px_50px_-28px_var(--envelope-shadow)] px-7 py-12 sm:px-14 sm:py-16">
          <p className="text-xs tracking-[0.18em] uppercase text-[var(--ink-muted)] tabular-nums mb-6">
            Reason {currentIndex + 1} / {safeReasons.length}
          </p>

          <div className="min-h-[112px] flex items-center justify-center">
            <blockquote
              key={`${pulseKey}-${currentIndex}`}
              className="font-display italic text-3xl sm:text-4xl text-[var(--ink-primary)] leading-snug max-w-xl"
              style={{
                animation: 'fadeReasonIn 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              “{currentText}”
            </blockquote>
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={handleNextReason}
              className="group min-h-[50px] px-7 py-3 rounded-full bg-[var(--accent)] text-white text-sm font-medium inline-flex items-center gap-2.5 shadow-[0_10px_28px_-10px_var(--accent-glow)] hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-4 h-4 fill-current group-hover:scale-125 transition-transform" />
              <span>Tap For A Reason</span>
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeReasonIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </RevealSection>
  );
}
