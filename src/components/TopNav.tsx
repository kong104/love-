import React, { useState } from 'react';
import { Volume2, VolumeX, Share2, Check, Moon, Sun } from 'lucide-react';
import { VisibleSections } from '../types/gift';

interface TopNavProps {
  herName: string;
  musicPlaying: boolean;
  darkMode: boolean;
  visibleSections: VisibleSections;
  onToggleMusic: () => void;
  onToggleDarkMode: () => void;
  onShare: () => Promise<void>;
}

export function TopNav({
  herName,
  musicPlaying,
  darkMode,
  visibleSections,
  onToggleMusic,
  onToggleDarkMode,
  onShare,
}: TopNavProps) {
  const [copied, setCopied] = useState(false);

  const handleShareClick = async () => {
    await onShare();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const navItems = [
    { href: '#qualities', label: 'Qualities', show: visibleSections.qualities },
    { href: '#gallery', label: 'Gallery', show: visibleSections.gallery },
    { href: '#reasons', label: 'Reasons', show: visibleSections.reasons },
    { href: '#story', label: 'Story', show: visibleSections.timeline },
    { href: '#letter', label: 'Letter', show: visibleSections.loveLetter },
  ].filter((item) => item.show);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[var(--bg-canvas)]/88 border-b border-[var(--border-hairline)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0 truncate max-w-[165px] sm:max-w-[220px]"
        >
          For {herName}
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Gift sections"
          className="hidden md:flex items-center gap-7 text-sm text-[var(--ink-secondary)]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Dark mode, music toggle & share link action */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to romantic dark mode'}
            aria-pressed={darkMode}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors shrink-0 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[var(--gold)]" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Mute romantic piano music' : 'Play romantic piano music'}
            aria-pressed={musicPlaying}
            className="min-h-[40px] min-w-[40px] px-2 rounded-full flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {musicPlaying ? <Volume2 className="w-4 h-4 text-[var(--accent)]" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{musicPlaying ? 'Music On' : 'Music'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            aria-label="Copy gift link to share"
            className="min-h-[40px] px-3.5 rounded-full bg-[var(--accent)] text-white text-xs font-medium flex items-center gap-1.5 hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
