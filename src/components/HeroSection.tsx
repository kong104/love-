import React, { useEffect, useState } from 'react';
import { Heart, ArrowDown } from 'lucide-react';

interface HeroSectionProps {
  herName: string;
  herNickname?: string;
  heroSubtitle: string;
  heroPhotoUrl: string;
  loveEmojisEnabled?: boolean;
  onOpenSurprise: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function HeroSection({
  herName,
  herNickname,
  heroSubtitle,
  heroPhotoUrl,
  loveEmojisEnabled = true,
  onOpenSurprise,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [heroPhotoUrl]);

  const showImage = Boolean(heroPhotoUrl) && !imgError;

  return (
    <section
      id="top"
      className="relative w-full overflow-hidden pt-10 pb-20 sm:pt-16 sm:pb-28 lg:pt-20 lg:pb-32"
      style={{
        background:
          'radial-gradient(ellipse 80% 65% at 50% 0%, color-mix(in srgb, var(--bg-canvas-alt) 72%, transparent) 0%, transparent 76%)',
      }}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Copy Column */}
          <div className="lg:col-span-7 text-center lg:text-left order-2 lg:order-1">
            <p className="text-xs tracking-[0.22em] uppercase text-[var(--gold)] font-medium mb-4">
              {herNickname ? `For ${herNickname}` : 'A Keepsake Made With Love'}
              {loveEmojisEnabled ? ' 💕' : ''}
            </p>

            <h1
              className="font-display font-medium text-[var(--ink-primary)] leading-[1.06] tracking-tight mb-5"
              style={{
                fontSize: 'clamp(2.75rem, 5.8vw, 4.75rem)',
                textWrap: 'balance',
              }}
            >
              For You,{' '}
              <span className="italic text-[var(--accent)]">{herName}</span>{' '}
              <span aria-hidden="true" className="inline-block align-middle text-[0.72em]">
                ❤️
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-xl mx-auto lg:mx-0 mb-9">
              {heroSubtitle || 'I made this website just for you'}
              {loveEmojisEnabled ? ' 🌹✨' : ''}
            </p>

            <div className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-4">
              <button
                type="button"
                onClick={onOpenSurprise}
                className="group min-h-[52px] px-8 py-3.5 rounded-full bg-[var(--accent)] text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 shadow-[0_12px_32px_-8px_var(--accent-glow)] hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Heart className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
                <span>Tap to Open Your Surprise</span>
              </button>

              <a
                href="#letter"
                className="min-h-[52px] px-5 py-3.5 rounded-full text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Read My Letter</span>
                <ArrowDown className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Portrait Frame Column */}
          <div className="lg:col-span-5 flex justify-center order-1 lg:order-2">
            <div className="relative animate-gentle-float w-[270px] sm:w-[320px] lg:w-[360px]">
              {/* Soft outer brushed gold halo ring */}
              <div
                className="absolute -inset-3 sm:-inset-4 rounded-t-[999px] rounded-b-[48px] border border-[var(--gold)]/45 pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-[40px] bg-[var(--bg-surface-soft)] shadow-[0_24px_60px_-24px_var(--envelope-shadow)] border border-[var(--border-hairline)]"
              >
                {showImage ? (
                  <img
                    src={heroPhotoUrl}
                    alt={`Portrait of ${herName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[var(--bg-surface-soft)] to-[var(--bg-canvas-alt)]">
                    <Heart className="w-14 h-14 text-[var(--accent)]/60 mb-4" strokeWidth={1.2} />
                    <span className="font-display italic text-3xl text-[var(--ink-primary)]">
                      {herName}
                    </span>
                    <span className="mt-2 text-xs text-[var(--ink-muted)]">
                      Add a portrait photo URL in Admin
                    </span>
                  </div>
                )}

                {/* Delicate bottom warmth scrim */}
                <div
                  className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              </div>
              {/* Subtle floating gold heart ornament anchored cleanly to corner */}
              <div
                className="absolute -bottom-3 -right-3 w-11 h-11 rounded-full bg-[var(--bg-surface)] border border-[var(--gold)]/40 shadow-md flex items-center justify-center text-[var(--accent)]"
                aria-hidden="true"
              >
                <Heart className="w-4 h-4 fill-current" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
