import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVoucherClaimWhatsAppUrl,
  buildWhatsAppShareUrl,
  calculateCountdown,
  computeDodgePosition,
  detectImageUrlHint,
  formatDisplayDate,
  generateGiftId,
  getGiftIdFromSearch,
  interpolateGiftText,
  isValidGiftId,
  moveArrayItem,
  parseGiftBackupJson,
  parseReasonsLines,
  pickNextReasonIndex,
  isSafeDataImageUrl,
  sanitizeGiftData,
  sanitizeImageUrl,
} from './giftLogic';
import { ensureDefaultHashConstantCheck, getDefaultDigestForTest, hashPasswordWithSalt } from './adminAuth';
import { DEFAULT_GIFT_DATA } from '../data/defaultGiftData';

test('interpolateGiftText replaces [Her Name] and [My Name] everywhere', () => {
  const result = interpolateGiftText('Dear [Her Name], forever yours, [My Name]. For [Her Name]!', 'Mary', 'Trevor');
  assert.equal(result, 'Dear Mary, forever yours, Trevor. For Mary!');
});

test('generateGiftId builds lowercase alphanumeric short ID from name + 4 digits', () => {
  const id = generateGiftId('Mary Anne!', 4821);
  assert.equal(id, 'maryanne4821');
  assert.equal(isValidGiftId(id), true);

  const fallback = generateGiftId('A', 9012);
  assert.equal(fallback, 'love9012');
  assert.equal(isValidGiftId(fallback), true);
});

test('isValidGiftId rejects invalid and oversized IDs', () => {
  assert.equal(isValidGiftId('mary4821'), true);
  assert.equal(isValidGiftId('MARY4821'), false);
  assert.equal(isValidGiftId('a'), false);
  assert.equal(isValidGiftId('bad id!'), false);
  assert.equal(isValidGiftId('x'.repeat(55)), false);
});

test('sanitizeGiftData enforces schema bounds, theme allowlist, vouchers, and section flags', () => {
  const dirty = sanitizeGiftData({
    ...DEFAULT_GIFT_DATA,
    herName: '  ' + 'A'.repeat(100),
    heroPhotoUrl: 'javascript:alert(1)',
    theme: 'neon' as 'pink',
    reasons: ['', '  Reason one  ', 'Reason two'],
    visibleSections: { ...DEFAULT_GIFT_DATA.visibleSections, timeline: false },
  });
  assert.equal(dirty.herName.length, 60);
  assert.equal(dirty.heroPhotoUrl, '');
  assert.equal(dirty.theme, 'pink');
  assert.deepEqual(dirty.reasons, ['Reason one', 'Reason two']);
  assert.equal(dirty.visibleSections.timeline, false);
  assert.equal(dirty.visibleSections.vouchers, true);
  assert.equal(dirty.vouchers.length, 3);
});

test('detectImageUrlHint warns on non-direct imgbb page links and invalid schemes', () => {
  assert.equal(detectImageUrlHint('https://i.ibb.co/abc/photo.jpg'), null);
  assert.equal(detectImageUrlHint('/src/assets/images/hero.jpg'), null);
  assert.ok(detectImageUrlHint('https://ibb.co/abc123')?.includes('i.ibb.co'));
  assert.ok(detectImageUrlHint('not-a-url')?.includes('https://'));
});

test('default admin SHA-256 digest matches expected constant', async () => {
  const digest = await getDefaultDigestForTest();
  assert.equal(digest, ensureDefaultHashConstantCheck());
  const custom = await hashPasswordWithSalt('my-new-secret', 'custom_salt');
  assert.notEqual(custom, digest);
});

test('calculateCountdown calculates exact days, hours, minutes, seconds', () => {
  const now = new Date(2027, 1, 12, 12, 30, 15, 0).getTime();
  const parts = calculateCountdown('2027-02-14', now);
  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 11);
  assert.equal(parts.minutes, 29);
  assert.equal(parts.seconds, 45);
  assert.equal(parts.isToday, false);
  assert.equal(parts.isPast, false);
});

test('pickNextReasonIndex never repeats current index when total > 1', () => {
  for (let i = 0; i < 10; i++) {
    const next = pickNextReasonIndex(21, i, i / 10);
    assert.notEqual(next, i);
    assert.ok(next >= 0 && next < 21);
  }
  assert.equal(pickNextReasonIndex(1, 0, 0.5), 0);
});

test('computeDodgePosition keeps button inside arena bounds and moves away', () => {
  const pos = computeDodgePosition(400, 180, 110, 46, 220, 70, 0.6, 0.5);
  assert.ok(pos.x >= 12 && pos.x <= 400 - 110 - 12);
  assert.ok(pos.y >= 12 && pos.y <= 180 - 46 - 12);
  assert.ok(Math.hypot(pos.x - 220, pos.y - 70) >= 80);
});

test('parseReasonsLines splits textarea lines cleanly', () => {
  assert.deepEqual(parseReasonsLines('One\n\n  Two  \nThree\n'), ['One', 'Two', 'Three']);
});

