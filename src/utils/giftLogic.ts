import { DateVoucher, GiftData, GiftTheme, PianoMelody, SectionTitles, VisibleSections } from '../types/gift';
import { DEFAULT_GIFT_DATA, DEFAULT_SECTION_TITLES, DEFAULT_VISIBLE_SECTIONS } from '../data/defaultGiftData';

export const ALLOWED_THEMES: GiftTheme[] = ['pink', 'purple', 'red', 'blue'];
export const ALLOWED_MELODIES: PianoMelody[] = ['serenade', 'waltz', 'midnight'];

/**
 * Schema bounds kept in sync with firebase-blueprint.json & firestore.rules.
 */
export const GIFT_LIMITS = {
  ID_MIN: 2,
  ID_MAX: 48,
  NAME_MAX: 60,
  DATE_MAX: 32,
  URL_MAX: 1000,
  IMAGE_DATA_URL_MAX: 180_000,
  SUBTITLE_MAX: 200,
  TITLE_MAX: 120,
  GALLERY_MAX: 30,
  QUALITIES_MAX: 12,
  REASONS_MAX: 100,
  REASON_MAX: 300,
  TIMELINE_MAX: 12,
  VOUCHERS_MAX: 6,
  LETTER_MAX: 5000,
  QUESTION_MAX: 200,
  FOOTER_MAX: 160,
  RESPONSE_MESSAGE_MAX: 500,
  BACKUP_MAX_BYTES: 1_500_000,
} as const;

export const GIFT_ID_PATTERN = /^[a-z0-9-]+$/;
export const SAFE_DATA_IMAGE_PATTERN = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isSafeDataImageUrl(url: string): boolean {
  return (
    typeof url === 'string' &&
    url.length <= GIFT_LIMITS.IMAGE_DATA_URL_MAX &&
    SAFE_DATA_IMAGE_PATTERN.test(url)
  );
}

export function interpolateGiftText(template: string, herName: string, myName: string): string {
  const safeHer = herName.trim() || 'Love';
  const safeMy = myName.trim() || 'Your Love';
  return template
    .replaceAll('[Her Name]', safeHer)
    .replaceAll('[My Name]', safeMy);
}

export function generateGiftId(herName: string, randomDigits?: number): string {
  const slug = herName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18);

  const prefix = slug.length >= 2 ? slug : 'love';
  const suffix =
    typeof randomDigits === 'number'
      ? Math.max(1000, Math.min(9999, Math.floor(randomDigits)))
      : 1000 + Math.floor(Math.random() * 9000);

  return `${prefix}${suffix}`.slice(0, GIFT_LIMITS.ID_MAX);
}

export function isValidGiftId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= GIFT_LIMITS.ID_MIN &&
    id.length <= GIFT_LIMITS.ID_MAX &&
    GIFT_ID_PATTERN.test(id)
  );
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (isSafeDataImageUrl(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, GIFT_LIMITS.URL_MAX);
    }
    return '';
  } catch {
    return '';
  }
}

export function detectImageUrlHint(url: string): string | null {
  const trimmed = (url || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/src/assets/')) return null;
  if (trimmed.startsWith('data:image/')) {
    return isSafeDataImageUrl(trimmed)
      ? null
      : 'Uploaded photo is too large or unsupported — try picking another photo.';
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'URL must start with https:// or http://';
    }
    if (parsed.hostname === 'ibb.co') {
      return 'Use the direct image link (i.ibb.co/...) from imgbb.com instead of the page link.';
    }
    if (parsed.hostname.includes('drive.google.com')) {
      return 'Google Drive links may not display on phones — try uploading straight from your gallery instead.';
    }
    return null;
  } catch {
    return 'Enter a valid link starting with https:// or tap Upload Photo.';
  }
}

