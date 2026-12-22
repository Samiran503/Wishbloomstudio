import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import { isSoundEnabled, subscribeSound, toggleSound } from '@/src/lib/sound';

export interface SoundToggleProps {
  className?: string;
}

/**
 * Compact accessible Sound On / Off toggle synced across header and mobile views.
 */
export function SoundToggle({ className }: SoundToggleProps) {
  const enabled = useSyncExternalStore(
    subscribeSound,
    isSoundEnabled,
    () => true
  );

  return (
    <button
      type="button"
      onClick={() => toggleSound()}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute celebration sounds' : 'Enable celebration sounds'}
      title={enabled ? 'Sound on — click to mute' : 'Sound muted — click to enable'}
      className={cn(
        'inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-line-strong bg-surface text-ink cursor-pointer shrink-0',
        'transition-colors duration-150 hover:bg-soft-pink/60',
        !enabled && 'text-ink-muted',
        className
      )}
    >
      {enabled ? (
        <Volume2 className="h-4 w-4 text-rose-deep" aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
