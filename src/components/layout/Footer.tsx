import { siteConfig } from '@/src/config/site';
import { BrandMark } from '@/src/components/ui';
import type { AppTab } from '@/src/components/app/BottomNav';
import { Container } from './Container';

interface FooterProps {
  onChangeTab?: (tab: AppTab) => void;
}

const footerTabs: Array<{ id: AppTab; label: string }> = [
  { id: 'templates', label: 'Templates' },
  { id: 'studio', label: 'My Card' },
  { id: 'settings', label: 'Settings' },
];

/**
 * Quiet editorial footer mirroring primary 3-tab app navigation and brand details.
 */
export function Footer({ onChangeTab }: FooterProps) {
  const year = new Date().getFullYear();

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
            {footerTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab?.(item.id)}
                className="font-sans text-sm text-ink-muted hover:text-ink transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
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