function sanitizeVisibleSections(input?: Partial<VisibleSections>): VisibleSections {
  return {
    qualities: input?.qualities ?? DEFAULT_VISIBLE_SECTIONS.qualities,
    gallery: input?.gallery ?? DEFAULT_VISIBLE_SECTIONS.gallery,
    reasons: input?.reasons ?? DEFAULT_VISIBLE_SECTIONS.reasons,
    timeline: input?.timeline ?? DEFAULT_VISIBLE_SECTIONS.timeline,
    loveLetter: input?.loveLetter ?? DEFAULT_VISIBLE_SECTIONS.loveLetter,
    vouchers: input?.vouchers ?? DEFAULT_VISIBLE_SECTIONS.vouchers,
    countdown: input?.countdown ?? DEFAULT_VISIBLE_SECTIONS.countdown,
    finalSurprise: input?.finalSurprise ?? DEFAULT_VISIBLE_SECTIONS.finalSurprise,
  };
}

function sanitizeVouchers(input?: DateVoucher[]): DateVoucher[] {
  if (!Array.isArray(input)) {
    return [
      { id: 'voucher-1', title: 'Candlelight Dinner', description: 'Any restaurant you pick, my treat from start to finish.' },
      { id: 'voucher-2', title: 'Sunset Picnic & Music', description: 'Blankets, your favorite snacks, and zero phones allowed.' },
      { id: 'voucher-3', title: 'Mystery Weekend Date', description: 'Dress comfortably — I will plan every single detail.' },
    ];
  }
  return input
    .slice(0, GIFT_LIMITS.VOUCHERS_MAX)
    .map((v, index) => ({
      id: String(v.id || `voucher-${index + 1}`).slice(0, 64),
      title: String(v.title || `Date Voucher ${index + 1}`).trim().slice(0, 80) || `Date Voucher ${index + 1}`,
      description: String(v.description || '').trim().slice(0, 220) || 'Redeem anytime you wish.',
    }));
}

function sanitizeSectionTitles(input?: Partial<SectionTitles>): SectionTitles {
  const clean = (val: unknown, fallback: string) =>
    typeof val === 'string' && val.trim().length > 0
      ? val.trim().slice(0, GIFT_LIMITS.TITLE_MAX)
      : fallback;

  return {
    qualities: clean(input?.qualities, DEFAULT_SECTION_TITLES.qualities),
    gallery: clean(input?.gallery, DEFAULT_SECTION_TITLES.gallery),
    reasons: clean(input?.reasons, DEFAULT_SECTION_TITLES.reasons),
    timeline: clean(input?.timeline, DEFAULT_SECTION_TITLES.timeline),
    loveLetter: clean(input?.loveLetter, DEFAULT_SECTION_TITLES.loveLetter),
    vouchers: clean(input?.vouchers, DEFAULT_SECTION_TITLES.vouchers),
    countdown: clean(input?.countdown, DEFAULT_SECTION_TITLES.countdown),
  };
}

