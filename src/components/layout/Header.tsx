import { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { siteConfig } from '@/src/config/site';
import { useAuth } from '@/src/context/AuthContext';
import { cn } from '@/src/lib/cn';
import { BrandMark, Button, SoundToggle } from '@/src/components/ui';
import { Container } from './Container';

interface HeaderProps {
  onOpenAdmin?: () => void;
}

/**
 * Responsive sticky navigation bar for WishBloom Studio.
 * Matches the compact mobile-friendly header with logo on the left,
 * golden Browse Wishes action, sound toggle, optional Google Sign-In,
 * and mobile menu button on the right.
 */
export function Header({ onOpenAdmin }: HeaderProps) {
  const { user, isAdmin, signingIn, signInWithGoogle, signOutUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>('#studio');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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

  useEffect(() => {
    const sectionIds = siteConfig.navItems.map((item) => item.href.replace('#', ''));
    const handleScroll = () => {
      const scrollPos = window.scrollY + 130;
      let current = '#studio';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = `#${id}`;
        }
      }
      setActiveHref(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (href: string) => {
    setMobileOpen(false);
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const userInitial = (user?.displayName ?? user?.email ?? 'U').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-cream/95 backdrop-blur-md">
      <Container>
        <div className="flex h-16 sm:h-[var(--wb-header-height)] items-center justify-between gap-3 sm:gap-5">
          {/* Zone 1: WishBloom Studio logo */}
          <a
            href="#studio"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection('#studio');
            }}
            aria-label="WishBloom Studio Home"
            className="inline-flex items-center whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-80"
          >
            <BrandMark size="md" className="text-[16px] sm:text-lg" />
          </a>

          {/* Zone 2: Primary navigation links (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6"
          >
            {siteConfig.navItems.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(event) => {
                    event.preventDefault();
                    scrollToSection(item.href);
                  }}
                  className={cn(
                    'relative font-sans text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150',
                    'after:absolute after:left-0 after:-bottom-1 after:h-px after:bg-rose-deep after:transition-[width] after:duration-200',
                    isActive
                      ? 'text-ink after:w-full'
                      : 'text-ink-muted hover:text-ink after:w-0 hover:after:w-full'
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Golden Browse Wishes CTA + sound toggle + optional account + mobile menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('#wishes')}
              className="hidden sm:inline-flex min-h-9 items-center justify-center rounded-[var(--radius-sm)] bg-[#FA7518] px-3.5 py-1.5 font-sans text-[13px] font-semibold text-ink whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#E5660E]"
            >
              Browse Wishes
            </button>

            <SoundToggle className="h-9 w-9 border-line bg-surface/90" />

            {/* Optional Google Sign-In / Account Menu */}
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
                className="hidden sm:inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-3 py-1.5 font-sans text-[13px] font-medium text-ink whitespace-nowrap shrink-0 cursor-pointer hover:bg-soft-pink/55 disabled:opacity-60 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{signingIn ? '...' : 'Sign In'}</span>
              </button>
            )}

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-ink hover:bg-soft-pink/70 transition-colors duration-150 cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </Container>

      {/* Mobile navigation drawer */}
      <div
        id="mobile-navigation"
        className={cn(
          'lg:hidden border-t border-line bg-cream overflow-hidden transition-[max-height,opacity] duration-200 ease-[var(--ease-smooth)]',
          mobileOpen ? 'max-h-[34rem] opacity-100' : 'max-h-0 opacity-0 border-t-0 pointer-events-none'
        )}
      >
        <Container className="py-4 flex flex-col gap-1">
          {siteConfig.navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(event) => {
                event.preventDefault();
                scrollToSection(item.href);
              }}
              className={cn(
                'flex min-h-11 items-center rounded-[var(--radius-sm)] px-3 font-sans text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                activeHref === item.href
                  ? 'bg-soft-pink/75 text-ink'
                  : 'text-ink-muted hover:bg-soft-pink/50 hover:text-ink'
              )}
            >
              {item.label}
            </a>
          ))}

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="flex min-h-11 items-center gap-2 rounded-[var(--radius-sm)] bg-[#FFF3E8] px-3 font-sans text-sm font-semibold text-[#1F1B18] border border-[#C2410C]/25 cursor-pointer text-left mt-1"
            >
              <ShieldCheck className="h-4 w-4 text-[#C2410C]" aria-hidden="true" />
              <span>Admin Panel</span>
            </button>
          )}

          <div className="pt-3 mt-1 border-t border-line flex flex-col gap-2">
            <Button
              size="md"
              variant="gold"
              className="w-full bg-[#FA7518] hover:bg-[#E5660E]"
              onClick={() => scrollToSection('#wishes')}
            >
              Browse Wishes
            </Button>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOutUser();
                }}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-3 py-2 font-sans text-sm font-medium text-ink cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out ({user.displayName ?? user.email})</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setMobileOpen(false);
                  void signInWithGoogle();
                }}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-3 py-2 font-sans text-sm font-medium text-ink cursor-pointer disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google (Optional)'}</span>
              </button>
            )}
          </div>
        </Container>
      </div>
    </header>
  );
}
