import type {
  BirthdayWish,
  DigitalGift,
  SurpriseFortune,
  WishCategory,
  WishCategoryCard,
} from '@/src/types';

import heroBirthdayBloom from '@/src/assets/images/hero_birthday_bloom_1797941102527.jpg';
import giftBouquetBox from '@/src/assets/images/gift_bouquet_box_1797941102160.jpg';
import giftLoveLetter from '@/src/assets/images/gift_love_letter_1797941103723.jpg';
import giftBirthdayCake from '@/src/assets/images/gift_birthday_cake_1797941102189.jpg';
import giftMemoryPolaroid from '@/src/assets/images/gift_memory_polaroid_1797941103776.jpg';

export const HERO_ILLUSTRATION = heroBirthdayBloom;

export const wishCategoryCards: WishCategoryCard[] = [
  {
    id: 'cat-friends',
    title: 'Birthday Wishes for Friends',
    subtitle: 'Warm, cheerful notes for the people who brighten ordinary days.',
    category: 'Friends',
    tone: 'pink',
  },
  {
    id: 'cat-family',
    title: 'Birthday Wishes for Family',
    subtitle: 'Loving words for parents, siblings, and everyone who feels like home.',
    category: 'Family',
    tone: 'lavender',
  },
  {
    id: 'cat-best-friend',
    title: 'Birthday Wishes for Best Friend',
    subtitle: 'Celebrate inside jokes, loyal companionship, and unforgettable years.',
    category: 'Best Friend',
    tone: 'warm',
  },
  {
    id: 'cat-special',
    title: 'Birthday Wishes for Someone Special',
    subtitle: 'Tender keepsake messages for partners and the hearts closest to yours.',
    category: 'Someone Special',
    tone: 'default',
  },
];

export const wishCategories: WishCategory[] = [
  'All',
  'Friends',
  'Family',
  'Best Friend',
  'Someone Special',
  'Heartfelt',
  'Funny',
  'Short & Sweet',
];

export const birthdayWishes: BirthdayWish[] = [
  {
    id: 'wish-golden-year',
    title: 'A Golden Chapter Ahead',
    category: 'Someone Special',
    recipientLabel: 'Someone Special',
    message:
      'May this new year bring you quiet mornings that feel unhurried, laughter that lingers past midnight, and every small wish blooming right on time. Happy birthday!',
    tone: 'pink',
  },
  {
    id: 'wish-best-friend',
    title: 'To My Favorite Person',
    category: 'Best Friend',
    recipientLabel: 'Best Friend',
    message:
      'Thank you for turning ordinary afternoons into the stories I still laugh about years later. Wishing you cake worth sharing and a year full of bright detours.',
    tone: 'default',
  },
  {
    id: 'wish-best-friend-2',
    title: 'Always in Your Corner',
    category: 'Best Friend',
    recipientLabel: 'Best Friend',
    message:
      'Here is to late-night talks, shared playlists, bold new dreams, and a friendship that somehow grows easier and richer every single year. Happy birthday!',
    tone: 'warm',
  },
  {
    id: 'wish-family-warmth',
    title: 'Home Is Where You Are',
    category: 'Family',
    recipientLabel: 'Dear Family',
    message:
      'Watching the kindness you carry every single day is the greatest gift to everyone around you. May your birthday feel just as warm and steady as you make us feel.',
    tone: 'lavender',
  },
  {
    id: 'wish-family-gratitude',
    title: 'Grateful for Every Year',
    category: 'Family',
    recipientLabel: 'Dear Family',
    message:
      'Every milestone feels brighter because you are in it. Sending love, quiet comfort, and a whole year filled with health, gentle days, and sweet celebrations.',
    tone: 'default',
  },
  {
    id: 'wish-funny-candles',
    title: 'Officially Glowing',
    category: 'Funny',
    recipientLabel: 'Fun Celebration',
    message:
      'Happy birthday! At this point, we are not counting candles anymore—we are just admiring the cozy ambiance and racing for the slice with extra frosting.',
    tone: 'warm',
  },
  {
    id: 'wish-short-bloom',
    title: 'Simply Radiant',
    category: 'Short & Sweet',
    recipientLabel: 'Anyone Special',
    message:
      'Wishing you soft petals, bright candles, sweet cake, and a whole year that feels wonderfully yours. Happy birthday!',
    tone: 'default',
  },
  {
    id: 'wish-heartfelt-grace',
    title: 'Cheers to Your Light',
    category: 'Heartfelt',
    recipientLabel: 'Dear Friend',
    message:
      'You have a rare way of making every room gentler just by walking into it. Today is all about celebrating your heart, your humor, and every step ahead.',
    tone: 'lavender',
  },
  {
    id: 'wish-someone-special-2',
    title: 'Every Ordinary Day',
    category: 'Someone Special',
    recipientLabel: 'Someone Special',
    message:
      'Loving you makes even the simplest mornings feel like a celebration. May your birthday surround you with the same warmth and joy you give me every day.',
    tone: 'lavender',
  },
  {
    id: 'wish-friend-adventures',
    title: 'More Good Detours',
    category: 'Friends',
    recipientLabel: 'Friends',
    message:
      'Here is to spontaneous coffee runs, playlists that never miss, brave new plans, and knowing you always have someone cheering in your corner. Happy birthday!',
    tone: 'pink',
  },
  {
    id: 'wish-friend-cheer',
    title: 'Here’s to Bright Days',
    category: 'Friends',
    recipientLabel: 'Friends',
    message:
      'Life is genuinely funnier, lighter, and much better with you in it. Wishing you great food, favorite music, and a birthday full of unforgettable smiles.',
    tone: 'warm',
  },
  {
    id: 'wish-funny-adulting',
    title: 'Zero Chores Today',
    category: 'Funny',
    recipientLabel: 'Partner or Sibling',
    message:
      'Happy birthday! Calories in birthday cake do not count, replying to texts is optional, and your only real responsibility today is picking the best dessert.',
    tone: 'default',
  },
  {
    id: 'wish-short-spark',
    title: 'Make a Big Wish',
    category: 'Short & Sweet',
    recipientLabel: 'Quick Greeting',
    message:
      'May today be wrapped in warm smiles, favorite songs, and a wish that comes true sooner than you expect. Happy birthday!',
    tone: 'warm',
  },
];

