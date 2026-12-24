import { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { cn } from '@/src/lib/cn';
import { BrandMark, SoundToggle } from '@/src/components/ui';
import type { AppTab } from '@/src/components/app/BottomNav';
import { Container } from './Container';

interface HeaderProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onOpenAdmin?: () => void;
}

const navTabs: Array<{ id: AppTab; label: string }> = [
  { id: 'templates', label: 'Templates' },
  { id: 'studio', label: 'My Card' },
  { id: 'settings', label: 'Settings' },
];

/**
 * Minimal, clean sticky top header for WishBloom Studio.
 * Desktop shows the 3-tab app navigation; mobile keeps just the logo,
 * sound toggle, and optional account menu since navigation lives in BottomNav.
 */
export function Header({ activeTab, onChangeTab, onOpenAdmin }: HeaderProps) {
  const { user, isAdmin, signingIn, signInWithGoogle, signOutUser } = useAuth();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    if (accountMenuOpen) {
      document.addEventListener('mousedown', onClickOutside);
    }
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [accountMenuOpen]);

  const userInitial = (user?.displayName ?? user?.email ?? 'U').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line/80 bg-cream/95 backdrop-blur-md">
      <Container>
        <div className="flex h-14 sm:h-[var(--wb-header-height)] items-center justify-between gap-3 sm:gap-5">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onChangeTab('templates')}
            aria-label="WishBloom Studio Home"
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-85"
          >
            <BrandMark size="md" className="text-[15px] sm:text-lg" />
          </button>

          {/* Desktop 3-Tab App Navigation */}
          <nav
            aria-label="Primary app navigation"
            className="hidden lg:flex items-center gap-1 rounded-full border border-line bg-[#F4EFEA] p-1"
          >
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'min-h-9 rounded-full px-5 font-sans text-sm font-medium whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] duration-150',
                    isActive
                      ? 'bg-[#FA7518] text-[#1F1B18] font-semibold shadow-[0_4px_12px_-4px_rgba(250,117,24,0.5)]'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Sound Toggle + Optional Google Account */}
          <div className="flex items-center gap-2 shrink-0">
            <SoundToggle className="h-9 w-9 border-line bg-surface/90" />

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-label="Account menu"
                  aria-expanded={accountMenuOpen}
                  className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-line-strong bg-surface text-xs font-semibold text-ink cursor-pointer hover:border-[#C2410C] transition-colors"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{userInitial}</span>
                  )}
                </button>

                {accountMenuOpen && (
                  <div className="wb-reveal absolute right-0 mt-2 w-60 rounded-[var(--radius-lg)] border border-line bg-surface p-2 shadow-[0_12px_30px_-10px_rgba(31,27,24,0.2)] flex flex-col gap-1">
                    <div className="px-3 py-2 border-b border-line">
                      <p className="font-display text-sm font-semibold text-ink truncate">
                        {user.displayName ?? 'WishBloom Member'}
                      </p>
                      <p className="font-sans text-[11px] text-ink-muted truncate">
                        {user.email}
                      </p>
                    </div>

                    {isAdmin && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenAdmin();
                        }}
                        className="flex min-h-10 w-full items-center gap-2 rounded-[var(--radius-sm)] bg-[#FFF3E8] px-3 py-2 font-sans text-[13px] font-medium text-[#1F1B18] hover:bg-soft-pink/55 cursor-pointer text-left"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#C2410C]" aria-hidden="true" />
                        <span>Admin Panel</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        void signOutUser();
                      }}
                      className="flex min-h-10 w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 font-sans text-[13px] font-medium text-ink-muted hover:bg-cream hover:text-ink cursor-pointer text-left"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-2.5 sm:px-3 py-1.5 font-sans text-[12px] sm:text-[13px] font-medium text-ink whitespace-nowrap shrink-0 cursor-pointer hover:bg-soft-pink/55 disabled:opacity-60 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{signingIn ? '...' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </div>
      </Container>
    </header>
  );
}
