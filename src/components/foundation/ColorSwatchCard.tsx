import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ColorToken } from '@/src/types';
import { cn } from '@/src/lib/cn';

export interface ColorSwatchCardProps {
  token: ColorToken;
  copyMode: 'hex' | 'var';
}

/**
 * Interactive color token swatch that copies either its hex value or CSS variable name.
 */
export function ColorSwatchCard({ token, copyMode }: ColorSwatchCardProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const valueToCopy = copyMode === 'hex' ? token.hex : `var(${token.cssVar})`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(valueToCopy);
      setCopied(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = valueToCopy;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${token.name} ${copyMode === 'hex' ? 'hex value' : 'CSS variable'} ${valueToCopy}`}
      className="group flex flex-col w-full text-left overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface cursor-pointer transition-[border-color,transform] duration-200 ease-[var(--ease-smooth)] hover:border-line-strong hover:-translate-y-0.5"
    >
      <div
        className="relative flex h-28 w-full items-end justify-between p-4 border-b border-line"
        style={{ backgroundColor: token.hex }}
      >
        <span
          className={cn(
            'font-sans text-[13px] font-medium tracking-[0.01em] tabular-nums',
            token.isDarkText ? 'text-ink' : 'text-cream'
          )}
        >
          {token.hex}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 font-sans text-xs font-medium transition-opacity duration-150',
            token.isDarkText ? 'text-ink' : 'text-cream',
            copied ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
          )}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-ink">
            {token.name}
          </h3>
          <span className="font-sans text-xs text-ink-muted whitespace-nowrap">
            {token.role}
          </span>
        </div>
        <p className="font-sans text-[13px] text-ink-muted leading-relaxed">
          {token.usage}
        </p>
        <p className="mt-1 pt-2 border-t border-line font-sans text-xs text-rose-deep tabular-nums">
          {token.cssVar}
        </p>
      </div>
    </button>
  );
}