export const digitalGifts: DigitalGift[] = [
  {
    id: 'gift-peony-box',
    title: 'Everbloom Bouquet Box',
    subtitle: 'Peonies, garden roses, and lavender tied in gold satin',
    occasion: 'For warm celebrations',
    image: giftBouquetBox,
    imageAlt:
      'Hand-painted blush pink keepsake gift box tied with a champagne gold ribbon overflowing with peonies, roses, and lavender.',
    surfaceTone: 'warm',
    surpriseHeading: 'A bouquet that never fades',
    surpriseMessage:
      'Sending you a box full of fresh starts, gentle days, and blooms for every season ahead. May your year smell faintly of roses and feel impossibly light.',
    tokenNote: 'Included token: One coffee-and-flowers date on me.',
  },
  {
    id: 'gift-wax-letter',
    title: 'Wax-Sealed Birthday Note',
    subtitle: 'Thick cotton stationery stamped with a botanical rose seal',
    occasion: 'For heartfelt words',
    image: giftLoveLetter,
    imageAlt:
      'Cream cotton envelope sealed with a gold botanical rose wax stamp beside rose petals, dried lavender, and a curled ribbon.',
    surfaceTone: 'lavender',
    surpriseHeading: 'Read this whenever you smile',
    surpriseMessage:
      'You are appreciated for far more than you realize—the quiet patience, the thoughtful check-ins, and the joy you bring without even trying. Happy birthday.',
    tokenNote: 'Included token: One handwritten letter waiting in the mail.',
  },
  {
    id: 'gift-cake-slice',
    title: 'First Slice & Candle Wish',
    subtitle: 'Vanilla bean sponge with berry cream and a lit gold candle',
    occasion: 'For sweet moments',
    image: giftBirthdayCake,
    imageAlt:
      'Editorial illustration of a vanilla birthday cake slice with blush pink berry icing and a single glowing gold candle on a scalloped plate.',
    surfaceTone: 'pink',
    surpriseHeading: 'The best slice is yours',
    surpriseMessage:
      'Close your eyes, take a breath, and wish big. May the sweetest surprises find you when you least expect them—and may there always be seconds.',
    tokenNote: 'Included token: Your favorite dessert spot, my treat.',
  },
  {
    id: 'gift-memory-bundle',
    title: 'Pressed Memory Keepsake',
    subtitle: 'Tiny ribbon-wrapped parcel, wildflowers, and photo frames',
    occasion: 'For treasured stories',
    image: giftMemoryPolaroid,
    imageAlt:
      'Keepsake celebration bundle with a miniature gift parcel, gold heart charm, pressed wildflowers, and two blank photo frames tied with rose twine.',
    surfaceTone: 'default',
    surpriseHeading: 'To the memories still waiting',
    surpriseMessage:
      'Favorite days are rarely the loudest ones. Here is to sunlit walks, inside jokes, snapshots worth printing, and collecting new memories together this year.',
    tokenNote: 'Included token: One unhurried weekend adventure together.',
  },
];

export const surpriseFortunes: SurpriseFortune[] = [
  {
    id: 'fortune-1',
    label: 'Golden Surprise',
    message:
      'Something you have been patiently hoping for is quietly on its way—save room for a happy surprise this season.',
  },
  {
    id: 'fortune-2',
    label: 'Lavender Note',
    message:
      'A small kindness you shared months ago is still making someone smile today. Keep being wonderfully yourself.',
  },
  {
    id: 'fortune-3',
    label: 'Rose Blessing',
    message:
      'Your next favorite memory is waiting on an ordinary day—wear your favorite outfit and say yes to the detour.',
  },
  {
    id: 'fortune-4',
    label: 'Birthday Promise',
    message:
      'Today calls for zero rushing, double frosting, and putting your feet up knowing you are deeply celebrated.',
  },
  {
    id: 'fortune-5',
    label: 'Sweet Forecast',
    message:
      'Forecast for the year ahead: generous laughter, cozy evenings, brave small steps, and coffee that is always the right temperature.',
  },
  {
    id: 'fortune-6',
    label: 'Keepsake Thought',
    message:
      'You deserve to be celebrated loudly on your birthday and gently on every ordinary Tuesday in between.',
  },
];

export const aboutPillars = [
  {
    index: '01',
    title: 'Thoughtful Words',
    description:
      'Skip generic one-liners with curated birthday messages crafted for friends, family, partners, and lighthearted celebrations.',
  },
  {
    index: '02',
    title: 'Interactive Gifts',
    description:
      'Open illustrated digital gift boxes and keepsake notes designed to add warmth and playfulness to any message you send.',
  },
  {
    index: '03',
    title: 'Effortless Sharing',
    description:
      'Personalize any greeting with a name, copy it in a single tap, or share straight to WhatsApp with zero sign-up required.',
  },
];
