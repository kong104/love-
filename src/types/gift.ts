export type GiftTheme = 'pink' | 'purple' | 'red' | 'blue';
export type PianoMelody = 'serenade' | 'waltz' | 'midnight';

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface QualityCard {
  id: string;
  title: string;
  text: string;
}

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  text: string;
}

export interface DateVoucher {
  id: string;
  title: string;
  description: string;
}

export interface VisibleSections {
  qualities: boolean;
  gallery: boolean;
  reasons: boolean;
  timeline: boolean;
  loveLetter: boolean;
  vouchers: boolean;
  countdown: boolean;
  finalSurprise: boolean;
}

export interface SectionTitles {
  qualities: string;
  gallery: string;
  reasons: string;
  timeline: string;
  loveLetter: string;
  vouchers: string;
  countdown: string;
}

export interface GiftData {
  herName: string;
  herNickname: string;
  myName: string;
  birthdayDate: string; // YYYY-MM-DD
  heroPhotoUrl: string;
  heroSubtitle: string;
  sectionTitles: SectionTitles;
  galleryPhotos: GalleryPhoto[];
  qualities: QualityCard[];
  reasons: string[];
  timeline: TimelineEvent[];
  vouchers: DateVoucher[];
  visibleSections: VisibleSections;
  introCurtainEnabled: boolean;
  trackResponses: boolean;
  musicMelody: PianoMelody;
  darkMode: boolean;
  loveEmojisEnabled: boolean;
  footerText: string;
  loveLetterText: string;
  finalQuestionText: string;
  theme: GiftTheme;
}

export type GiftResponseType = 'visit' | 'yes' | 'note' | 'voucher';

export interface GiftResponseRecord {
  id: string;
  type: GiftResponseType;
  message: string;
  createdAtMs: number;
}

export interface CloudGiftRecord extends GiftData {
  id: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedGiftLinkSummary {
  id: string;
  herName: string;
  birthdayDate: string;
  theme: GiftTheme;
  updatedAtMs: number;
  data: GiftData;
}
