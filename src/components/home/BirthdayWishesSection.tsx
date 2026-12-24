import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Heart,
  Home,
  MessageCircle,
  Star,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Section } from '@/src/components/layout';
import { Card, Heading } from '@/src/components/ui';
import {
  birthdayWishes,
  wishCategories,
  wishCategoryCards,
} from '@/src/data/homepage';
import { cn } from '@/src/lib/cn';
import {
  buildWhatsAppShareUrl,
  copyToClipboard,
  formatPersonalizedWish,
} from '@/src/lib/share';
import { playSoftChime } from '@/src/lib/sound';
import { trackAnalyticsEvent } from '@/src/lib/analytics';
import type { BirthdayWish, WishCategory } from '@/src/types';

const categoryIcons: Record<string, typeof Users> = {
  Friends: Users,
  Family: Home,
  'Best Friend': Star,
  'Someone Special': Heart,
};

function WishCard({
  wish,
  recipientName,
}: {
  wish: BirthdayWish;
  recipientName: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const personalizedText = formatPersonalizedWish(wish.message, recipientName);
  const whatsappUrl = buildWhatsAppShareUrl(personalizedText);

  const handleCopy = async () => {
    const ok = await copyToClipboard(personalizedText);
    if (ok) {
      playSoftChime();
      setCopied(true);
      void trackAnalyticsEvent('wish_copy', { detail: wish.category });
    }
  };

  return (
    <Card
      tone={wish.tone}
      className="flex h-full flex-col justify-between gap-6 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-line-strong"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
          <span className="text-rose-deep">{wish.category}</span>
          <span aria-hidden="true">·</span>
          <span>{wish.recipientLabel}</span>
        </div>

        <h3 className="font-display text-xl font-semibold text-ink leading-snug">
          {wish.title}
        </h3>

        <p className="font-sans text-[15px] leading-[1.68] text-ink/90">
          {recipientName.trim() && (
            <span className="block mb-1.5 font-medium text-rose-deep">
              Dear {recipientName.trim()},
            </span>
          )}
          {wish.message}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-line">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy "${wish.title}" birthday message`}
          className={cn(
            'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 py-2 font-sans text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150',
            copied
              ? 'bg-ink text-cream'
              : 'bg-surface border border-line-strong text-ink hover:bg-soft-pink/70'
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
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share "${wish.title}" on WhatsApp`}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 py-2 font-sans text-[13px] font-medium text-ink whitespace-nowrap shrink-0 hover:bg-gold/30 transition-colors duration-150 border border-gold/55 bg-gold/20"
        >
          <MessageCircle className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>
    </Card>
  );
}

/**
 * Explore Birthday Wishes section featuring the 4 requested category cards
 * connected directly to the preserved, filterable Birthday Wishes gallery.
 */
export function BirthdayWishesSection() {
  const [activeCategory, setActiveCategory] = useState<WishCategory>('All');
  const [recipientName, setRecipientName] = useState('');

  const filteredWishes = useMemo(() => {
    if (activeCategory === 'All') return birthdayWishes;
    return birthdayWishes.filter((wish) => wish.category === activeCategory);
  }, [activeCategory]);

  const handleSelectCategoryCard = (category: Exclude<WishCategory, 'All'>) => {
    setActiveCategory(category);
    const listEl = document.getElementById('wishes-collection');
    if (listEl) {
      listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <Section id="wishes" tone="surface" bordered>
      <div className="flex flex-col gap-10">
        <Heading
          eyebrow="Explore Birthday Wishes"
          title="Find the right words for everyone you celebrate"
          description="Select a collection below to jump straight to wishes crafted for that special relationship."
        />

        {/* 4 Category Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {wishCategoryCards.map((card) => {
            const Icon = categoryIcons[card.category] ?? Heart;
            const isSelected = activeCategory === card.category;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectCategoryCard(card.category)}
                className={cn(
                  'group flex h-full flex-col justify-between gap-6 rounded-[var(--radius-lg)] border p-6 text-left cursor-pointer transition-[transform,border-color,box-shadow] duration-200 ease-[var(--ease-smooth)] hover:-translate-y-1 hover:shadow-[var(--shadow-soft)]',
                  card.tone === 'pink' && 'bg-soft-pink/65 border-rose-petal/35',
                  card.tone === 'lavender' && 'bg-lavender/75 border-ink/10',
                  card.tone === 'warm' && 'bg-surface-warm border-line',
                  card.tone === 'default' && 'bg-cream border-line',
                  isSelected && 'border-ink ring-1 ring-ink/15'
                )}
              >
                <div className="flex flex-col gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-surface border border-line text-rose-deep">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg font-semibold leading-snug text-ink">
                    {card.title}
                  </h3>
                  <p className="font-sans text-[13px] leading-relaxed text-ink-muted">
                    {card.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 font-sans text-[13px] font-medium text-ink">
                  <span>View wishes</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Preserved Interactive Birthday Wishes Collection */}
        <div
          id="wishes-collection"
          className="scroll-mt-24 pt-10 border-t border-line flex flex-col gap-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-1.5">
              <h3 className="font-display text-2xl font-semibold text-ink">
                {activeCategory === 'All'
                  ? 'All Curated Birthday Wishes'
                  : `Birthday Wishes · ${activeCategory}`}
              </h3>
              <p className="font-sans text-sm text-ink-muted">
                Personalize with a name, copy in one tap, or share straight to WhatsApp.
              </p>
            </div>

            <div className="flex flex-col gap-1.5 w-full sm:w-72 shrink-0">
              <label
                htmlFor="recipient-name"
                className="font-sans text-xs font-medium text-ink-muted"
              >
                Personalize for (optional)
              </label>
              <div className="relative flex items-center">
                <UserRound
                  className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  placeholder="e.g. Maya"
                  maxLength={40}
                  className="h-11 w-full rounded-[var(--radius-md)] border border-line-strong bg-cream pl-9 pr-9 font-sans text-sm text-ink placeholder:text-ink-muted/70 transition-colors focus:border-rose-deep focus:outline-none"
                />
                {recipientName && (
                  <button
                    type="button"
                    onClick={() => setRecipientName('')}
                    aria-label="Clear recipient name"
                    className="absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-soft-pink/70 hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter birthday wishes by category"
              className="flex flex-wrap items-center gap-1.5 rounded-[var(--radius-md)] border border-line bg-cream p-1.5"
            >
              {wishCategories.map((category) => {
                const isSelected = activeCategory === category;
                return (
                  <button
                    key={category}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => setActiveCategory(category)}
                    className={cn(
                      'min-h-9 rounded-[var(--radius-sm)] px-3.5 py-1.5 font-sans text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150',
                      isSelected
                        ? 'bg-ink text-cream'
                        : 'text-ink-muted hover:text-ink hover:bg-soft-pink/60'
                    )}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <p className="font-sans text-[13px] text-ink-muted tabular-nums">
              Showing {filteredWishes.length}{' '}
              {filteredWishes.length === 1 ? 'wish' : 'wishes'}
            </p>
          </div>

          {filteredWishes.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredWishes.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  recipientName={recipientName}
                />
              ))}
            </div>
          ) : (
            <Card tone="warm" className="text-center py-12 flex flex-col items-center gap-4">
              <p className="font-display text-lg font-semibold text-ink">
                No wishes found in this category.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('All')}
                className="font-sans text-sm font-medium text-rose-deep underline underline-offset-4 cursor-pointer"
              >
                Show all wishes
              </button>
            </Card>
          )}
        </div>
      </div>
    </Section>
  );
}
