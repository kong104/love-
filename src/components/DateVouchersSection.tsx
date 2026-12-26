import React, { useEffect, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Gift, Heart, MessageCircle, X } from 'lucide-react';
import { DateVoucher } from '../types/gift';
import { buildVoucherClaimWhatsAppUrl, formatDisplayDate } from '../utils/giftLogic';
import { RevealSection } from './RevealSection';

interface DateVouchersSectionProps {
  vouchers: DateVoucher[];
  herName: string;
  title?: string;
  allowClaim?: boolean;
  onClaimVoucher?: (voucherTitle: string, preferredDate: string, note: string) => Promise<boolean>;
}

interface ClaimState {
  preferredDate: string;
  note: string;
  savedOnline: boolean;
}

function getDefaultPreferredDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function ScratchVoucherCard({
  voucher,
  index,
  claimed,
  onOpenClaim,
}: {
  voucher: DateVoucher;
  index: number;
  claimed?: ClaimState;
  onOpenClaim: (voucher: DateVoucher) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const strokesRef = useRef(0);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 320;
    const height = 248;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Brushed champagne-gold foil gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#d8bd87');
    grad.addColorStop(0.35, '#ecd9b1');
    grad.addColorStop(0.65, '#c9a663');
    grad.addColorStop(1, '#dfc693');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Delicate foil grain shimmer lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    for (let y = 12; y < height; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y - 6);
      ctx.stroke();
    }

    // Center prompt label
    ctx.fillStyle = '#5c4119';
    ctx.font = '500 13px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`VOUCHER 0${index + 1}`, width / 2, height / 2 - 12);

    ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Scratch to reveal', width / 2, height / 2 + 20);
  }, [index, revealed]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = 320 / rect.width;
    const scaleY = 248 / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current >= 16 && strokesRef.current % 4 === 0) {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let total = 0;
      for (let i = 3; i < pixels.length; i += 64) {
        total += 1;
        if (pixels[i] < 120) cleared += 1;
      }
      if (total > 0 && cleared / total > 0.36) {
        setRevealed(true);
      }
    }
  };

  return (
    <div className="relative rounded-3xl overflow-hidden border border-[var(--gold)]/35 bg-[var(--bg-surface)] shadow-[0_14px_38px_-22px_var(--envelope-shadow)] min-h-[248px] flex flex-col">
      {/* Underlying Prize Content */}
      <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <Heart className="w-5 h-5 text-[var(--accent)] fill-current mb-2" aria-hidden="true" />
        <p className="text-xs tracking-[0.18em] uppercase text-[var(--gold)] mb-1">
          Voucher {String(index + 1).padStart(2, '0')}
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-medium text-[var(--ink-primary)] mb-1.5 leading-tight">
          {voucher.title}
        </h3>
        <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed max-w-[240px] mb-4">
          {voucher.description}
        </p>

        {claimed ? (
          <div className="inline-flex flex-col items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Claimed for {formatDisplayDate(claimed.preferredDate)}</span>
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenClaim(voucher)}
            className="min-h-[40px] px-4 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Claim This Date</span>
          </button>
        )}
      </div>

      {/* Scratch Foil Overlay */}
      {!revealed && (
        <canvas
          ref={canvasRef}
          aria-label={`Scratch off foil for voucher ${index + 1}`}
          onPointerDown={(e) => {
            scratchingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!scratchingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            scratchingRef.current = false;
          }}
          onPointerCancel={() => {
            scratchingRef.current = false;
          }}
          className="absolute inset-0 w-full h-full cursor-crosshair touch-none transition-opacity duration-500"
        />
      )}

      {/* Accessible instant-reveal button */}
      {!revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          aria-label={`Reveal voucher ${index + 1}`}
          className="absolute bottom-2.5 right-2.5 z-10 min-h-[36px] px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-medium text-[#5c4119] hover:bg-white shadow-sm cursor-pointer transition-colors"
        >
          Tap to Reveal
        </button>
      )}
    </div>
  );
}

