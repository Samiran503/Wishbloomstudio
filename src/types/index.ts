/**
 * Shared TypeScript types for WishBloom.
 */

export interface NavItem {
  label: string;
  href: string;
}

export interface ColorToken {
  id: string;
  name: string;
  hex: string;
  cssVar: string;
  role: string;
  usage: string;
  isDarkText: boolean;
}

export interface TypographySample {
  id: string;
  label: string;
  fontName: string;
  weight: string;
  sample: string;
  sizeNote: string;
  familyClass: string;
  textClass: string;
}

export interface ArchitectureFolder {
  path: string;
  purpose: string;
}

export type WishCategory =
  | 'All'
  | 'Heartfelt'
  | 'Friends'
  | 'Family'
  | 'Best Friend'
  | 'Someone Special'
  | 'Funny'
  | 'Short & Sweet';

export interface WishCategoryCard {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<WishCategory, 'All'>;
  tone: 'pink' | 'lavender' | 'warm' | 'default';
}

export interface BirthdayWish {
  id: string;
  title: string;
  category: Exclude<WishCategory, 'All'>;
  recipientLabel: string;
  message: string;
  tone: 'default' | 'pink' | 'lavender' | 'warm';
}

export interface DigitalGift {
  id: string;
  title: string;
  subtitle: string;
  occasion: string;
  image: string;
  imageAlt: string;
  surfaceTone: 'pink' | 'lavender' | 'warm' | 'default';
  surpriseHeading: string;
  surpriseMessage: string;
  tokenNote: string;
}

export interface SurpriseFortune {
  id: string;
  label: string;
  message: string;
}

export type CardCropShape = 'circle' | 'rounded' | 'arch';

export type CardFontId = 'outfit' | 'poppins' | 'playfair' | 'great-vibes';

export interface CardFontOption {
  id: CardFontId;
  label: string;
  cssFamily: string;
  headingWeight: number;
  headingScale: number;
  sample: string;
}

export interface CardTemplate {
  id: string;
  name: string;
  subtitle: string;
  bgOuter: string;
  bgInner: string;
  borderColor: string;
  accentPrimary: string;
  accentSecondary: string;
  defaultTextColor: string;
  mutedTextColor: string;
  badgeBg: string;
  isDark: boolean;
  motif: 'floral' | 'lavender' | 'classic' | 'confetti' | 'midnight' | 'polaroid' | 'social';
}

export type CardStickerType =
  | 'cake'
  | 'balloon'
  | 'heart'
  | 'sparkles'
  | 'party-hat'
  | 'gift'
  | 'crown'
  | 'blossom'
  | 'star'
  | 'confetti';

export interface CardStickerOption {
  type: CardStickerType;
  label: string;
  defaultScale: number;
  defaultRotation: number;
}

export interface CardStickerInstance {
  id: string;
  type: CardStickerType;
  x: number; // logical card X coordinate (0..CARD_WIDTH)
  y: number; // logical card Y coordinate (0..CARD_HEIGHT)
  scale: number; // 0.5..2.0
  rotation: number; // degrees (-45..45)
}

export interface CardPhotoTransform {
  zoom: number;
  offsetX: number; // normalized fraction of photo frame width (-1..1)
  offsetY: number; // normalized fraction of photo frame height (-1..1)
}

export interface CardCustomizationState {
  templateId: string;
  greeting: string;
  name: string;
  ageBadge: string;
  message: string;
  signature: string;
  fontId: CardFontId;
  textColor: string;
  cropShape: CardCropShape;
  showEmblem: boolean;
  photoTransform: CardPhotoTransform;
  stickers: CardStickerInstance[];
}
