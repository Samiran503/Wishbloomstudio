import type { NavItem } from '@/src/types';

/**
 * Centralized site metadata, brand asset path, and navigation configuration for WishBloom Studio.
 */
export const BRAND_LOGO_URL =
  '/assets/aistudio/Beige_and_Black_Elegant_Real_Estate_Logo_20261223_120053_0000_53fd64cb.png';

export const siteConfig = {
  name: 'WishBloom Studio',
  tagline: 'A little place where every birthday becomes special.',
  description:
    'Create personalized birthday cards with your own photo, explore thoughtful wishes, delightful digital gifts and magical surprises.',
  navItems: [
    { label: 'Card Maker', href: '#studio' },
    { label: 'Birthday Wishes', href: '#wishes' },
    { label: 'Digital Gifts', href: '#gifts' },
    { label: 'Surprises', href: '#surprises' },
    { label: 'Highlights', href: '#home' },
  ] satisfies NavItem[],
} as const;
