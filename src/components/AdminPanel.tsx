import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Download,
  ExternalLink,
  Eye,
  Heart,
  ImagePlus,
  KeyRound,
  LogOut,
  Moon,
  Music2,
  Plus,
  RotateCcw,
  Save,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  GiftData,
  GiftTheme,
  PianoMelody,
  SavedGiftLinkSummary,
  SectionTitles,
  VisibleSections,
} from '../types/gift';
import {
  moveArrayItem,
  parseGiftBackupJson,
  parseReasonsLines,
  sanitizeGiftData,
} from '../utils/giftLogic';
import { MELODY_OPTIONS, pianoPlayer } from '../utils/audio';
import { compressImageFileToDataUrl, formatPhotoSizeKb } from '../utils/imageUpload';
import { updateAdminPassword } from '../utils/adminAuth';
import { AdminShortLinksSection } from './AdminShortLinksSection';
import { AdminRepliesTab } from './AdminRepliesTab';
import { ImagePreviewBadge } from './ImagePreviewBadge';

type AdminTab = 'basics' | 'photos' | 'content' | 'links' | 'replies';

interface AdminPanelProps {
  isOpen: boolean;
  data: GiftData;
  activeGiftId: string;
  firebaseUser: User | null;
  onSaveLocal: (next: GiftData) => void;
  onActiveGiftIdChange: (id: string) => void;
  onResetDefault: () => void;
  onLogout: () => void;
  onClosePreview: () => void;
  onPreviewDarkMode?: (nextDark: boolean) => void;
}

const THEME_OPTIONS: { id: GiftTheme; label: string; swatch: string }[] = [
  { id: 'pink', label: 'Pink', swatch: '#b8325c' },
  { id: 'purple', label: 'Purple', swatch: '#6c3fa0' },
  { id: 'red', label: 'Red', swatch: '#9e2133' },
  { id: 'blue', label: 'Blue', swatch: '#2c5f99' },
];

