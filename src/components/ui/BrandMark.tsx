import { useState } from 'react';
import { BRAND_LOGO_URL } from '@/src/config/site';
import { cn } from '@/src/lib/cn';

export interface BrandMarkProps {
  className?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const iconSizes = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
} as const;

const textSizes = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
} as const;

/**
 * WishBloom emblem using the uploaded circular badge logo paired with the display wordmark.
 * Falls back cleanly to a geometric floral SVG if the image cannot load.
 */
export function BrandMark({
  className,
  showIcon = true,
  size = 'md',
}: BrandMarkProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 font-display font-semibold tracking-tight text-ink whitespace-nowrap shrink-0',
        textSizes[size],
        className
      )}
    >
      {showIcon &&
        (logoFailed ? (
          <svg
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className={cn(iconSizes[size], 'shrink-0')}
          >
            <path
              d="M16 4C18.6 8.2 18.6 12.6 16 15.8C13.4 12.6 13.4 8.2 16 4Z"
              fill="var(--wb-rose)"
            />
            <path
              d="M16 28C13.4 23.8 13.4 19.4 16 16.2C18.6 19.4 18.6 23.8 16 28Z"
              fill="var(--wb-rose)"
              fillOpacity="0.82"
            />
            <path
              d="M4 16C8.2 13.4 12.6 13.4 15.8 16C12.6 18.6 8.2 18.6 4 16Z"
              fill="var(--wb-gold)"
              fillOpacity="0.86"
            />
            <path
              d="M28 16C23.8 18.6 19.4 18.6 16.2 16C19.4 13.4 23.8 13.4 28 16Z"
              fill="var(--wb-gold)"
            />
            <circle cx="16" cy="16" r="2.75" fill="var(--wb-ink)" />
          </svg>
        ) : (
          <span
            className={cn(
              'relative inline-flex shrink-0 overflow-hidden rounded-full border border-rose-petal/50 bg-[#231438] shadow-[0_1px_6px_rgba(53,40,58,0.16)]',
              iconSizes[size]
            )}
          >
            <img
              src={BRAND_LOGO_URL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-full w-full object-cover scale-[1.12]"
            />
          </span>
        ))}
      <span>WishBloom Studio</span>
    </span>
  );
}
