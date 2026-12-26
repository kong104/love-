import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  LogIn,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { GiftData, SavedGiftLinkSummary } from '../types/gift';
import {
  deleteGiftFromCloud,
  isFirebaseConfigured,
  listMyGiftsFromCloud,
  saveGiftToCloud,
  signInAdminWithGoogle,
  signOutAdminGoogle,
} from '../config/firebaseConfig';
import {
  buildWhatsAppShareUrl,
  formatDisplayDate,
  generateGiftId,
} from '../utils/giftLogic';

interface AdminShortLinksSectionProps {
  draft: GiftData;
  activeGiftId: string;
  onActiveGiftIdChange: (id: string) => void;
  onLoadSavedGift: (summary: SavedGiftLinkSummary) => void;
  firebaseUser: User | null;
  onNotify: (msg: string) => void;
}

export function AdminShortLinksSection({
  draft,
  activeGiftId,
  onActiveGiftIdChange,
  onLoadSavedGift,
  firebaseUser,
  onNotify,
}: AdminShortLinksSectionProps) {
  const configured = isFirebaseConfigured();
  const [savedLinks, setSavedLinks] = useState<SavedGiftLinkSummary[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const activeUrl = activeGiftId ? `${origin}/?for=${activeGiftId}` : '';

  const refreshLinks = async () => {
    if (!configured || !firebaseUser) {
      setSavedLinks([]);
      return;
    }
    setLoadingLinks(true);
    setCloudError('');
    try {
      const list = await listMyGiftsFromCloud();
      setSavedLinks(list);
    } catch (err) {
      setCloudError(err instanceof Error ? 'Could not load saved links right now.' : 'Error loading links.');
    } finally {
      setLoadingLinks(false);
    }
  };

  useEffect(() => {
    void refreshLinks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser?.uid, configured]);

  useEffect(() => {
    if (!activeUrl) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(activeUrl, {
      width: 320,
      margin: 2,
      color: {
        dark: '#2b1b22',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [activeUrl]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setCloudError('');
    try {
      await signInAdminWithGoogle();
      onNotify('Connected Google account for online short links.');
    } catch (err) {
      setCloudError(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Sign-in was canceled.'
          : 'Could not sign in with Google. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSaveAndGenerate = async (forceNewId = false) => {
    if (!configured) {
      onNotify('Connect Firebase to get short links');
      return;
    }
    if (!firebaseUser) {
      setCloudError('Please sign in with Google first to save your online short link.');
      return;
    }
    setSavingCloud(true);
    setCloudError('');
    try {
      const targetId = !forceNewId && activeGiftId ? activeGiftId : generateGiftId(draft.herName);
      await saveGiftToCloud(targetId, draft);
      onActiveGiftIdChange(targetId);
      await refreshLinks();
      onNotify(
        forceNewId || !activeGiftId
          ? `Short link ready: /?for=${targetId}`
          : `Updated live link: /?for=${targetId}`
      );
    } catch {
      setCloudError('Failed to save to Firebase. Check your connection and try again.');
    } finally {
      setSavingCloud(false);
    }
  };

  const handleCopy = async (id: string) => {
    const url = `${origin}/?for=${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      onNotify('Gift link copied!');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onNotify('Copy failed — please select and copy the link manually.');
    }
  };

  const handleDelete = async (id: string) => {
    setCloudError('');
    try {
      await deleteGiftFromCloud(id);
      if (activeGiftId === id) {
        onActiveGiftIdChange('');
      }
      await refreshLinks();
      onNotify(`Deleted link /?for=${id}`);
    } catch {
      setCloudError('Could not delete this gift link.');
    }
  };

  if (!configured) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900">
        <p className="text-sm font-medium">Connect Firebase to get short links</p>
        <p className="mt-1 text-xs leading-relaxed">
          Your changes are currently saved locally on this device. Paste your Firebase keys into{' '}
          <code className="font-mono">FIREBASE_CONFIG</code> inside{' '}
          <code className="font-mono">src/config/firebaseConfig.ts</code> to unlock online short
          links and WhatsApp sharing across phones.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Google Account Connection Status */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            {firebaseUser ? 'Online sync connected' : 'Sign in to sync links online'}
          </p>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            {firebaseUser
              ? `Signed in as ${firebaseUser.email || 'your account'}`
              : 'Your girlfriend does not need to sign in to open her gift link.'}
          </p>
        </div>

        {firebaseUser ? (
          <button
            type="button"
            onClick={() => void signOutAdminGoogle()}
            className="min-h-[40px] px-4 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={signingIn}
            className="min-h-[42px] px-4 rounded-full bg-[var(--ink-primary)] text-white text-xs font-medium hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{signingIn ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>
        )}
      </div>

      {cloudError && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
          {cloudError}
        </p>
      )}

      {/* Primary Action Button */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => void handleSaveAndGenerate(false)}
          disabled={savingCloud}
          className="flex-1 min-h-[52px] px-6 rounded-full bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <Heart className="w-4 h-4 fill-current" />
          <span>
            {savingCloud
              ? 'Saving online...'
              : activeGiftId
                ? `Save & Update Link (/${activeGiftId}) 💌`
                : 'Save & Generate Short Link 💌'}
          </span>
        </button>

        {activeGiftId && (
          <button
            type="button"
            onClick={() => void handleSaveAndGenerate(true)}
            disabled={savingCloud}
            className="min-h-[52px] px-5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] text-xs font-medium hover:border-[var(--accent)] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Link ID</span>
          </button>
        )}
      </div>

      {/* Active Generated Short Link + Share + QR */}
      {activeGiftId && (
        <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-canvas-alt)]/55 p-5 space-y-4">
          <div>
            <p className="text-xs text-[var(--ink-muted)] mb-1">Your shareable short link</p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                aria-label="Generated gift link URL"
                value={activeUrl}
                className="flex-1 h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm text-[var(--ink-primary)] font-mono"
              />
              <button
                type="button"
                onClick={() => void handleCopy(activeGiftId)}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--accent-hover)] cursor-pointer shrink-0"
              >
                {copiedId === activeGiftId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === activeGiftId ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pt-2">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`QR code for ${activeUrl}`}
                className="w-28 h-28 rounded-xl border border-[var(--border-hairline)] bg-white p-1.5 shrink-0"
              />
            )}

            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full">
              <a
                href={buildWhatsAppShareUrl(draft.herName, activeUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 rounded-full bg-[#1f7a4c] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-95 transition-opacity"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Share to WhatsApp</span>
              </a>

              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`gift-${activeGiftId}-qr.png`}
                  className="min-h-[44px] px-5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[var(--accent)]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download QR Code</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* List of Saved Gift Links */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Saved Gift Links</h3>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {savedLinks.length} {savedLinks.length === 1 ? 'link' : 'links'}
          </span>
        </div>

        {loadingLinks ? (
          <p className="text-xs text-[var(--ink-muted)] py-4">Loading your saved links...</p>
        ) : !firebaseUser ? (
          <p className="text-xs text-[var(--ink-muted)] py-3">
            Sign in with Google above to view and manage your saved online gift links.
          </p>
        ) : savedLinks.length === 0 ? (
          <p className="text-xs text-[var(--ink-muted)] py-3">
            No online links saved yet. Tap &ldquo;Save &amp; Generate Short Link&rdquo; above to create your first link.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-2xl bg-[var(--bg-surface)] overflow-hidden">
            {savedLinks.map((item) => (
              <li
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onLoadSavedGift(item)}
                    className="text-left group cursor-pointer"
                  >
                    <p className="text-sm font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                      {item.herName}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                      ?for={item.id} · {formatDisplayDate(item.birthdayDate)}
                    </p>
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadSavedGift(item)}
                    className="min-h-[38px] px-3 rounded-full border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id)}
                    aria-label={`Copy link for ${item.herName}`}
                    className="min-h-[38px] px-3 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium inline-flex items-center gap-1 hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                  >
                    {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    aria-label={`Delete link ${item.id}`}
                    className="min-h-[38px] min-w-[38px] rounded-full text-[var(--ink-muted)] hover:text-red-700 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
