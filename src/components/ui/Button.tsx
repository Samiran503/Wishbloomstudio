import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/src/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'rose' | 'gold' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-cream hover:bg-[#332c26] active:scale-[0.99]',
  secondary:
    'bg-surface text-ink border border-line-strong hover:bg-soft-pink/70 active:scale-[0.99]',
  rose: 'bg-brand text-ink hover:bg-[#e8670e] active:scale-[0.99]',
  gold: 'bg-gold text-ink hover:bg-[#e8a735] active:scale-[0.99]',
  ghost: 'bg-transparent text-ink hover:bg-soft-pink/70 active:scale-[0.99]',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 py-2 text-[13px] gap-1.5 rounded-[var(--radius-sm)]',
  md: 'min-h-11 px-5 py-2.5 text-sm gap-2 rounded-[var(--radius-md)]',
  lg: 'min-h-12 px-6 py-3 text-[15px] gap-2 rounded-[var(--radius-md)]',
};

/**
 * Reusable accessible button primitive styled with WishBloom Studio orange theme tokens.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  leftIcon,
  rightIcon,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-sans font-medium whitespace-nowrap shrink-0 cursor-pointer',
        'transition-[background-color,color,transform,border-color] duration-200 ease-[var(--ease-smooth)]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {leftIcon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {leftIcon}
        </span>
      )}
      <span>{children}</span>
      {rightIcon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {rightIcon}
        </span>
      )}
    </button>
  );
}
