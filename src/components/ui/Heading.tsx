import { cn } from '@/src/lib/cn';

export interface HeadingProps {
  as?: 'h1' | 'h2' | 'h3';
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}

const headingSizes = {
  h1: 'text-[clamp(2.25rem,4.8vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.03em]',
  h2: 'text-[clamp(1.625rem,2.8vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.025em]',
  h3: 'text-xl font-semibold leading-[1.25] tracking-[-0.015em]',
} as const;

/**
 * Semantic typographic heading block with optional quiet eyebrow and prose measure.
 */
export function Heading({
  as = 'h2',
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: HeadingProps) {
  const Tag = as;

  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        align === 'center' && 'items-center text-center',
        className
      )}
    >
      {eyebrow && (
        <p className="font-sans text-[13px] font-medium text-rose-deep tracking-[0.01em]">
          {eyebrow}
        </p>
      )}
      <Tag className={cn('font-display text-ink', headingSizes[as])}>{title}</Tag>
      {description && (
        <p
          className={cn(
            'font-sans text-[15px] sm:text-base text-ink-muted leading-[1.65]',
            align === 'center' ? 'max-w-[58ch]' : 'max-w-[62ch]'
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
