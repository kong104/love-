import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Lock } from 'lucide-react';
import { User } from 'firebase/auth';
import { GiftData } from './types/gift';
import { DEFAULT_GIFT_DATA } from './data/defaultGiftData';
import {
  fetchGiftById,
  recordGiftResponse,
  subscribeToAuth,
} from './config/firebaseConfig';
import {
  formatDisplayDate,
  getGiftIdFromSearch,
  interpolateGiftText,
  isValidGiftId,
} from './utils/giftLogic';
import {
  loadActiveGiftId,
  loadLocalGiftData,
  resetLocalGiftData,
  saveActiveGiftId,
  saveLocalGiftData,
} from './utils/storage';
import { pianoPlayer } from './utils/audio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingHearts, ConfettiTrigger } from './components/FloatingHearts';
import { SparkleCanvas } from './components/SparkleCanvas';
import { LoadingHearts } from './components/LoadingHearts';
import { IntroCurtain } from './components/IntroCurtain';
import { TopNav } from './components/TopNav';
import { HeroSection } from './components/HeroSection';
import { QualitiesSection } from './components/QualitiesSection';
import { GallerySection } from './components/GallerySection';
import { ReasonsSection } from './components/ReasonsSection';
import { TimelineSection } from './components/TimelineSection';
import { LoveLetterSection } from './components/LoveLetterSection';
import { DateVouchersSection } from './components/DateVouchersSection';
import { CountdownSection } from './components/CountdownSection';
import { FinalSurpriseSection } from './components/FinalSurpriseSection';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';

