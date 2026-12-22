import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/src/lib/cn';

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/**
 * Responsive page width container capped at WishBloom's layout max-width.
 */
export function Container({ className, children, ...props }: ContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[var(--wb-container-max)] px-5 sm:px-6 lg:px-8',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