test('getGiftIdFromSearch parses ?for= parameter case-insensitively', () => {
  assert.equal(getGiftIdFromSearch('?for=Mary4821'), 'mary4821');
  assert.equal(getGiftIdFromSearch(''), null);
});

test('buildWhatsAppShareUrl and formatDisplayDate work cleanly', () => {
  const url = buildWhatsAppShareUrl('Achieng', 'https://example.com/?for=achieng1234');
  assert.ok(url.startsWith('https://wa.me/?text='));
  assert.ok(url.includes('achieng1234'));
  assert.equal(formatDisplayDate('2027-02-14'), '14 Feb 2027');
});

test('moveArrayItem reorders items without mutating original array', () => {
  const start = ['a', 'b', 'c'];
  assert.deepEqual(moveArrayItem(start, 2, 0), ['c', 'a', 'b']);
  assert.deepEqual(moveArrayItem(start, 0, 1), ['b', 'a', 'c']);
  assert.deepEqual(moveArrayItem(start, 0, -1), ['a', 'b', 'c']);
  assert.deepEqual(start, ['a', 'b', 'c']);
});

test('sanitizeGiftData validates musicMelody, heroSubtitle, and sectionTitles', () => {
  const cleaned = sanitizeGiftData({
    ...DEFAULT_GIFT_DATA,
    musicMelody: 'techno' as 'waltz',
    heroSubtitle: '   ',
    sectionTitles: {
      ...DEFAULT_GIFT_DATA.sectionTitles,
      gallery: '  Moments With [Her Name]  ',
      reasons: '',
    },
  });
  assert.equal(cleaned.musicMelody, 'serenade');
  assert.equal(cleaned.heroSubtitle, DEFAULT_GIFT_DATA.heroSubtitle);
  assert.equal(cleaned.sectionTitles.gallery, 'Moments With [Her Name]');
  assert.equal(cleaned.sectionTitles.reasons, DEFAULT_GIFT_DATA.sectionTitles.reasons);
});

test('parseGiftBackupJson validates valid, malformed, unrelated, and oversized backups', () => {
  const validJson = JSON.stringify({
    ...DEFAULT_GIFT_DATA,
    herName: 'Mary',
    musicMelody: 'midnight',
    heroPhotoUrl: 'https://i.ibb.co/example/photo.jpg',
  });
  const ok = parseGiftBackupJson(validJson);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.herName, 'Mary');
    assert.equal(ok.data.musicMelody, 'midnight');
    assert.equal(ok.data.heroPhotoUrl, 'https://i.ibb.co/example/photo.jpg');
  }

  assert.equal(parseGiftBackupJson('').ok, false);
  assert.equal(parseGiftBackupJson('{broken').ok, false);
  assert.equal(parseGiftBackupJson('{"foo":"bar"}').ok, false);
  assert.equal(parseGiftBackupJson('x'.repeat(1_600_000)).ok, false);
});

test('buildVoucherClaimWhatsAppUrl formats date and optional note', () => {
  const url = buildVoucherClaimWhatsAppUrl('Mary', 'Candlelight Dinner', '2027-02-14', 'At 7pm please');
  assert.ok(url.startsWith('https://wa.me/?text='));
  const decoded = decodeURIComponent(url.split('text=')[1]);
  assert.ok(decoded.includes('Candlelight Dinner'));
  assert.ok(decoded.includes('14 Feb 2027'));
  assert.ok(decoded.includes('At 7pm please'));
});

test('sanitizeGiftData validates herNickname, darkMode, loveEmojisEnabled, and footerText', () => {
  const cleaned = sanitizeGiftData({
    ...DEFAULT_GIFT_DATA,
    herNickname: '  ' + 'Q'.repeat(80),
    darkMode: true,
    loveEmojisEnabled: false,
    footerText: '   ',
  });
  assert.equal(cleaned.herNickname.length, 60);
  assert.equal(cleaned.darkMode, true);
  assert.equal(cleaned.loveEmojisEnabled, false);
  assert.equal(cleaned.footerText, DEFAULT_GIFT_DATA.footerText);

  const defaults = sanitizeGiftData({
    ...DEFAULT_GIFT_DATA,
    darkMode: undefined as unknown as boolean,
    loveEmojisEnabled: undefined as unknown as boolean,
  });
  assert.equal(defaults.darkMode, false);
  assert.equal(defaults.loveEmojisEnabled, true);
});

test('sanitizeImageUrl accepts safe base64 JPEG/PNG/WebP data URIs and blocks SVG/script URIs', () => {
  const validJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
  assert.equal(isSafeDataImageUrl(validJpeg), true);
  assert.equal(sanitizeImageUrl(validJpeg), validJpeg);
  assert.equal(detectImageUrlHint(validJpeg), null);

  const dangerousSvg = 'data:image/svg+xml;base64,PHN2Zz4=';
  assert.equal(isSafeDataImageUrl(dangerousSvg), false);
  assert.equal(sanitizeImageUrl(dangerousSvg), '');
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), '');
});



