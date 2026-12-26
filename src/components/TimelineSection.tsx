import React from 'react';
import { TimelineEvent } from '../types/gift';
import { RevealSection } from './RevealSection';

interface TimelineSectionProps {
  events: TimelineEvent[];
  title?: string;
}

export function TimelineSection({ events, title = 'Our Story' }: TimelineSectionProps) {
  return (
    <RevealSection
      id="story"
      className="py-20 sm:py-28 px-5 sm:px-8 bg-[var(--bg-canvas-alt)]/55 border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-4xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
            How It Began
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight">
            {title}
          </h2>
        </div>

        <ol className="relative space-y-10 sm:space-y-12">
          {/* Center hairline on desktop, left hairline on mobile */}
          <div
            className="absolute top-3 bottom-3 left-3 sm:left-1/2 sm:-translate-x-px w-px bg-[var(--gold)]/35"
            aria-hidden="true"
          />

          {events.map((event, index) => {
            const isLeft = index % 2 === 0;
            return (
              <li
                key={event.id}
                className="relative grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-12 items-start pl-10 sm:pl-0"
              >
                {/* Node marker */}
                <span
                  className="absolute left-[7px] sm:left-1/2 top-2.5 sm:-translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg-canvas-alt)]"
                  aria-hidden="true"
                />

                <div
                  className={`${
                    isLeft
                      ? 'sm:text-right sm:pr-2'
                      : 'sm:col-start-2 sm:text-left sm:pl-2'
                  }`}
                >
                  <p className="text-xs tracking-[0.18em] uppercase text-[var(--gold)] font-medium mb-1.5">
                    {event.date}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-medium text-[var(--ink-primary)] mb-2">
                    {event.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
                    {event.text}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </RevealSection>
  );
}