const SECTION_LABELS: { key: keyof VisibleSections; label: string }[] = [
  { key: 'qualities', label: 'Her Qualities' },
  { key: 'gallery', label: 'Photo Gallery' },
  { key: 'reasons', label: 'Reasons Why I Like You' },
  { key: 'timeline', label: 'Our Story Timeline' },
  { key: 'loveLetter', label: 'Love Letter' },
  { key: 'vouchers', label: 'Date Vouchers' },
  { key: 'countdown', label: 'Birthday Countdown' },
  { key: 'finalSurprise', label: 'Final Question' },
];
const SECTION_TITLE_FIELDS: { key: keyof SectionTitles; label: string }[] = [
  { key: 'qualities', label: 'Qualities Section Title' },
  { key: 'gallery', label: 'Gallery Section Title' },
  { key: 'reasons', label: 'Reasons Section Title' },
  { key: 'timeline', label: 'Timeline Section Title' },
  { key: 'loveLetter', label: 'Love Letter Section Title' },
  { key: 'vouchers', label: 'Date Vouchers Title' },
  { key: 'countdown', label: 'Countdown Section Title' },
];
export function AdminPanel({
  isOpen,
  data,
  activeGiftId,
  firebaseUser,
  onSaveLocal,
  onActiveGiftIdChange,
  onResetDefault,
  onLogout,
  onClosePreview,
  onPreviewDarkMode,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('basics');
  const [draft, setDraft] = useState<GiftData>(data);
  const [reasonsText, setReasonsText] = useState(data.reasons.join('\n'));
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [notice, setNotice] = useState('');

  // Change Admin Password form state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updatingPwd, setUpdatingPwd] = useState(false);

  const [previewingMelody, setPreviewingMelody] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const heroFileRef = useRef<HTMLInputElement | null>(null);
  const galleryAddFileRef = useRef<HTMLInputElement | null>(null);
  const galleryReplaceFileRef = useRef<HTMLInputElement | null>(null);
  const replacingPhotoIdRef = useRef<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(data);
      setReasonsText(data.reasons.join('\n'));
      if (!wasOpenRef.current) {
        setNotice('');
        setPwdFeedback(null);
        setBackupFeedback(null);
        setCurrentPwd('');
        setNewPwd('');
        setConfirmPwd('');
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, data]);

  useEffect(() => {
    if (!isOpen && previewingMelody) {
      pianoPlayer.stop();
      setPreviewingMelody(false);
    }
  }, [isOpen, previewingMelody]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? '' : prev)), 3200);
  };

  const buildSanitizedDraft = (): GiftData => {
    return sanitizeGiftData({
      ...draft,
      reasons: parseReasonsLines(reasonsText),
    });
  };

  const handleSave = () => {
    const clean = buildSanitizedDraft();
    setDraft(clean);
    setReasonsText(clean.reasons.join('\n'));
    onSaveLocal(clean);
    notify('Saved to this device! Every section is updated.');
  };

  const handleAddPhoto = () => {
    const url = newPhotoUrl.trim();
    if (!url) return;
    setDraft((prev) => ({
      ...prev,
      galleryPhotos: [
        ...prev.galleryPhotos,
        {
          id: `photo-${Date.now()}`,
          url,
          caption: newPhotoCaption.trim(),
        },
      ],
    }));
    setNewPhotoUrl('');
    setNewPhotoCaption('');
    notify('Photo added — remember to tap Save.');
  };

  const handleDeletePhoto = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      galleryPhotos: prev.galleryPhotos.filter((p) => p.id !== id),
    }));
  };

  const handleMovePhoto = (fromIndex: number, toIndex: number) => {
    setDraft((prev) => ({
      ...prev,
      galleryPhotos: moveArrayItem(prev.galleryPhotos, fromIndex, toIndex),
    }));
  };

  const handleHeroPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const result = await compressImageFileToDataUrl(file, { maxDimension: 720, maxBytes: 110_000 });
      const next = sanitizeGiftData({
        ...draft,
        reasons: parseReasonsLines(reasonsText),
        heroPhotoUrl: result.dataUrl,
      });
      setDraft(next);
      onSaveLocal(next);
      notify(`Hero picture updated (${formatPhotoSizeKb(result.sizeBytes)})!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load that picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleGalleryAddFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const result = await compressImageFileToDataUrl(file, { maxDimension: 640, maxBytes: 85_000 });
      const newEntry = {
        id: `photo-${Date.now()}`,
        url: result.dataUrl,
        caption: newPhotoCaption.trim(),
      };
      const next = sanitizeGiftData({
        ...draft,
        reasons: parseReasonsLines(reasonsText),
        galleryPhotos: [...draft.galleryPhotos, newEntry],
      });
      setDraft(next);
      onSaveLocal(next);
      setNewPhotoCaption('');
      setNewPhotoUrl('');
      notify(`Photo added (${formatPhotoSizeKb(result.sizeBytes)})!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add that picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleGalleryReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingPhotoIdRef.current;
    e.target.value = '';
    replacingPhotoIdRef.current = null;
    if (!file || !targetId) return;
    setUploadingPhoto(true);
    try {
      const result = await compressImageFileToDataUrl(file, { maxDimension: 640, maxBytes: 85_000 });
      const next = sanitizeGiftData({
        ...draft,
        reasons: parseReasonsLines(reasonsText),
        galleryPhotos: draft.galleryPhotos.map((p) =>
          p.id === targetId ? { ...p, url: result.dataUrl } : p
        ),
      });
      setDraft(next);
      onSaveLocal(next);
      notify(`Photo replaced (${formatPhotoSizeKb(result.sizeBytes)})!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not replace that picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleToggleMelodyPreview = () => {
    if (previewingMelody) {
      pianoPlayer.stop();
      setPreviewingMelody(false);
    } else {
      const started = pianoPlayer.start(draft.musicMelody);
      setPreviewingMelody(started);
    }
  };

  const handleSelectMelody = (melody: PianoMelody) => {
    setDraft((prev) => ({ ...prev, musicMelody: melody }));
    if (previewingMelody) {
      pianoPlayer.setMelody(melody);
    }
  };

  const handleExportBackup = () => {
    const clean = buildSanitizedDraft();
    const json = JSON.stringify(clean, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const slug = (clean.herName || 'gift').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'gift';
    const link = document.createElement('a');
    link.href = url;
    link.download = `gift-backup-${slug}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupFeedback({ ok: true, text: 'Backup downloaded as a .json file.' });
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupFeedback(null);
    try {
      const raw = await file.text();
      const parsed = parseGiftBackupJson(raw);
      if (!parsed.ok) {
        setBackupFeedback({ ok: false, text: parsed.error });
        return;
      }
      setDraft(parsed.data);
      setReasonsText(parsed.data.reasons.join('\n'));
      onSaveLocal(parsed.data);
      setBackupFeedback({
        ok: true,
        text: `Restored backup for "${parsed.data.herName}" and saved on this device.`,
      });
    } catch {
      setBackupFeedback({ ok: false, text: 'Could not read the selected file.' });
    }
  };

  const handleLoadSavedGift = (summary: SavedGiftLinkSummary) => {
    setDraft(summary.data);
    setReasonsText(summary.data.reasons.join('\n'));
    onActiveGiftIdChange(summary.id);
    onSaveLocal(summary.data);
    notify(`Loaded "${summary.herName}" (?for=${summary.id})`);
  };

  const handleReset = () => {
    onResetDefault();
    notify('Reset to default Achieng keepsake.');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    if (newPwd !== confirmPwd) {
      setPwdFeedback({ ok: false, text: 'New passwords do not match.' });
      return;
    }
    setUpdatingPwd(true);
    const res = await updateAdminPassword(currentPwd, newPwd);
    setUpdatingPwd(false);
    if (res.ok) {
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdFeedback({ ok: true, text: 'Admin password updated on this device.' });
    } else {
      setPwdFeedback({ ok: false, text: res.error || 'Could not update password.' });
    }
  };

  const currentDraftForLinks = buildSanitizedDraft();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Editor Panel"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6"
    >
      <div className="w-full max-w-3xl h-[94vh] sm:h-[88vh] bg-[var(--bg-surface)] rounded-t-3xl sm:rounded-3xl border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[var(--ink-primary)] leading-tight">
              Admin Editor
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Editing gift for {draft.herName || 'your love'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClosePreview}
            aria-label="Close admin panel and preview website"
            className="min-h-[42px] min-w-[42px] rounded-full hover:bg-[var(--bg-canvas-alt)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-7 pt-3 border-b border-[var(--border-hairline)] flex items-center gap-1 overflow-x-auto shrink-0">
          {(
            [
              { id: 'basics', label: 'Basics & Theme' },
              { id: 'photos', label: 'Photos' },
              { id: 'content', label: 'Letter & Cards' },
              { id: 'links', label: 'Short Links' },
              { id: 'replies', label: 'Replies' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Inline Feedback Notice */}
        {notice && (
          <div className="mx-5 sm:mx-7 mt-3 px-4 py-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium shrink-0">
            {notice}
          </div>
        )}

        {/* Hidden shared file pickers for one-tap photo uploading */}
        <input
          ref={heroFileRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleHeroPhotoFile(e)}
          className="hidden"
          aria-label="Upload hero photo file"
        />
        <input
          ref={galleryAddFileRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleGalleryAddFile(e)}
          className="hidden"
          aria-label="Upload new gallery photo file"
        />
        <input
          ref={galleryReplaceFileRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleGalleryReplaceFile(e)}
          className="hidden"
          aria-label="Replace gallery photo file"
        />

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {tab === 'basics' && (
            <div className="space-y-6">
              {/* Quick One-Tap Hero Picture Card */}
              <div className="p-4 rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-canvas)] flex flex-wrap sm:flex-nowrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => heroFileRef.current?.click()}
                  aria-label="Tap to change her hero photo"
                  className="relative w-16 h-20 rounded-xl overflow-hidden bg-[var(--bg-surface-soft)] border border-[var(--border-hairline)] shrink-0 cursor-pointer group"
                >
                  {draft.heroPhotoUrl ? (
                    <img
                      src={draft.heroPhotoUrl}
                      alt="Current hero portrait"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--accent)]">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}
                </button>
                <div className="flex-1 min-w-[160px]">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">Her Main Picture</p>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    Pick a photo straight from your phone or computer — updates instantly.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => heroFileRef.current?.click()}
                    className="min-h-[42px] px-4 rounded-full bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Change Picture'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('photos')}
                    className="min-h-[42px] px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
                  >
                    All Photos
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="admin-her-name" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Her Name
                  </label>
                  <input
                    id="admin-her-name"
                    type="text"
                    maxLength={60}
                    value={draft.herName}
                    onChange={(e) => setDraft({ ...draft, herName: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                  <p className="text-[11px] text-[var(--ink-muted)] mt-1">
                    Updates everywhere: hero, page title, letter, vouchers, countdown &amp; final question.
                  </p>
                </div>

                <div>
                  <label htmlFor="admin-her-nickname" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Her Nickname / Pet Name (optional)
                  </label>
                  <input
                    id="admin-her-nickname"
                    type="text"
                    maxLength={60}
                    placeholder="e.g. My Queen, Baby, Angel"
                    value={draft.herNickname}
                    onChange={(e) => setDraft({ ...draft, herNickname: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-my-name" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    My Name
                  </label>
                  <input
                    id="admin-my-name"
                    type="text"
                    maxLength={60}
                    value={draft.myName}
                    onChange={(e) => setDraft({ ...draft, myName: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-birthday" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Her Birthday Date
                  </label>
                  <input
                    id="admin-birthday"
                    type="date"
                    value={draft.birthdayDate}
                    onChange={(e) => setDraft({ ...draft, birthdayDate: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-2">
                  Website Color Theme
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {THEME_OPTIONS.map((opt) => {
                    const active = draft.theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, theme: opt.id })}
                        aria-pressed={active}
                        className={`min-h-[48px] px-4 rounded-2xl border text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-medium text-[var(--ink-secondary)]">
                    Background Piano Melody
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleMelodyPreview}
                    className="min-h-[34px] px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {previewingMelody ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>Stop Preview</span>
                      </>
                    ) : (
                      <>
                        <Music2 className="w-3 h-3" />
                        <span>Preview</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MELODY_OPTIONS.map((opt) => {
                    const active = draft.musicMelody === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectMelody(opt.id)}
                        aria-pressed={active}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--ink-muted)]'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">{opt.label}</p>
                        <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="admin-final-question" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Final Question Text (use [Her Name] to insert her name automatically)
                </label>
                <input
                  id="admin-final-question"
                  type="text"
                  maxLength={200}
                  value={draft.finalQuestionText}
                  onChange={(e) => setDraft({ ...draft, finalQuestionText: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                />
              </div>

              <div>
                <label htmlFor="admin-footer-text" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Footer Message (use [Her Name] or [My Name])
                </label>
                <input
                  id="admin-footer-text"
                  type="text"
                  maxLength={160}
                  value={draft.footerText}
                  onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                />
              </div>

              {/* Experience & Privacy Toggles */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Experience &amp; Privacy</h3>

                <label className="flex items-start justify-between gap-4 p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer">
                  <div className="flex items-start gap-2.5">
                    <Moon className="w-4 h-4 text-[var(--gold)] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-[var(--ink-primary)]">Romantic Dark Mode</p>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        Open the gift in candlelit dark mode by default (visitors can also toggle anytime).
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.darkMode}
                    onChange={(e) => {
                      const nextDark = e.target.checked;
                      setDraft({ ...draft, darkMode: nextDark });
                      onPreviewDarkMode?.(nextDark);
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer">
                  <div className="flex items-start gap-2.5">
                    <Heart className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-[var(--ink-primary)]">Floating Love Emojis ❤️</p>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        Sprinkle gentle drifting love emojis (💕 🌹 💌 ✨) across the page and bursts.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.loveEmojisEnabled}
                    onChange={(e) => setDraft({ ...draft, loveEmojisEnabled: e.target.checked })}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer">
                  <div>
                    <p className="text-xs font-medium text-[var(--ink-primary)]">Tap-to-Open Intro Curtain</p>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      Show a romantic invitation curtain before revealing the hero.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.introCurtainEnabled}
                    onChange={(e) => setDraft({ ...draft, introCurtainEnabled: e.target.checked })}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer">
                  <div>
                    <p className="text-xs font-medium text-[var(--ink-primary)]">Log Visits, YES Answers &amp; Reply Notes</p>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      Turn off to keep shared links completely read-only without tracking.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.trackResponses}
                    onChange={(e) => setDraft({ ...draft, trackResponses: e.target.checked })}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              </div>

              {/* Section Visibility Toggles */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Show / Hide Sections</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SECTION_LABELS.map((sec) => (
                    <label
                      key={sec.key}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[var(--ink-primary)]">{sec.label}</span>
                      <input
                        type="checkbox"
                        checked={draft.visibleSections[sec.key]}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            visibleSections: {
                              ...prev.visibleSections,
                              [sec.key]: e.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 accent-[var(--accent)]"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Change Admin Password */}
              <form
                onSubmit={(e) => void handlePasswordChange(e)}
                className="pt-4 border-t border-[var(--border-hairline)] space-y-3"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[var(--gold)]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Change Admin Password</h3>
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  Stored as a salted SHA-256 hash on this device (never saved in plain text).
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="password"
                    aria-label="Current password"
                    placeholder="Current password"
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    className="h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-primary)]"
                  />
                  <input
                    type="password"
                    aria-label="New password"
                    placeholder="New password"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    className="h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-primary)]"
                  />
                  <input
                    type="password"
                    aria-label="Confirm new password"
                    placeholder="Confirm new"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    className="h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-primary)]"
                  />
                </div>

                {pwdFeedback && (
                  <p
                    role="alert"
                    className={`text-xs font-medium ${pwdFeedback.ok ? 'text-emerald-700' : 'text-red-700'}`}
                  >
                    {pwdFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={updatingPwd || !currentPwd || !newPwd || !confirmPwd}
                  className="min-h-[40px] px-4 rounded-full bg-[var(--ink-primary)] text-white text-xs font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {updatingPwd ? 'Updating...' : 'Update Password'}
                </button>
              </form>

              {/* Backup & Restore */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Backup &amp; Restore</h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Export a local backup file to move your gift draft between phone and laptop.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="min-h-[40px] px-4 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Backup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="min-h-[40px] px-4 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import Backup</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => void handleImportBackupFile(e)}
                    className="hidden"
                    aria-label="Import gift backup JSON file"
                  />
                </div>
                {backupFeedback && (
                  <p
                    role="alert"
                    className={`text-xs font-medium ${backupFeedback.ok ? 'text-emerald-700' : 'text-red-700'}`}
                  >
                    {backupFeedback.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === 'photos' && (
            <div className="space-y-6">
              {/* Hero Photo Upload Card */}
              <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-canvas)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Hero Portrait (Main Picture)</h3>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      Tap the button below to pick a photo directly from your gallery — auto-resized for fast phone loading.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => heroFileRef.current?.click()}
                    className="min-h-[42px] px-4 rounded-full bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Upload Hero Photo'}</span>
                  </button>
                </div>

                <ImagePreviewBadge url={draft.heroPhotoUrl} alt="Hero portrait preview" />

                <div>
                  <label htmlFor="admin-hero-photo" className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">
                    Or paste an image URL (optional)
                  </label>
                  <input
                    id="admin-hero-photo"
                    type="url"
                    placeholder="https://i.ibb.co/..."
                    value={draft.heroPhotoUrl.startsWith('data:image/') ? '' : draft.heroPhotoUrl}
                    onChange={(e) => setDraft({ ...draft, heroPhotoUrl: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                  />
                </div>
              </div>

              {/* Add Gallery Photo */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Add Gallery Photo</h3>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => galleryAddFileRef.current?.click()}
                    className="min-h-[42px] px-4 rounded-full bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Upload from Phone'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    aria-label="New gallery photo caption"
                    placeholder="Cute caption (optional before upload)"
                    value={newPhotoCaption}
                    onChange={(e) => setNewPhotoCaption(e.target.value)}
                    className="h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                  <input
                    type="url"
                    aria-label="New gallery photo URL"
                    placeholder="Or paste URL (https://i.ibb.co/...)"
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    className="h-11 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                </div>
                <ImagePreviewBadge url={newPhotoUrl} alt="New gallery photo preview" />
                {newPhotoUrl.trim() && (
                  <button
                    type="button"
                    onClick={handleAddPhoto}
                    className="min-h-[40px] px-4 rounded-full bg-[var(--ink-primary)] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Photo From Link</span>
                  </button>
                )}
              </div>

              <div className="rounded-2xl bg-[var(--bg-canvas-alt)] border border-[var(--border-hairline)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)] leading-relaxed">
                <span>
                  Tip: Direct gallery uploads work immediately. For unlimited HD photos, you can also upload free on <strong>imgbb.com</strong> and paste the direct link.
                </span>
                <a
                  href="https://imgbb.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[32px] px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>Open imgbb.com</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Existing Gallery Photos */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Gallery Photos ({draft.galleryPhotos.length})
                </h3>
                {draft.galleryPhotos.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">No photos in gallery yet.</p>
                ) : (
                  <div className="space-y-3">
                    {draft.galleryPhotos.map((photo, index) => (
                      <div
                        key={photo.id}
                        className="p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-start gap-3"
                      >
                        <div className="flex-1 min-w-0 space-y-2">
                          <input
                            type="url"
                            aria-label={`Photo ${index + 1} URL`}
                            placeholder={photo.url.startsWith('data:image/') ? 'Uploaded from phone (paste URL to replace)' : 'https://i.ibb.co/...'}
                            value={photo.url.startsWith('data:image/') ? '' : photo.url}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                galleryPhotos: prev.galleryPhotos.map((p) =>
                                  p.id === photo.id ? { ...p, url: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                          />
                          <input
                            type="text"
                            aria-label={`Photo ${index + 1} caption`}
                            value={photo.caption}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                galleryPhotos: prev.galleryPhotos.map((p) =>
                                  p.id === photo.id ? { ...p, caption: e.target.value } : p
                                ),
                              }))
                            }
                            className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <ImagePreviewBadge url={photo.url} alt={photo.caption || `Photo ${index + 1}`} compact />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={uploadingPhoto}
                                onClick={() => {
                                  replacingPhotoIdRef.current = photo.id;
                                  galleryReplaceFileRef.current?.click();
                                }}
                                className="min-h-[30px] px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Camera className="w-3 h-3" />
                                <span>Replace</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDraft((prev) => ({ ...prev, heroPhotoUrl: photo.url }));
                                  notify('Set as Hero photo — tap Save to apply.');
                                }}
                                className="min-h-[30px] px-3 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] cursor-pointer transition-colors"
                              >
                                {draft.heroPhotoUrl === photo.url ? 'Current Hero' : 'Use as Hero'}
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(index, index - 1)}
                            disabled={index === 0}
                            aria-label={`Move photo ${index + 1} up`}
                            className="min-h-[34px] min-w-[34px] rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(index, index + 1)}
                            disabled={index === draft.galleryPhotos.length - 1}
                            aria-label={`Move photo ${index + 1} down`}
                            className="min-h-[34px] min-w-[34px] rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(photo.id)}
                            aria-label={`Delete photo ${index + 1}`}
                            className="min-h-[34px] min-w-[34px] rounded-full text-[var(--ink-muted)] hover:text-red-700 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'content' && (
            <div className="space-y-8">
              {/* Hero Subtitle & Section Titles */}
              <div className="space-y-4 pb-6 border-b border-[var(--border-hairline)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Hero Subtitle &amp; Section Titles
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    Use [Her Name] or [My Name] to insert names automatically.
                  </p>
                </div>

                <div>
                  <label htmlFor="admin-hero-subtitle" className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Hero Subtitle
                  </label>
                  <input
                    id="admin-hero-subtitle"
                    type="text"
                    maxLength={200}
                    value={draft.heroSubtitle}
                    onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SECTION_TITLE_FIELDS.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`admin-title-${field.key}`}
                        className="block text-[11px] font-medium text-[var(--ink-secondary)] mb-1"
                      >
                        {field.label}
                      </label>
                      <input
                        id={`admin-title-${field.key}`}
                        type="text"
                        maxLength={120}
                        value={draft.sectionTitles[field.key]}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            sectionTitles: {
                              ...prev.sectionTitles,
                              [field.key]: e.target.value,
                            },
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--ink-primary)]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Love Letter */}
              <div>
                <label htmlFor="admin-letter" className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5">
                  Love Letter Text
                </label>
                <p className="text-xs text-[var(--ink-muted)] mb-2">
                  Use [Her Name] and [My Name] to insert names automatically.
                </p>
                <textarea
                  id="admin-letter"
                  rows={6}
                  maxLength={5000}
                  value={draft.loveLetterText}
                  onChange={(e) => setDraft({ ...draft, loveLetterText: e.target.value })}
                  className="w-full p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)] leading-relaxed"
                />
              </div>

              {/* Reasons Why I Like You */}
              <div>
                <label htmlFor="admin-reasons" className="block text-sm font-semibold text-[var(--ink-primary)] mb-1.5">
                  Reasons Why I Like You (one per line)
                </label>
                <textarea
                  id="admin-reasons"
                  rows={8}
                  value={reasonsText}
                  onChange={(e) => setReasonsText(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--ink-primary)] leading-relaxed"
                />
              </div>

              {/* Date Vouchers */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Scratch-Off Date Vouchers</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {draft.vouchers.map((voucher, index) => (
                    <div
                      key={voucher.id}
                      className="p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2"
                    >
                      <input
                        type="text"
                        aria-label={`Voucher ${index + 1} title`}
                        value={voucher.title}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            vouchers: prev.vouchers.map((v) =>
                              v.id === voucher.id ? { ...v, title: e.target.value } : v
                            ),
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-primary)]"
                      />
                      <textarea
                        rows={2}
                        aria-label={`Voucher ${index + 1} description`}
                        value={voucher.description}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            vouchers: prev.vouchers.map((v) =>
                              v.id === voucher.id ? { ...v, description: e.target.value } : v
                            ),
                          }))
                        }
                        className="w-full p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Her Qualities (all 6 cards) */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Her Qualities (6 Cards)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {draft.qualities.map((card, index) => (
                    <div
                      key={card.id}
                      className="p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2"
                    >
                      <input
                        type="text"
                        aria-label={`Quality ${index + 1} title`}
                        value={card.title}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            qualities: prev.qualities.map((q) =>
                              q.id === card.id ? { ...q, title: e.target.value } : q
                            ),
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-primary)]"
                      />
                      <textarea
                        rows={2}
                        aria-label={`Quality ${index + 1} text`}
                        value={card.text}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            qualities: prev.qualities.map((q) =>
                              q.id === card.id ? { ...q, text: e.target.value } : q
                            ),
                          }))
                        }
                        className="w-full p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline (all 4 events) */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Our Story Timeline (4 Events)</h3>
                <div className="space-y-3">
                  {draft.timeline.map((event, index) => (
                    <div
                      key={event.id}
                      className="p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          aria-label={`Event ${index + 1} date`}
                          placeholder="Date or Chapter"
                          value={event.date}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              timeline: prev.timeline.map((ev) =>
                                ev.id === event.id ? { ...ev, date: e.target.value } : ev
                              ),
                            }))
                          }
                          className="h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                        />
                        <input
                          type="text"
                          aria-label={`Event ${index + 1} title`}
                          placeholder="Title"
                          value={event.title}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              timeline: prev.timeline.map((ev) =>
                                ev.id === event.id ? { ...ev, title: e.target.value } : ev
                              ),
                            }))
                          }
                          className="h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-primary)]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        aria-label={`Event ${index + 1} description`}
                        value={event.text}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            timeline: prev.timeline.map((ev) =>
                              ev.id === event.id ? { ...ev, text: e.target.value } : ev
                            ),
                          }))
                        }
                        className="w-full p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-primary)]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'links' && (
            <AdminShortLinksSection
              draft={currentDraftForLinks}
              activeGiftId={activeGiftId}
              onActiveGiftIdChange={onActiveGiftIdChange}
              onLoadSavedGift={handleLoadSavedGift}
              firebaseUser={firebaseUser}
              onNotify={notify}
            />
          )}

          {tab === 'replies' && (
            <AdminRepliesTab
              activeGiftId={activeGiftId}
              trackResponses={draft.trackResponses}
              firebaseUser={firebaseUser}
              onNotify={notify}
            />
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 sm:px-7 py-4 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[42px] px-3.5 rounded-full border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[42px] px-3.5 rounded-full border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClosePreview}
              className="min-h-[42px] px-4 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Website</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[42px] px-5 rounded-full bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
