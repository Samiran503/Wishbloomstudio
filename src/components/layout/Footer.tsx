import { siteConfig } from '@/src/config/site';
import { BrandMark } from '@/src/components/ui';
import { Container } from './Container';

/**
 * Quiet editorial footer mirroring primary navigation and brand details.
 */
export function Footer() {
  const year = new Date().getFullYear();

  const handleNavClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer className="w-full border-t border-line bg-surface py-12">
      <Container>
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2.5 max-w-sm">
            <BrandMark size="md" />
            <p className="font-sans text-sm text-ink-muted leading-relaxed">
              {siteConfig.tagline}
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-3"
          >
            {siteConfig.navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(event) => handleNavClick(event, item.href)}
                className="font-sans text-sm text-ink-muted hover:text-ink transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-10 pt-6 border-t border-line flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[13px] text-ink-muted">
          <p>© {year} {siteConfig.name}. All rights reserved.</p>
          <p>{siteConfig.description}</p>
        </div>
      </Container>
    </footer>
  );
}
