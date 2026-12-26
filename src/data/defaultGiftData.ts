import { GiftData, SectionTitles, VisibleSections } from '../types/gift';

export const DEFAULT_HERO_PHOTO = '/src/assets/images/hero_portrait_1798316982007.jpg';

export const DEFAULT_VISIBLE_SECTIONS: VisibleSections = {
  qualities: true,
  gallery: true,
  reasons: true,
  timeline: true,
  loveLetter: true,
  vouchers: true,
  countdown: true,
  finalSurprise: true,
};

export const DEFAULT_SECTION_TITLES: SectionTitles = {
  qualities: 'Little Things About You',
  gallery: 'Our Photo Gallery',
  reasons: 'Reasons Why I Like You',
  timeline: 'Our Story',
  loveLetter: 'A Letter For You',
  vouchers: 'Date Vouchers for [Her Name]',
  countdown: 'Counting down to your special day, [Her Name]',
};

export const DEFAULT_GIFT_DATA: GiftData = {
  herName: 'Achieng',
  herNickname: '',
  myName: 'Your Love',
  birthdayDate: '2027-02-14',
  heroPhotoUrl: DEFAULT_HERO_PHOTO,
  heroSubtitle: 'I made this website just for you',
  sectionTitles: { ...DEFAULT_SECTION_TITLES },
  galleryPhotos: [
    {
      id: 'photo-1',
      url: '/src/assets/images/gallery_bouquet_1798316982047.jpg',
      caption: 'Soft roses for the softest heart I know.',
    },
    {
      id: 'photo-2',
      url: '/src/assets/images/gallery_letter_candles_1798316983533.jpg',
      caption: 'Every word I could never rush out loud.',
    },
    {
      id: 'photo-3',
      url: '/src/assets/images/gallery_stargazing_1798316984727.jpg',
      caption: 'My favorite nights are the quiet ones with you.',
    },
  ],
  qualities: [
    {
      id: 'quality-1',
      title: 'Your Smile',
      text: 'It turns my bad day into a good one.',
    },
    {
      id: 'quality-2',
      title: 'Your Eyes',
      text: 'I get lost in them every time.',
    },
    {
      id: 'quality-3',
      title: 'Your Laugh',
      text: 'It is my favorite sound in the world.',
    },
    {
      id: 'quality-4',
      title: 'Your Kind Heart',
      text: 'You care about everyone around you.',
    },
    {
      id: 'quality-5',
      title: 'Your Intelligence',
      text: 'Talking to you is never boring.',
    },
    {
      id: 'quality-6',
      title: 'Your Beauty',
      text: 'You are beautiful inside and out.',
    },
  ],
  reasons: [
    'Your smile is my favorite notification.',
    'Talking to you makes my whole day better.',
    'You laugh at my bad jokes, and I love that.',
    'Your eyes make it hard to look away.',
    'You are beautiful without even trying.',
    'Your voice calms me down.',
    'You believe in me when I doubt myself.',
    'Every song reminds me of you now.',
    'You make ordinary days feel special.',
    'I love how kind you are to everyone.',
    'Your hug feels like home.',
    "You are smart, funny, and cute. That's unfair.",
    'I smile at my phone because of you.',
    'You are the first person I want to tell good news to.',
    "Even when you're mad, you're still cute.",
    'You make me want to be a better man.',
    'I love your energy, it is contagious.',
    'With you, silence is never awkward.',
    'You are not just pretty, you have a beautiful heart.',
    'Out of everyone in the world, my heart chose you.',
    "Okay, real reason: I don't need a reason. I just love you.",
  ],
  timeline: [
    {
      id: 'event-1',
      date: 'Chapter 01',
      title: 'The Day We Met',
      text: 'The moment everything quietly shifted — I did not know yet how unforgettable you would become.',
    },
    {
      id: 'event-2',
      date: 'Chapter 02',
      title: 'Our First Chat',
      text: 'Hours disappeared in minutes, and suddenly checking my phone felt like waiting for sunshine.',
    },
    {
      id: 'event-3',
      date: 'Chapter 03',
      title: 'Our First Date',
      text: 'Nervous smiles, easy laughter, and the calm certainty that I was right where I belonged.',
    },
    {
      id: 'event-4',
      date: 'Today',
      title: 'And I would choose you again',
      text: 'Out of every day behind us and every chapter ahead, my favorite place is still right beside you.',
    },
  ],
  vouchers: [
    {
      id: 'voucher-1',
      title: 'Candlelight Dinner',
      description: 'Any restaurant you pick, my treat from start to finish.',
    },
    {
      id: 'voucher-2',
      title: 'Sunset Picnic & Music',
      description: 'Blankets, your favorite snacks, and zero phones allowed.',
    },
    {
      id: 'voucher-3',
      title: 'Mystery Weekend Date',
      description: 'Dress comfortably — I will plan every single detail.',
    },
  ],
  visibleSections: { ...DEFAULT_VISIBLE_SECTIONS },
  introCurtainEnabled: true,
  trackResponses: true,
  musicMelody: 'serenade',
  darkMode: false,
  loveEmojisEnabled: true,
  footerText: 'Made with love for [Her Name] ❤️',
  loveLetterText: `My Love,

I am not always good with words, so I built you a whole website instead. Thank you for your smile, your laugh, and for making my life brighter just by being in it. I don't know what the future holds, but I know I want you in mine.

Forever yours,
[My Name] ❤️`,
  finalQuestionText: 'Will You Be Mine, [Her Name]? ❤️',
  theme: 'pink',
};
