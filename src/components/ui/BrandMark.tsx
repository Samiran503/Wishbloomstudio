import { useState } from 'react';
import { BRAND_LOGO_URL } from '@/src/config/site';
import { cn } from '@/src/lib/cn';

export interface BrandMarkProps {
  className?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const badgeSizes = {
  sm: 'h-8 w-[84px] rounded-[7px]',
  md: 'h-9 w-[100px] sm:h-10 sm:w-[114px] rounded-[9px]',
  lg: 'h-12 w-[138px] rounded-[11px]',
} as const;

const textSizes = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
} as const;

/**
 * WishBloom Studio brand mark showcasing the uploaded orange & obsidian wordmark logo.
 * Uses a clean horizontal crop framing the full "WISHBLOOM STUDIO" lettering.
 */
export function BrandMark({
  className,
  showIcon = true,
  size = 'md',
}: BrandMarkProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  if (showIcon && !logoFailed) {
    return (
      <span
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#fa7518] shadow-[0_2px_10px_rgba(250,117,24,0.24)] border border-[#e3640e]/35',
          badgeSizes[size],
          className
        )}
      >
        <img
          src={BRAND_LOGO_URL}
          alt="WishBloom Studio"
          referrerPolicy="no-referrer"
          onError={() => setLogoFailed(true)}
          className="h-full w-full object-cover object-center scale-[1.16]"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-display font-semibold tracking-tight text-ink whitespace-nowrap shrink-0',
        textSizes[size],
        className
      )}
    >
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#fa7518] text-xs font-bold text-[#1f1b18]">
        W
      </span>
      <span>WishBloom Studio</span>
    </span>
  );
}
