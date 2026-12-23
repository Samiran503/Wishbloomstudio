import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { siteConfig } from '@/src/config/site';
import { cn } from '@/src/lib/cn';
import { BrandMark, Button, SoundToggle } from '@/src/components/ui';
import { Container } from './Container';

/**
 * Responsive sticky navigation bar for WishBloom Studio.
 * Matches the compact mobile-friendly header with logo on the left,
 * golden Browse Wishes action, sound toggle, and menu button on the right.
 */
export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>('#studio');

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

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-cream/95 backdrop-blur-md">
      <Container>
        <div className="flex h-16 sm:h-[var(--wb-header-height)] items-center justify-between gap-3 sm:gap-6">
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

          {/* Zone 3: Golden Browse Wishes CTA + sound toggle + mobile menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('#wishes')}
              className="hidden sm:inline-flex min-h-9 items-center justify-center rounded-[var(--radius-sm)] bg-[#E7C278] px-3.5 py-1.5 font-sans text-[13px] font-semibold text-ink whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#DEB462]"
            >
              Browse Wishes
            </button>

            <SoundToggle className="h-9 w-9 border-line bg-surface/90" />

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
          mobileOpen ? 'max-h-[26rem] opacity-100' : 'max-h-0 opacity-0 border-t-0 pointer-events-none'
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
          <div className="pt-3 mt-1 border-t border-line">
            <Button
              size="md"
              variant="gold"
              className="w-full bg-[#E7C278] hover:bg-[#DEB462]"
              onClick={() => scrollToSection('#wishes')}
            >
              Browse Wishes
            </Button>
          </div>
        </Container>
      </div>
    </header>
  );
}
