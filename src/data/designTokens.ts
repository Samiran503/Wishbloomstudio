import type { ArchitectureFolder, ColorToken, TypographySample } from '@/src/types';

export const brandColorTokens: ColorToken[] = [
  {
    id: 'cream',
    name: 'Cream',
    hex: '#FFF9F0',
    cssVar: '--wb-cream',
    role: 'Primary Canvas',
    usage: 'Warm page background and airy reading surface',
    isDarkText: true,
  },
  {
    id: 'soft-pink',
    name: 'Soft Pink',
    hex: '#FCE4EC',
    cssVar: '--wb-soft-pink',
    role: 'Tinted Surface',
    usage: 'Gentle highlight bands, wish cards, and hover washes',
    isDarkText: true,
  },
  {
    id: 'lavender',
    name: 'Lavender',
    hex: '#EDE7F6',
    cssVar: '--wb-lavender',
    role: 'Calm Surface',
    usage: 'Balancing sections, gift frames, and subtle accents',
    isDarkText: true,
  },
  {
    id: 'rose',
    name: 'Rose',
    hex: '#E8A0BF',
    cssVar: '--wb-rose',
    role: 'Floral Accent',
    usage: 'Signature brand accents, soft borders, and interactive tints',
    isDarkText: true,
  },
  {
    id: 'gold',
    name: 'Gold',
    hex: '#D6AD60',
    cssVar: '--wb-gold',
    role: 'Celebration Accent',
    usage: 'Special highlights, ribbons, and celebratory moments',
    isDarkText: true,
  },
  {
    id: 'dark-text',
    name: 'Dark Text',
    hex: '#35283A',
    cssVar: '--wb-ink',
    role: 'Primary Ink',
    usage: 'Headlines, primary copy, and high-contrast buttons',
    isDarkText: false,
  },
];

export const typographySamples: TypographySample[] = [
  {
    id: 'display-hero',
    label: 'Display Heading',
    fontName: 'Outfit',
    weight: '600 SemiBold',
    sample: 'Every birthday deserves a moment that lingers.',
    sizeNote: 'clamp(2.25rem, 4.5vw, 3.75rem)',
    familyClass: 'font-display',
    textClass: 'text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.12] tracking-[-0.025em]',
  },
  {
    id: 'display-section',
    label: 'Section Heading',
    fontName: 'Outfit',
    weight: '600 SemiBold',
    sample: 'Crafted wishes, keepsake notes, and gentle surprises',
    sizeNote: 'clamp(1.5rem, 2.5vw, 2rem)',
    familyClass: 'font-display',
    textClass: 'text-[clamp(1.375rem,2.2vw,1.75rem)] font-semibold leading-[1.2] tracking-[-0.02em]',
  },
  {
    id: 'body-prose',
    label: 'Body Copy',
    fontName: 'Poppins',
    weight: '400 Regular',
    sample:
      'WishBloom pairs soft pastel warmth with crisp, effortless readability so every greeting feels handwritten and considered across phone, tablet, and desktop.',
    sizeNote: '15px–16px · line-height 1.65',
    familyClass: 'font-sans',
    textClass: 'text-[15px] sm:text-base font-normal leading-[1.65] text-ink-muted max-w-[62ch]',
  },
  {
    id: 'ui-control',
    label: 'UI & Navigation',
    fontName: 'Poppins',
    weight: '500 Medium',
    sample: 'Explore Wishes · Browse Gift Ideas · Create a Celebration',
    sizeNote: '13px–14px · single-line',
    familyClass: 'font-sans',
    textClass: 'text-sm font-medium leading-snug text-ink',
  },
];

export const projectStructure: ArchitectureFolder[] = [
  {
    path: 'src/components/layout/',
    purpose: 'Responsive Container, Section, Header, and Footer foundations',
  },
  {
    path: 'src/components/ui/',
    purpose: 'Reusable Button, Card, Heading, and BrandMark primitives',
  },
  {
    path: 'src/config/',
    purpose: 'Centralized site metadata, tagline, and navigation links',
  },
  {
    path: 'src/data/',
    purpose: 'Structured design token definitions and starter content',
  },
  {
    path: 'src/lib/',
    purpose: 'Shared helpers including the class composition utility',
  },
  {
    path: 'src/types/',
    purpose: 'Clean TypeScript interfaces prepared for future phases',
  },
];