function RomanticGiftApp() {
  const [sharedGiftId] = useState<string | null>(() =>
    typeof window !== 'undefined' ? getGiftIdFromSearch(window.location.search) : null
  );
  const [skipCurtainParam] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('autostart') === '1'
      : false
  );
  const isSharedMode = Boolean(sharedGiftId);

  const [giftData, setGiftData] = useState<GiftData>(() =>
    isSharedMode ? DEFAULT_GIFT_DATA : loadLocalGiftData()
  );
  const [loadingRemote, setLoadingRemote] = useState<boolean>(isSharedMode);
  const [notFoundRemote, setNotFoundRemote] = useState<boolean>(false);
  const [curtainDismissed, setCurtainDismissed] = useState<boolean>(skipCurtainParam);

  const [musicPlaying, setMusicPlaying] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    isSharedMode ? false : loadLocalGiftData().darkMode
  );
  const [confetti, setConfetti] = useState<ConfettiTrigger | null>(null);
  const [toast, setToast] = useState<string>('');
  const visitLoggedRef = useRef(false);

  // Admin state (completely unavailable in ?for= mode)
  const [loginOpen, setLoginOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [activeGiftId, setActiveGiftId] = useState<string>(() => loadActiveGiftId());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  // Sync theme attribute, dark/light mode, and document title everywhere
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', giftData.theme);
    if (!notFoundRemote) {
      document.title = `For You, ${giftData.herName}`;
    } else {
      document.title = 'Gift Link Expired';
    }
  }, [giftData.herName, giftData.theme, notFoundRemote]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    setDarkMode(giftData.darkMode);
  }, [giftData.darkMode]);

  // Keep built-in piano player synchronized with the selected melody
  useEffect(() => {
    pianoPlayer.setMelody(giftData.musicMelody);
  }, [giftData.musicMelody]);

  // Subscribe to Firebase auth (for Admin short-link management)
  useEffect(() => {
    return subscribeToAuth((user) => setFirebaseUser(user));
  }, []);

  // Load remote gift from Firestore when opened with ?for=<id>
  useEffect(() => {
    if (!sharedGiftId) return;
    let cancelled = false;

    const load = async () => {
      setLoadingRemote(true);
      setNotFoundRemote(false);
      if (!isValidGiftId(sharedGiftId)) {
        if (!cancelled) {
          setNotFoundRemote(true);
          setLoadingRemote(false);
        }
        return;
      }

      try {
        const remote = await fetchGiftById(sharedGiftId);
        if (cancelled) return;
        if (!remote) {
          setNotFoundRemote(true);
        } else {
          setGiftData(remote);
          // Log visit once per browser session when tracking is enabled
          if (remote.trackResponses && !visitLoggedRef.current) {
            visitLoggedRef.current = true;
            const sessionKey = `gift_visited_${sharedGiftId}`;
            try {
              if (!window.sessionStorage.getItem(sessionKey)) {
                window.sessionStorage.setItem(sessionKey, '1');
                void recordGiftResponse(sharedGiftId, 'visit');
              }
            } catch {
              void recordGiftResponse(sharedGiftId, 'visit');
            }
          }
        }
      } catch {
        if (!cancelled) {
          setNotFoundRemote(true);
        }
      } finally {
        if (!cancelled) {
          setLoadingRemote(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [sharedGiftId]);

  useEffect(() => {
    return () => {
      pianoPlayer.stop();
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 2400);
  }, []);

  const triggerHeartBurst = useCallback((x: number, y: number, count = 28) => {
    setConfetti({ id: Date.now() + Math.random(), x, y, count });
  }, []);

  const handleCurtainOpen = (startMusic: boolean, x: number, y: number) => {
    triggerHeartBurst(x, y, 26);
    if (startMusic) {
      const started = pianoPlayer.start();
      setMusicPlaying(started);
    }
    window.setTimeout(() => {
      setCurtainDismissed(true);
    }, 420);
  };

  const handleOpenSurprise = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerHeartBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 34);
    const firstVisible =
      (giftData.visibleSections.qualities && 'qualities') ||
      (giftData.visibleSections.gallery && 'gallery') ||
      (giftData.visibleSections.reasons && 'reasons') ||
      (giftData.visibleSections.timeline && 'story') ||
      (giftData.visibleSections.loveLetter && 'letter') ||
      'surprise';
    window.setTimeout(() => {
      document.getElementById(firstVisible)?.scrollIntoView({ behavior: 'smooth' });
    }, 320);
  };

  const handleToggleMusic = () => {
    const next = pianoPlayer.toggle();
    setMusicPlaying(next);
  };

  const handleShareLink = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Link copied to clipboard');
    } catch {
      showToast('Ready to share from your browser address bar');
    }
  };

  const handleSaveLocal = (next: GiftData) => {
    setGiftData(next);
    saveLocalGiftData(next);
  };

  const handleActiveGiftIdChange = (id: string) => {
    setActiveGiftId(id);
    saveActiveGiftId(id);
  };

  const handleResetDefault = () => {
    const clean = resetLocalGiftData();
    setGiftData(clean);
    setActiveGiftId('');
  };

  const handleAdminIconClick = () => {
    if (adminUnlocked) {
      setAdminOpen(true);
    } else {
      setLoginOpen(true);
    }
  };

  const handleAdminLogout = () => {
    setAdminUnlocked(false);
    setAdminOpen(false);
  };

  const handleYesConfirmed = () => {
    if (sharedGiftId && giftData.trackResponses) {
      void recordGiftResponse(sharedGiftId, 'yes');
    }
  };

  const handleSubmitReplyNote = async (note: string): Promise<boolean> => {
    if (!sharedGiftId || !giftData.trackResponses) return false;
    return recordGiftResponse(sharedGiftId, 'note', note);
  };

  const handleClaimVoucher = async (
    voucherTitle: string,
    preferredDate: string,
    note: string
  ): Promise<boolean> => {
    if (!sharedGiftId || !giftData.trackResponses) return false;
    const summary = `${voucherTitle} — Preferred date: ${formatDisplayDate(preferredDate)}${
      note.trim() ? ` · ${note.trim()}` : ''
    }`;
    return recordGiftResponse(sharedGiftId, 'voucher', summary);
  };

  if (loadingRemote) {
    return <LoadingHearts label="Opening your gift..." />;
  }

  if (notFoundRemote) {
    return (
      <main className="min-h-screen w-full flex flex-col items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-6 text-center">
        <div className="max-w-md w-full p-10 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-sm space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium leading-snug">
            This gift link expired, ask him for a new one ❤️
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            The link you followed could not be found.
          </p>
        </div>
      </main>
    );
  }

  const showIntroCurtain = giftData.introCurtainEnabled && !curtainDismissed && !adminOpen && !loginOpen;
  const sections = giftData.visibleSections;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] relative selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
      <SparkleCanvas />
      <FloatingHearts confettiTrigger={confetti} loveEmojisEnabled={giftData.loveEmojisEnabled} />

      {showIntroCurtain && (
        <IntroCurtain
          herName={giftData.herName}
          myName={giftData.myName}
          onOpen={handleCurtainOpen}
        />
      )}

      <TopNav
        herName={giftData.herName}
        musicPlaying={musicPlaying}
        darkMode={darkMode}
        visibleSections={sections}
        onToggleMusic={handleToggleMusic}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onShare={handleShareLink}
      />

      <main className="relative z-10">
        <HeroSection
          herName={giftData.herName}
          herNickname={giftData.herNickname}
          heroSubtitle={interpolateGiftText(giftData.heroSubtitle, giftData.herName, giftData.myName)}
          heroPhotoUrl={giftData.heroPhotoUrl}
          loveEmojisEnabled={giftData.loveEmojisEnabled}
          onOpenSurprise={handleOpenSurprise}
        />

        {sections.qualities && (
          <QualitiesSection
            qualities={giftData.qualities}
            title={interpolateGiftText(giftData.sectionTitles.qualities, giftData.herName, giftData.myName)}
          />
        )}

        {sections.gallery && (
          <GallerySection
            photos={giftData.galleryPhotos}
            title={interpolateGiftText(giftData.sectionTitles.gallery, giftData.herName, giftData.myName)}
          />
        )}

        {sections.reasons && (
          <ReasonsSection
            reasons={giftData.reasons}
            title={interpolateGiftText(giftData.sectionTitles.reasons, giftData.herName, giftData.myName)}
            onHeartBurst={triggerHeartBurst}
          />
        )}

        {sections.timeline && (
          <TimelineSection
            events={giftData.timeline}
            title={interpolateGiftText(giftData.sectionTitles.timeline, giftData.herName, giftData.myName)}
          />
        )}

        {sections.loveLetter && (
          <LoveLetterSection
            herName={giftData.herName}
            myName={giftData.myName}
            loveLetterText={giftData.loveLetterText}
            theme={giftData.theme}
            title={interpolateGiftText(giftData.sectionTitles.loveLetter, giftData.herName, giftData.myName)}
          />
        )}

        {sections.vouchers && (
          <DateVouchersSection
            vouchers={giftData.vouchers}
            herName={giftData.herName}
            title={interpolateGiftText(giftData.sectionTitles.vouchers, giftData.herName, giftData.myName)}
            allowClaim={isSharedMode && giftData.trackResponses}
            onClaimVoucher={isSharedMode && giftData.trackResponses ? handleClaimVoucher : undefined}
          />
        )}

        {sections.countdown && (
          <CountdownSection
            herName={giftData.herName}
            birthdayDate={giftData.birthdayDate}
            title={interpolateGiftText(giftData.sectionTitles.countdown, giftData.herName, giftData.myName)}
          />
        )}

        {sections.finalSurprise && (
          <FinalSurpriseSection
            herName={giftData.herName}
            myName={giftData.myName}
            finalQuestionText={giftData.finalQuestionText}
            allowReplyNote={isSharedMode && giftData.trackResponses}
            onHeartBurst={triggerHeartBurst}
            onYesConfirmed={handleYesConfirmed}
            onSubmitNote={isSharedMode && giftData.trackResponses ? handleSubmitReplyNote : undefined}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-[var(--border-hairline)] py-10 px-6 text-center">
        <p className="font-display italic text-xl text-[var(--ink-secondary)]">
          {interpolateGiftText(giftData.footerText, giftData.herName, giftData.myName)}
        </p>
        <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
          From {giftData.myName}
        </p>
      </footer>

      {/* Visible Admin Panel Button — strictly hidden when opened via ?for= */}
      {!isSharedMode && (
        <button
          type="button"
          onClick={handleAdminIconClick}
          aria-label="Open admin login"
          title="Open Admin Panel"
          className="fixed bottom-4 right-4 z-40 min-h-[44px] px-4 rounded-full flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-accent)] text-[var(--ink-primary)] hover:bg-[var(--accent)] hover:text-white shadow-[0_8px_24px_-6px_var(--envelope-shadow)] text-xs font-medium transition-all cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Admin</span>
        </button>
      )}

      {/* Ephemeral feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[var(--ink-primary)] text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {!isSharedMode && (
        <>
          <AdminLoginModal
            isOpen={loginOpen}
            onClose={() => setLoginOpen(false)}
            onSuccess={() => {
              setLoginOpen(false);
              setAdminUnlocked(true);
              setAdminOpen(true);
            }}
          />

          <AdminPanel
            isOpen={adminOpen}
            data={giftData}
            activeGiftId={activeGiftId}
            firebaseUser={firebaseUser}
            onSaveLocal={handleSaveLocal}
            onActiveGiftIdChange={handleActiveGiftIdChange}
            onResetDefault={handleResetDefault}
            onLogout={handleAdminLogout}
            onClosePreview={() => setAdminOpen(false)}
            onPreviewDarkMode={(nextDark) => setDarkMode(nextDark)}
          />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RomanticGiftApp />
    </ErrorBoundary>
  );
}
