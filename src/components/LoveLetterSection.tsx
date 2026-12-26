import React, { useState } from 'react';
import { Download, Heart } from 'lucide-react';
import { GiftTheme } from '../types/gift';
import { interpolateGiftText } from '../utils/giftLogic';
import { downloadLoveLetterKeepsake } from '../utils/keepsakeCard';
import { RevealSection } from './RevealSection';

interface LoveLetterSectionProps {
  herName: string;
  myName: string;
  loveLetterText: string;
  theme: GiftTheme;
  title?: string;
}

export function LoveLetterSection({
  herName,
  myName,
  loveLetterText,
  theme,
  title = 'A Letter For You',
}: LoveLetterSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const resolvedLetter = interpolateGiftText(loveLetterText, herName, myName);
  const paragraphs = resolvedLetter.split(/\n{2,}/);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadLoveLetterKeepsake(herName, myName, resolvedLetter, theme);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <RevealSection id="letter" className="py-20 sm:py-28 px-5 sm:px-8 border-t border-[var(--border-hairline)]">
      <div className="max-w-3xl mx-auto text-center">
        <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
          Sealed Just For {herName}
        </p>
        <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight mb-4">
          {title}
        </h2>
        <p className="text-sm sm:text-base text-[var(--ink-muted)] mb-12">
          {isOpen ? 'Whenever you are done reading, tap Fold Envelope below.' : 'Tap the wax seal to open your envelope.'}
        </p>

        {!isOpen ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-expanded={false}
              aria-label={`Open love letter envelope for ${herName}`}
              className="group relative w-full max-w-[440px] aspect-[16/10] rounded-2xl border border-[var(--gold)]/35 shadow-[0_24px_60px_-24px_var(--envelope-shadow)] cursor-pointer transition-transform duration-500 hover:-translate-y-1.5 overflow-hidden"
              style={{ backgroundColor: 'var(--envelope-body)' }}
            >
              {/* Envelope flap SVG triangle */}
              <svg
                viewBox="0 0 440 165"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-x-0 top-0 w-full h-[62%] transition-transform duration-500 group-hover:-translate-y-1"
              >
                <path
                  d="M0 0 L440 0 L220 156 Z"
                  fill="var(--envelope-flap)"
                  stroke="var(--gold)"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
              </svg>

              {/* Subtle bottom fold lines */}
              <svg
                viewBox="0 0 440 275"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <path d="M0 275 L220 140 L440 275" fill="none" stroke="var(--gold)" strokeOpacity="0.18" strokeWidth="1" />
              </svg>

              {/* Wax Seal Button Centerpiece */}
              <div className="relative z-10 flex flex-col items-center justify-center h-full pt-5">
                <div className="w-16 h-16 rounded-full bg-[var(--accent)] text-white shadow-[0_10px_28px_-6px_var(--accent-glow)] border-2 border-[var(--gold)]/70 ring-1 ring-white/25 ring-inset flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Heart className="w-7 h-7 fill-current" />
                </div>
                <span className="mt-5 font-display italic text-xl text-[var(--ink-primary)]">
                  For {herName}
                </span>
              </div>
            </button>
          </div>
        ) : (
          <div
            className="mx-auto max-w-2xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--gold)]/35 shadow-[0_24px_70px_-28px_var(--envelope-shadow)] px-7 py-10 sm:px-14 sm:py-14 text-left"
            style={{
              animation: 'letterUnfold 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div className="flex items-center justify-between pb-6 mb-8 border-b border-[var(--border-hairline)]">
              <span className="font-display italic text-2xl text-[var(--accent)]">
                For {herName}
              </span>
              <Heart className="w-4 h-4 text-[var(--gold)] fill-current" aria-hidden="true" />
            </div>

            <div className="space-y-5 text-[17px] sm:text-[19px] leading-[1.85] text-[var(--ink-primary)] font-display">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-10 pt-6 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="min-h-[44px] px-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:bg-[var(--accent)] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloading ? 'Preparing card...' : 'Download Keepsake Card'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-expanded={true}
                className="min-h-[44px] px-5 rounded-full text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-canvas-alt)] transition-colors cursor-pointer"
              >
                Fold Envelope
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes letterUnfold {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </RevealSection>
  );
}