export function sanitizeGiftData(input: GiftData): GiftData {
  const theme: GiftTheme = ALLOWED_THEMES.includes(input.theme) ? input.theme : 'pink';
  const musicMelody: PianoMelody = ALLOWED_MELODIES.includes(input.musicMelody)
    ? input.musicMelody
    : 'serenade';

  const herName = (input.herName || 'Achieng').trim().slice(0, GIFT_LIMITS.NAME_MAX) || 'Achieng';
  const herNickname = typeof input.herNickname === 'string'
    ? input.herNickname.trim().slice(0, GIFT_LIMITS.NAME_MAX)
    : '';
  const myName = (input.myName || 'Your Love').trim().slice(0, GIFT_LIMITS.NAME_MAX) || 'Your Love';
  const birthdayDate = (input.birthdayDate || '2027-02-14').trim().slice(0, GIFT_LIMITS.DATE_MAX) || '2027-02-14';
  const heroPhotoUrl = sanitizeImageUrl(input.heroPhotoUrl || '');
  const heroSubtitle =
    typeof input.heroSubtitle === 'string' && input.heroSubtitle.trim().length > 0
      ? input.heroSubtitle.trim().slice(0, GIFT_LIMITS.SUBTITLE_MAX)
      : DEFAULT_GIFT_DATA.heroSubtitle;

  const galleryPhotos = (Array.isArray(input.galleryPhotos) ? input.galleryPhotos : [])
    .slice(0, GIFT_LIMITS.GALLERY_MAX)
    .map((photo, index) => ({
      id: String(photo.id || `photo-${index + 1}`).slice(0, 64),
      url: sanitizeImageUrl(photo.url || ''),
      caption: String(photo.caption || '').trim().slice(0, 240),
    }))
    .filter((photo) => photo.url.length > 0);

  const qualities = (Array.isArray(input.qualities) ? input.qualities : [])
    .slice(0, GIFT_LIMITS.QUALITIES_MAX)
    .map((card, index) => ({
      id: String(card.id || `quality-${index + 1}`).slice(0, 64),
      title: String(card.title || `Quality ${index + 1}`).trim().slice(0, 80) || `Quality ${index + 1}`,
      text: String(card.text || '').trim().slice(0, 300) || 'Everything about you shines.',
    }));

  const reasons = (Array.isArray(input.reasons) ? input.reasons : [])
    .map((r) => String(r || '').trim().slice(0, GIFT_LIMITS.REASON_MAX))
    .filter((r) => r.length > 0)
    .slice(0, GIFT_LIMITS.REASONS_MAX);

  const timeline = (Array.isArray(input.timeline) ? input.timeline : [])
    .slice(0, GIFT_LIMITS.TIMELINE_MAX)
    .map((event, index) => ({
      id: String(event.id || `event-${index + 1}`).slice(0, 64),
      date: String(event.date || `Chapter 0${index + 1}`).trim().slice(0, 60) || `Chapter 0${index + 1}`,
      title: String(event.title || 'Our Moment').trim().slice(0, 100) || 'Our Moment',
      text: String(event.text || '').trim().slice(0, 400) || 'A memory I hold close.',
    }));

  const loveLetterText =
    String(input.loveLetterText || '').trim().slice(0, GIFT_LIMITS.LETTER_MAX) ||
    'Forever yours,\n[My Name]';

  const finalQuestionText =
    String(input.finalQuestionText || '').trim().slice(0, GIFT_LIMITS.QUESTION_MAX) ||
    'Will You Be Mine, [Her Name]?';

  const footerText =
    typeof input.footerText === 'string' && input.footerText.trim().length > 0
      ? input.footerText.trim().slice(0, GIFT_LIMITS.FOOTER_MAX)
      : DEFAULT_GIFT_DATA.footerText;

  return {
    herName,
    herNickname,
    myName,
    birthdayDate,
    heroPhotoUrl,
    heroSubtitle,
    sectionTitles: sanitizeSectionTitles(input.sectionTitles),
    galleryPhotos,
    qualities: qualities.length > 0 ? qualities : [{ id: 'quality-1', title: 'Your Smile', text: 'It brightens every room.' }],
    reasons: reasons.length > 0 ? reasons : ['I just love you.'],
    timeline: timeline.length > 0 ? timeline : [{ id: 'event-1', date: 'Today', title: 'Always You', text: 'I would choose you again.' }],
    vouchers: sanitizeVouchers(input.vouchers),
    visibleSections: sanitizeVisibleSections(input.visibleSections),
    introCurtainEnabled: input.introCurtainEnabled !== false,
    trackResponses: input.trackResponses !== false,
    musicMelody,
    darkMode: input.darkMode === true,
    loveEmojisEnabled: input.loveEmojisEnabled !== false,
    footerText,
    loveLetterText,
    finalQuestionText,
    theme,
  };
}

