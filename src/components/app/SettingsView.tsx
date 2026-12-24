import { useEffect, useState } from 'react';
import {
  ChevronRight,
  Gift,
  Heart,
  LogIn,
  LogOut,
  Music,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BrandMark } from '@/src/components/ui';
import { useAuth } from '@/src/context/AuthContext';
import {
  isMelodyPlaying,
  isSoundEnabled,
  playBirthdayMelody,
  setSoundEnabled,
  subscribeMelody,
  subscribeSound,
  stopBirthdayMelody,
} from '@/src/lib/sound';
import { cn } from '@/src/lib/cn';

interface SettingsViewProps {
  onOpenAdmin: () => void;
  onGoToTemplates: () => void;
  onGoToStudio: () => void;
}

/**
 * Clean mobile-first Settings & Account tab for WishBloom Studio.
 * Houses sound toggle, optional Google Sign-In, Admin Panel shortcut
 * (strictly admin-only), and quick app navigation.
 */
export function SettingsView({
  onOpenAdmin,
  onGoToTemplates,
  onGoToStudio,
}: SettingsViewProps) {
  const { user, isAdmin, signingIn, authError, signInWithGoogle, signOutUser } = useAuth();
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [playingTune, setPlayingTune] = useState<boolean>(() => isMelodyPlaying());

  useEffect(() => {
    const unsubSound = subscribeSound(setSoundOn);
    const unsubMelody = subscribeMelody(setPlayingTune);
    return () => {
      unsubSound();
      unsubMelody();
    };
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
  };

  const handleToggleTune = () => {
    if (playingTune) {
      stopBirthdayMelody();
      return;
    }
    playBirthdayMelody();
  };

  const userInitial = (user?.displayName ?? user?.email ?? 'U').charAt(0).toUpperCase();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-5 pb-10 sm:px-6 sm:pt-8 flex flex-col gap-5">
      <h1 className="font-display text-[30px] sm:text-4xl font-bold tracking-[-0.03em] text-ink leading-none">
        Settings
      </h1>

      {/* Brand Card */}
      <div className="rounded-[20px] border border-line bg-white p-5 flex items-center gap-4 shadow-[0_8px_24px_-16px_rgba(31,27,24,0.14)]">
        <BrandMark size="md" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-semibold text-ink">WishBloom Studio</p>
          <p className="font-sans text-xs text-ink-muted leading-snug">
            A little place where every birthday becomes special.
          </p>
        </div>
      </div>

      {/* Account Section (Optional Google Login) */}
      <section className="flex flex-col gap-2">
        <h2 className="px-1 font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Account (Optional)
        </h2>
        <div className="rounded-[20px] border border-line bg-white overflow-hidden shadow-[0_8px_24px_-16px_rgba(31,27,24,0.14)]">
          {user ? (
            <div className="p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 rounded-full object-cover border border-line shrink-0"
                  />
                ) : (
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-soft-pink text-sm font-semibold text-ink shrink-0">
                    {userInitial}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-semibold text-ink truncate">
                    {user.displayName ?? 'WishBloom Member'}
                  </p>
                  <p className="font-sans text-xs text-ink-muted truncate">{user.email}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-line">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="flex min-h-11 w-full items-center justify-between rounded-[12px] bg-[#1F1B18] px-4 py-2.5 text-left text-sm font-medium text-white cursor-pointer hover:bg-[#332C26]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[#FA7518]" aria-hidden="true" />
                      <span>Open Admin Panel</span>
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-70" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[12px] border border-line bg-cream px-4 py-2 font-sans text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 flex flex-col gap-3">
              <p className="font-sans text-xs text-ink-muted leading-relaxed">
                You don&apos;t need an account to create, download, or share birthday cards. Sign in
                with Google only if you want to stay signed in.
              </p>
              {authError && (
                <p className="font-sans text-xs font-medium text-[#C2410C]">{authError}</p>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-[#FA7518] px-4 py-2.5 font-sans text-sm font-semibold text-[#1F1B18] cursor-pointer hover:bg-[#E5660E] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Sound & Celebration Preferences */}
      <section className="flex flex-col gap-2">
        <h2 className="px-1 font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Sound &amp; Fun
        </h2>
        <div className="rounded-[20px] border border-line bg-white divide-y divide-line overflow-hidden shadow-[0_8px_24px_-16px_rgba(31,27,24,0.14)]">
          <button
            type="button"
            onClick={handleToggleSound}
            className="flex min-h-14 w-full items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-cream/60"
          >
            <span className="inline-flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-soft-pink text-[#C2410C]">
                {soundOn ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <span className="flex flex-col">
                <span className="font-sans text-sm font-medium text-ink">Sound Effects</span>
                <span className="font-sans text-xs text-ink-muted">
                  Chimes, confetti pops &amp; gift unwrap audio
                </span>
              </span>
            </span>
            <span
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                soundOn ? 'bg-[#FA7518]' : 'bg-[#DED6CD]'
              )}
            >
              <span
                className={cn(
                  'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
                  soundOn ? 'translate-x-5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleTune}
            className="flex min-h-14 w-full items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-cream/60"
          >
            <span className="inline-flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#FFF0DF] text-[#C2410C]">
                <Music className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-sans text-sm font-medium text-ink">
                  {playingTune ? 'Stop Birthday Tune' : 'Play Birthday Tune'}
                </span>
                <span className="font-sans text-xs text-ink-muted">
                  Gentle music-box melody preview
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Quick Studio Links */}
      <section className="flex flex-col gap-2">
        <h2 className="px-1 font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Quick Access
        </h2>
        <div className="rounded-[20px] border border-line bg-white divide-y divide-line overflow-hidden shadow-[0_8px_24px_-16px_rgba(31,27,24,0.14)]">
          <button
            type="button"
            onClick={onGoToTemplates}
            className="flex min-h-13 w-full items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-cream/60"
          >
            <span className="inline-flex items-center gap-3 font-sans text-sm font-medium text-ink">
              <Gift className="h-4 w-4 text-[#C2410C]" aria-hidden="true" />
              <span>Browse All Templates</span>
            </span>
            <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onGoToStudio}
            className="flex min-h-13 w-full items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-cream/60"
          >
            <span className="inline-flex items-center gap-3 font-sans text-sm font-medium text-ink">
              <Sparkles className="h-4 w-4 text-[#C2410C]" aria-hidden="true" />
              <span>Open My Card Maker</span>
            </span>
            <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </button>
        </div>
      </section>

      <p className="pt-2 text-center font-sans text-xs text-ink-muted inline-flex items-center justify-center gap-1">
        <span>Made with</span>
        <Heart className="h-3 w-3 text-[#FA7518] fill-[#FA7518]" aria-hidden="true" />
        <span>by WishBloom Studio</span>
      </p>
    </div>
  );
}
