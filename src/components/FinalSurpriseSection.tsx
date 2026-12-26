import React, { useRef, useState } from 'react';
import { Check, Heart, Send } from 'lucide-react';
import { computeDodgePosition, interpolateGiftText } from '../utils/giftLogic';
import { RevealSection } from './RevealSection';

interface FinalSurpriseSectionProps {
  herName: string;
  myName: string;
  finalQuestionText: string;
  allowReplyNote: boolean;
  onHeartBurst: (x: number, y: number, count?: number) => void;
  onYesConfirmed?: () => void;
  onSubmitNote?: (note: string) => Promise<boolean>;
}

export function FinalSurpriseSection({
  herName,
  myName,
  finalQuestionText,
  allowReplyNote,
  onHeartBurst,
  onYesConfirmed,
  onSubmitNote,
}: FinalSurpriseSectionProps) {
  const [saidYes, setSaidYes] = useState(false);
  const [noPos, setNoPos] = useState<{ x: number; y: number } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [sendingNote, setSendingNote] = useState(false);
  const [noteSent, setNoteSent] = useState(false);
  const [noteError, setNoteError] = useState('');
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);

  const question = interpolateGiftText(finalQuestionText, herName, myName);

  const dodgeNoButton = () => {
    const arena = arenaRef.current;
    const btn = noBtnRef.current;
    if (!arena || !btn) return;
    const arenaRect = arena.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();

    const currentX = noPos?.x ?? btnRect.left - arenaRect.left;
    const currentY = noPos?.y ?? btnRect.top - arenaRect.top;

    const next = computeDodgePosition(
      arenaRect.width,
      arenaRect.height,
      btnRect.width,
      btnRect.height,
      currentX,
      currentY
    );
    setNoPos(next);
  };

  const handleYesClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    setSaidYes(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    onHeartBurst(cx, cy, 42);
    window.setTimeout(() => onHeartBurst(cx - 120, cy - 30, 22), 280);
    window.setTimeout(() => onHeartBurst(cx + 120, cy - 30, 22), 520);
    onYesConfirmed?.();
  };

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed || !onSubmitNote || sendingNote) return;
    setSendingNote(true);
    setNoteError('');
    const ok = await onSubmitNote(trimmed);
    setSendingNote(false);
    if (ok) {
      setNoteSent(true);
      setNoteText('');
    } else {
      setNoteError('Could not send your note right now. Try again in a moment.');
    }
  };

  return (
    <RevealSection id="surprise" className="py-24 sm:py-32 px-5 sm:px-8 border-t border-[var(--border-hairline)]">
      <div className="max-w-3xl mx-auto text-center">
        <p className="text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-4">
          One Last Question
        </p>

        <h2
          className="font-display font-medium text-[var(--ink-primary)] tracking-tight leading-tight mb-10"
          style={{ fontSize: 'clamp(2.4rem, 5vw, 4rem)', textWrap: 'balance' }}
        >
          {question}
        </h2>

        {saidYes ? (
          <div
            className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-accent)] shadow-[0_20px_60px_-24px_var(--accent-glow)] px-7 py-12 sm:px-12 sm:py-14 space-y-5"
            style={{ animation: 'yesCelebration 0.55s cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <div className="mx-auto w-14 h-14 rounded-full bg-[var(--accent)] text-white flex items-center justify-center animate-heart-beat">
              <Heart className="w-7 h-7 fill-current" />
            </div>
            <h3 className="font-display italic text-3xl sm:text-4xl text-[var(--accent)]">
              You just made me the happiest man alive!
            </h3>
            <p className="text-sm sm:text-base text-[var(--ink-secondary)]">
              Thank you for saying yes, {herName}. Always yours, {myName}.
            </p>

            {allowReplyNote && onSubmitNote && (
              <div className="pt-6 mt-6 border-t border-[var(--border-hairline)] max-w-md mx-auto">
                {noteSent ? (
                  <p className="inline-flex items-center gap-2 text-sm text-[var(--accent)] font-medium">
                    <Check className="w-4 h-4" />
                    <span>Your sweet note was delivered to {myName}.</span>
                  </p>
                ) : (
                  <form onSubmit={(e) => void handleSendNote(e)} className="space-y-3 text-left">
                    <label
                      htmlFor="recipient-reply-note"
                      className="block text-xs font-medium text-[var(--ink-secondary)] text-center"
                    >
                      Write a short note back to {myName}
                    </label>
                    <textarea
                      id="recipient-reply-note"
                      rows={3}
                      maxLength={500}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Write whatever is on your heart..."
                      className="w-full p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)] leading-relaxed focus:border-[var(--accent)] focus:outline-none"
                    />
                    {noteError && (
                      <p role="alert" className="text-xs text-red-700 text-center">
                        {noteError}
                      </p>
                    )}
                    <div className="flex justify-center">
                      <button
                        type="submit"
                        disabled={sendingNote || !noteText.trim()}
                        className="min-h-[44px] px-6 rounded-full bg-[var(--accent)] text-white text-xs font-medium inline-flex items-center gap-2 hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{sendingNote ? 'Sending...' : 'Send Note'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        ) : (
          <div
            ref={arenaRef}
            data-testid="surprise-arena"
            className="relative min-h-[210px] sm:min-h-[190px] w-full max-w-lg mx-auto rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_14px_40px_-24px_var(--envelope-shadow)] p-8 flex items-center justify-center"
          >
            <div className="flex items-center justify-center gap-5 flex-wrap">
              <button
                type="button"
                onClick={handleYesClick}
                className="min-h-[52px] min-w-[136px] px-9 py-3.5 rounded-full bg-[var(--accent)] text-white text-sm font-semibold shadow-[0_12px_28px_-10px_var(--accent-glow)] hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>YES</span>
              </button>

              {noPos === null && (
                <button
                  ref={noBtnRef}
                  type="button"
                  onMouseEnter={dodgeNoButton}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    dodgeNoButton();
                  }}
                  onFocus={dodgeNoButton}
                  onClick={(e) => {
                    e.preventDefault();
                    dodgeNoButton();
                  }}
                  className="min-h-[52px] min-w-[116px] px-7 py-3.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] text-sm font-medium cursor-pointer"
                >
                  NO
                </button>
              )}
            </div>

            {noPos !== null && (
              <button
                ref={noBtnRef}
                type="button"
                onMouseEnter={dodgeNoButton}
                onPointerDown={(e) => {
                  e.preventDefault();
                  dodgeNoButton();
                }}
                onFocus={dodgeNoButton}
                onClick={(e) => {
                  e.preventDefault();
                  dodgeNoButton();
                }}
                style={{
                  position: 'absolute',
                  left: `${noPos.x}px`,
                  top: `${noPos.y}px`,
                  transition: 'left 0.22s cubic-bezier(0.16, 1, 0.3, 1), top 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="min-h-[48px] min-w-[108px] px-6 py-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] text-sm font-medium cursor-pointer"
              >
                NO
              </button>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes yesCelebration {
          from {
            opacity: 0;
            transform: scale(0.94);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </RevealSection>
  );
}