export function moveArrayItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list.slice();
  }
  const next = list.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function parseGiftBackupJson(
  raw: string
): { ok: true; data: GiftData } | { ok: false; error: string } {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, error: 'The backup file is empty.' };
  }
  if (raw.length > GIFT_LIMITS.BACKUP_MAX_BYTES) {
    return { ok: false, error: 'Backup file is too large (max 1.5 MB).' };
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Invalid backup format — expected a JSON object.' };
    }
    const candidate = parsed as Record<string, unknown>;
    const hasCoreField =
      typeof candidate.herName === 'string' ||
      typeof candidate.loveLetterText === 'string' ||
      Array.isArray(candidate.galleryPhotos) ||
      Array.isArray(candidate.qualities);
    if (!hasCoreField) {
      return { ok: false, error: 'This file does not look like a gift settings backup.' };
    }
    const sanitized = sanitizeGiftData({
      ...DEFAULT_GIFT_DATA,
      ...(candidate as Partial<GiftData>),
    });
    return { ok: true, data: sanitized };
  } catch {
    return { ok: false, error: 'Could not read JSON — please choose a valid .json backup file.' };
  }
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  isPast: boolean;
}

export function calculateCountdown(birthdayDate: string, nowMs: number = Date.now()): CountdownParts {
  const trimmed = (birthdayDate || '').trim();
  let targetMs: number;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split('-').map(Number);
    targetMs = new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
  } else {
    targetMs = Date.parse(trimmed);
  }

  if (Number.isNaN(targetMs)) {
    targetMs = new Date(2027, 1, 14, 0, 0, 0, 0).getTime();
  }

  const diff = targetMs - nowMs;
  if (diff <= 0) {
    const sameDay = Math.abs(diff) < 24 * 60 * 60 * 1000;
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isToday: sameDay,
      isPast: !sameDay,
    };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    days,
    hours,
    minutes,
    seconds,
    isToday: false,
    isPast: false,
  };
}

export function pickNextReasonIndex(total: number, currentIndex: number, randomValue: number = Math.random()): number {
  if (total <= 1) return 0;
  const raw = Math.floor(Math.max(0, Math.min(0.999999, randomValue)) * (total - 1));
  return raw >= currentIndex ? raw + 1 : raw;
}

export function computeDodgePosition(
  arenaWidth: number,
  arenaHeight: number,
  buttonWidth: number,
  buttonHeight: number,
  currentX: number,
  currentY: number,
  randX: number = Math.random(),
  randY: number = Math.random()
): { x: number; y: number } {
  const pad = 12;
  const maxX = Math.max(pad, arenaWidth - buttonWidth - pad);
  const maxY = Math.max(pad, arenaHeight - buttonHeight - pad);

  let x = pad + randX * (maxX - pad);
  let y = pad + randY * (maxY - pad);

  if (Math.hypot(x - currentX, y - currentY) < 90 && maxX - pad > 110) {
    x = currentX > arenaWidth / 2 ? pad : maxX;
  }

  return {
    x: Math.round(Math.max(pad, Math.min(maxX, x))),
    y: Math.round(Math.max(pad, Math.min(maxY, y))),
  };
}

export function parseReasonsLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, GIFT_LIMITS.REASONS_MAX);
}

export function buildWhatsAppShareUrl(herName: string, giftUrl: string): string {
  const message = `I made a little surprise website just for you, ${herName} ❤️\nOpen it here: ${giftUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildVoucherClaimWhatsAppUrl(
  herName: string,
  voucherTitle: string,
  preferredDate: string,
  note = ''
): string {
  const dateLabel = preferredDate ? formatDisplayDate(preferredDate) : 'soon';
  const noteSuffix = note.trim() ? `\nNote: ${note.trim()}` : '';
  const message = `I'm claiming my "${voucherTitle}" voucher for ${dateLabel}! Love, ${herName} ❤️${noteSuffix}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function getGiftIdFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const id = params.get('for');
    return id ? id.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function formatDisplayDate(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return dateStr;
}

export function formatRelativeTimestamp(ms: number): string {
  return new Date(ms).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