export function DateVouchersSection({
  vouchers,
  herName,
  title,
  allowClaim = false,
  onClaimVoucher,
}: DateVouchersSectionProps) {
  const [selectedVoucher, setSelectedVoucher] = useState<DateVoucher | null>(null);
  const [preferredDate, setPreferredDate] = useState<string>(getDefaultPreferredDate);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [claims, setClaims] = useState<Record<string, ClaimState>>({});
  const [justClaimedVoucher, setJustClaimedVoucher] = useState<DateVoucher | null>(null);

  if (!vouchers || vouchers.length === 0) return null;

  const openClaimModal = (voucher: DateVoucher) => {
    setSelectedVoucher(voucher);
    setJustClaimedVoucher(null);
    setPreferredDate(getDefaultPreferredDate());
    setNote('');
    setErrorMsg('');
  };

  const closeModal = () => {
    setSelectedVoucher(null);
    setJustClaimedVoucher(null);
    setErrorMsg('');
  };

  const handleConfirmClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVoucher) return;
    if (!preferredDate) {
      setErrorMsg('Please pick a preferred date.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      let savedOnline = false;
      if (allowClaim && onClaimVoucher) {
        savedOnline = await onClaimVoucher(selectedVoucher.title, preferredDate, note.trim());
      }
      setClaims((prev) => ({
        ...prev,
        [selectedVoucher.id]: {
          preferredDate,
          note: note.trim(),
          savedOnline,
        },
      }));
      setJustClaimedVoucher(selectedVoucher);
    } finally {
      setSubmitting(false);
    }
  };

  const claimedInfo = justClaimedVoucher ? claims[justClaimedVoucher.id] : undefined;

  return (
    <RevealSection
      id="vouchers"
      className="py-20 sm:py-28 px-5 sm:px-8 border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 text-xs tracking-[0.2em] uppercase text-[var(--gold)] font-medium mb-3">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Redeemable Anytime</span>
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-medium text-[var(--ink-primary)] tracking-tight mb-3">
            {title || `Date Vouchers for ${herName}`}
          </h2>
          <p className="text-sm sm:text-base text-[var(--ink-muted)]">
            Scratch the gold foil to unlock your date nights, then pick a day to claim it.
          </p>
        </div>

        <div
          className={`grid gap-6 ${
            vouchers.length === 1
              ? 'grid-cols-1 max-w-sm mx-auto'
              : vouchers.length === 2
                ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
                : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {vouchers.map((voucher, index) => (
            <ScratchVoucherCard
              key={voucher.id}
              voucher={voucher}
              index={index}
              claimed={claims[voucher.id]}
              onOpenClaim={openClaimModal}
            />
          ))}
        </div>
      </div>

      {/* Voucher Claim Modal */}
      {selectedVoucher && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-voucher-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--gold)]/35 shadow-2xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[var(--gold)] font-medium mb-1">
                  Claim Date Voucher
                </p>
                <h3
                  id="claim-voucher-title"
                  className="font-display text-3xl font-medium text-[var(--ink-primary)] leading-tight"
                >
                  {selectedVoucher.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close voucher claim dialog"
                className="min-h-[40px] min-w-[40px] rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-canvas-alt)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {justClaimedVoucher && claimedInfo ? (
              <div className="space-y-5 text-center py-2">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-display italic text-2xl text-[var(--ink-primary)] mb-1">
                    It&apos;s a date, {herName}!
                  </p>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    Reserved for <strong>{formatDisplayDate(claimedInfo.preferredDate)}</strong>
                    {claimedInfo.savedOnline ? ' and saved in your gift log.' : '.'}
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  <a
                    href={buildVoucherClaimWhatsAppUrl(
                      herName,
                      justClaimedVoucher.title,
                      claimedInfo.preferredDate,
                      claimedInfo.note
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-5 rounded-full bg-[#25D366] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send Claim on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="min-h-[44px] px-5 rounded-full text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas-alt)] transition-colors cursor-pointer"
                  >
                    Back to Your Gift
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleConfirmClaim(e)} className="space-y-4">
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {selectedVoucher.description}
                </p>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Preferred date
                  </span>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Short note (optional)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={220}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Time, outfit vibe, or favorite place..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)] resize-y"
                  />
                </label>

                {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] px-5 rounded-full bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Claiming...' : 'Send Claim'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </RevealSection>
  );
}
