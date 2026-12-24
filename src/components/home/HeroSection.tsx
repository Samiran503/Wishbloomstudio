import { useState } from 'react';
import { ArrowRight, CakeSlice, PartyPopper } from 'lucide-react';
import { Section } from '@/src/components/layout';
import { Button } from '@/src/components/ui';
import { siteConfig } from '@/src/config/site';
import { HERO_ILLUSTRATION } from '@/src/data/homepage';
import { launchConfettiFromElement } from '@/src/lib/confetti';

export interface HeroSectionProps {
  onExploreWishes: () => void;
  onDiscoverSurprises: () => void;
}

/**
 * Floating delicate birthday accents (balloons, blossoms, gift box) rendered in
 * WishBloom's pastel palette with subtle compositor-only floating motion.
 */
function FloatingHeroAccents() {
  return (
    <div aria-hidden="true" className="pointer-events-none select-none">
      {/* Pastel balloons drifting top-left */}
      <svg
        viewBox="0 0 88 120"
        fill="none"
        className="wb-float hidden sm:block absolute -top-6 -left-6 z-10 w-16 lg:w-20 drop-shadow-[0_6px_14px_rgba(31,27,24,0.1)]"
      >
        <path
          d="M29 56 Q27 86 38 112"
          stroke="#F5B749"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M58 68 Q56 90 42 112"
          stroke="#FA7518"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <ellipse cx="29" cy="30" rx="19" ry="24" fill="#FFECDC" stroke="#FA7518" strokeWidth="1.5" />
        <ellipse cx="23" cy="21" rx="4.5" ry="8" transform="rotate(-18 23 21)" fill="#FFFFFF" fillOpacity="0.6" />
        <path d="M26 54 L32 54 L29 58 Z" fill="#FA7518" />

        <ellipse cx="58" cy="45" rx="16" ry="20" fill="#FFE2C7" stroke="#F5B749" strokeWidth="1.4" />
        <ellipse cx="53" cy="37" rx="3.5" ry="6.5" transform="rotate(-16 53 37)" fill="#FFFFFF" fillOpacity="0.6" />
        <path d="M55 65 L61 65 L58 69 Z" fill="#F5B749" />
      </svg>

      {/* Miniature gift box resting bottom-right */}
      <svg
        viewBox="0 0 84 84"
        fill="none"
        className="hidden sm:block absolute -bottom-5 -right-4 z-10 w-16 lg:w-20 drop-shadow-[0_8px_16px_rgba(31,27,24,0.12)]"
      >
        <rect x="14" y="34" width="56" height="38" rx="7" fill="#FFE2C7" stroke="#1F1B18" strokeOpacity="0.16" strokeWidth="1.5" />
        <rect x="10" y="25" width="64" height="14" rx="5" fill="#FFECDC" stroke="#1F1B18" strokeOpacity="0.16" strokeWidth="1.5" />
        <rect x="37" y="25" width="10" height="47" fill="#F5B749" />
        <path
          d="M42 25 C31 24 23 14 29 10 C35 6 41 16 42 25 Z"
          fill="#FA7518"
          stroke="#1F1B18"
          strokeOpacity="0.16"
          strokeWidth="1.2"
        />
        <path
          d="M42 25 C53 24 61 14 55 10 C49 6 43 16 42 25 Z"
          fill="#FA7518"
          stroke="#1F1B18"
          strokeOpacity="0.16"
          strokeWidth="1.2"
        />
        <circle cx="42" cy="25" r="4" fill="#F5B749" />
      </svg>

      {/* Delicate blossom accent top-right */}
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="hidden sm:block absolute -top-4 right-8 z-10 w-9 opacity-90"
      >
        <circle cx="20" cy="11" r="6" fill="#FFECDC" />
        <circle cx="29" cy="18" r="6" fill="#FFECDC" />
        <circle cx="25.5" cy="28" r="6" fill="#F8D2DF" />
        <circle cx="14.5" cy="28" r="6" fill="#F8D2DF" />
        <circle cx="11" cy="18" r="6" fill="#FFECDC" />
        <circle cx="20" cy="20" r="4" fill="#F5B749" />
      </svg>
    </div>
  );
}

/**
 * WishBloom homepage hero with warm editorial birthday cake illustration,
 * subtle floating balloon/flower/gift accents, headline, and working CTAs.
 */
export function HeroSection({
  onExploreWishes,
  onDiscoverSurprises,
}: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Section
      id="home"
      tone="cream"
      bordered
      className="pt-14 pb-16 sm:pt-20 sm:pb-20 lg:pt-24 lg:pb-24"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col items-start gap-6">
          <p className="font-sans text-[13px] font-medium text-rose-deep tracking-[0.01em]">
            {siteConfig.tagline}
          </p>

          <h2 className="font-display text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
            Make Every Birthday Bloom!
          </h2>

          <p className="font-sans text-base sm:text-[17px] leading-[1.68] text-ink-muted max-w-[49ch]">
            Discover beautiful birthday wishes, thoughtful messages, delightful gifts
            and magical surprises for the people you love.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2 w-full sm:w-auto">
            <Button
              size="lg"
              variant="primary"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={onExploreWishes}
              className="w-full sm:w-auto"
            >
              Explore Wishes
            </Button>

            <Button
              size="lg"
              variant="secondary"
              leftIcon={<PartyPopper className="h-4 w-4 text-rose-deep" />}
              onClick={onDiscoverSurprises}
              className="w-full sm:w-auto"
            >
              Discover Surprises
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-[13px] text-ink-muted">
            <span>Balloons &amp; confetti</span>
            <span aria-hidden="true">·</span>
            <span>Curated wish categories</span>
            <span aria-hidden="true">·</span>
            <span>Instant WhatsApp sharing</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-[560px]">
            <FloatingHeroAccents />

            <button
              type="button"
              onClick={(event) =>
                launchConfettiFromElement(event.currentTarget, 'bloom', 68)
              }
              aria-label="Celebrate with confetti burst"
              className="group relative block w-full overflow-hidden rounded-[var(--radius-xl)] border border-line bg-surface-warm shadow-[var(--shadow-card)] cursor-pointer transition-transform duration-300 ease-[var(--ease-smooth)] hover:-translate-y-0.5 focus-visible:outline-2"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-cream">
                {imageFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-soft-pink via-cream to-lavender p-8 text-center">
                    <CakeSlice className="h-12 w-12 text-rose-deep" aria-hidden="true" />
                    <p className="font-display text-2xl font-semibold text-ink">
                      Make Every Birthday Bloom!
                    </p>
                  </div>
                ) : (
                  <img
                    src={HERO_ILLUSTRATION}
                    alt="Hand-painted birthday cake decorated with blush garden roses, pressed lavender, gold taper candles, and a flowing silk ribbon on warm cream paper."
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-smooth)] group-hover:scale-[1.025]"
                  />
                )}
              </div>
            </button>
          </div>
          <p className="mt-4 text-center lg:text-right font-sans text-xs text-ink-muted">
            Tap the illustration for a confetti shower
          </p>
        </div>
      </div>
    </Section>
  );
}
