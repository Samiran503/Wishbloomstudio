import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/src/lib/cn';

export type CardTone = 'default' | 'warm' | 'pink' | 'lavender';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  padded?: boolean;
  children: ReactNode;
}

const toneStyles: Record<CardTone, string> = {
  default: 'bg-surface border border-line',
  warm: 'bg-surface-warm border border-line',
  pink: 'bg-soft-pink/70 border border-rose-petal/35',
  lavender: 'bg-lavender/80 border border-ink/10',
};

/**
 * Single-elevation surface card following WishBloom's radius and border system.
 */
export function Card({
  tone = 'default',
  padded = true,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] transition-[transform,border-color,background-color] duration-200 ease-[var(--ease-smooth)]',
        toneStyles[tone],
        padded && 'p-6 sm:p-7',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
