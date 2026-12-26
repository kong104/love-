import React, { useEffect, useState } from 'react';
import { calculateCountdown, formatDisplayDate } from '../utils/giftLogic';
import { RevealSection } from './RevealSection';

interface CountdownSectionProps {
  herName: string;
  birthdayDate: string;
  title?: string;
}

export function CountdownSection({ herName, birthdayDate, title }: CountdownSectionProps) {
  const [countdown, setCountdown] = useState(() => calculateCountdown(birthdayDate));

  useEffect(() => {
    setCountdown(calculateCountdown(birthdayDate));
    const timer = window.setInterval(() => {
      setCountdown(calculateCountdown(birthdayDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [birthdayDate]);

  const units = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Minutes', value: countdown.minutes },
    { label: 'Seconds', value: countdown.seconds },
  ];

  return (
    <RevealSection
      id="countdown"
      className="py-20 sm:py-28 px-5 sm:px-8 bg-[var(--bg-canvas-alt)]/55 border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
          {formatDisplayDate(birthdayDate)}
        </p>
        <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight mb-12">
          {title || (
            <>
              Counting down to your special day,{' '}
              <span className="italic text-[var(--accent)]">{herName}</span>
            </>
          )}
        </h2>

        {countdown.isToday ? (
          <div className="p-10 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-accent)]">
            <p className="font-display italic text-4xl text-[var(--accent)]">
              Happy Birthday, {herName} ❤️
            </p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Today is all about celebrating the wonderful person you are.
            </p>
          </div>
        ) : countdown.isPast ? (
          <div className="p-10 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <p className="font-display italic text-3xl text-[var(--ink-primary)]">
              Every day after {formatDisplayDate(birthdayDate)} is still worth celebrating with you.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_12px_30px_-22px_var(--envelope-shadow)] py-8 px-4"
              >
                <div className="font-display text-5xl sm:text-6xl font-medium text-[var(--ink-primary)] tabular-nums leading-none">
                  {String(unit.value).padStart(2, '0')}
                </div>
                <div className="mt-3 text-xs tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </RevealSection>
  );
}
