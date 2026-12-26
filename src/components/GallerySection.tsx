import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { GalleryPhoto } from '../types/gift';
import { RevealSection } from './RevealSection';

interface GallerySectionProps {
  photos: GalleryPhoto[];
  title?: string;
}

function GalleryImage({ photo }: { photo: GalleryPhoto }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo.url]);

  if (failed || !photo.url) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[var(--bg-surface-soft)] to-[var(--bg-canvas-alt)]">
        <Heart className="w-8 h-8 text-[var(--accent)]/50 mb-2" strokeWidth={1.3} />
        <span className="font-display italic text-lg text-[var(--ink-secondary)]">
          {photo.caption || 'Saved Moment'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={photo.url}
      alt={photo.caption || 'Memory photo'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      loading="lazy"
    />
  );
}

export function GallerySection({ photos, title = 'Our Photo Gallery' }: GallerySectionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, photos.length]);

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <RevealSection
      id="gallery"
      className="py-20 sm:py-28 px-5 sm:px-8 bg-[var(--bg-canvas-alt)]/55 border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
            Captured Moments
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight mb-3">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[var(--ink-muted)]">
            Tap any photograph to open it full screen.
          </p>
        </div>

        {photos.length === 0 ? (
          <div className="max-w-md mx-auto text-center p-10 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <Heart className="w-8 h-8 text-[var(--accent)]/60 mx-auto mb-3" strokeWidth={1.4} />
            <p className="text-sm text-[var(--ink-secondary)]">
              No photos added yet. Open Admin to add your favorite photo links.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-6 ${
              photos.length === 1
                ? 'grid-cols-1 max-w-xl mx-auto'
                : photos.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2 max-w-4xl mx-auto'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {photos.map((photo, index) => (
              <figure key={photo.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Open photo ${index + 1}: ${photo.caption || 'Memory'}`}
                  className="w-full aspect-[4/5] rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_12px_32px_-20px_var(--envelope-shadow)] cursor-pointer text-left"
                >
                  <GalleryImage photo={photo} />
                </button>
                <figcaption className="mt-3.5 px-1 flex items-baseline justify-between gap-3">
                  <span className="font-display italic text-lg text-[var(--ink-primary)] leading-snug">
                    {photo.caption || 'A favorite moment'}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)] tabular-nums shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Full-screen Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.caption || 'Full screen photo view'}
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close photo viewer"
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/12 text-white hover:bg-white/22 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative max-w-4xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full max-h-[76vh] flex items-center justify-center">
              <img
                src={activePhoto.url}
                alt={activePhoto.caption || 'Full screen memory'}
                referrerPolicy="no-referrer"
                className="max-h-[76vh] max-w-full rounded-xl object-contain shadow-2xl"
              />
            </div>

            <div className="mt-5 text-center max-w-xl px-4">
              <p className="font-display italic text-2xl text-white leading-snug">
                {activePhoto.caption}
              </p>
              <p className="mt-1.5 text-xs text-white/65 tabular-nums">
                {activeIndex + 1} / {photos.length}
              </p>
            </div>

            {photos.length > 1 && (
              <div className="mt-5 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex - 1 + photos.length) % photos.length)}
                  aria-label="Previous photo"
                  className="min-h-[44px] px-4 rounded-full bg-white/12 text-white hover:bg-white/24 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex + 1) % photos.length)}
                  aria-label="Next photo"
                  className="min-h-[44px] px-4 rounded-full bg-white/12 text-white hover:bg-white/24 flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </RevealSection>
  );
}
