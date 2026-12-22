import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/src/lib/cn';
import { Container } from './Container';

export type SectionTone = 'cream' | 'surface' | 'pink' | 'lavender';

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  tone?: SectionTone;
  bordered?: boolean;
  children: ReactNode;
}

const sectionTones: Record<SectionTone, string> = {
  cream: 'bg-cream',
  surface: 'bg-surface',
  pink: 'bg-soft-pink/45',
  lavender: 'bg-lavender/55',
};

/**
 * Consistent vertical spacing band for mobile-first sections.
 */
export function Section({
  tone = 'cream',
  bordered = false,
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(
        'w-full py-14 sm:py-20 lg:py-24 scroll-mt-20',
        sectionTones[tone],
        bordered && 'border-t border-line',
        className
      )}
      {...props}
    >
      <Container>{children}</Container>
    </section>
  );
}
