import { useEffect, useState } from 'react';
import { Check, Copy, Gift, MessageCircle, RotateCcw } from 'lucide-react';
import { Section } from '@/src/components/layout';
import { Button, Heading } from '@/src/components/ui';
import { digitalGifts } from '@/src/data/homepage';
import { cn } from '@/src/lib/cn';
import { launchConfettiFromElement } from '@/src/lib/confetti';
import { buildWhatsAppShareUrl, copyToClipboard } from '@/src/lib/share';
import { playGiftOpen } from '@/src/lib/sound';
import { trackAnalyticsEvent } from '@/src/lib/analytics';
import type { DigitalGift } from '@/src/types';

const surfaceMap = {
  default: 'bg-surface border-line',
  warm: 'bg-surface-warm border-line',
  pink: 'bg-soft-pink/55 border-rose-petal/35',
  lavender: 'bg-lavender/60 border-ink/10',
} as const;

function GiftCard({
  gift,
  isOpened,
  onToggle,
}: {
  gift: DigitalGift;
  isOpened: boolean;
  onToggle: (buttonEl: HTMLElement | null) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const shareText = `${gift.surpriseHeading}\n\n${gift.surpriseMessage}\n\n${gift.tokenNote}\n\n— Sent with WishBloom`;
  const whatsappUrl = buildWhatsAppShareUrl(shareText);

  const handleCopy = async () => {
    const ok = await copyToClipboard(shareText);
    if (ok) {
      setCopied(true);
    }
  };

  return (
    <article
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-[var(--radius-xl)] border transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[var(--shadow-soft)]',
        surfaceMap[gift.surfaceTone]
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-cream">
        {imageFailed ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-soft-pink via-cream to-lavender p-6 text-center">
            <Gift className="h-10 w-10 text-rose-deep" aria-hidden="true" />
            <p className="font-display text-lg font-semibold text-ink">{gift.title}</p>
          </div>
        ) : (
          <img
            src={gift.image}
            alt={gift.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className={cn(
              'h-full w-full object-cover transition-transform duration-500 ease-[var(--ease-smooth)]',
              isOpened ? 'scale-[1.03]' : 'hover:scale-[1.02]'
            )}
          />
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-7">
        <div className="flex flex-col gap-2">
          <p className="font-sans text-xs font-medium text-rose-deep">
            {gift.occasion}
          </p>
          <h3 className="font-display text-2xl font-semibold text-ink leading-snug">
            {gift.title}
          </h3>
          <p className="font-sans text-sm text-ink-muted leading-relaxed">
            {gift.subtitle}
          </p>

          {isOpened && (
            <div className="wb-reveal mt-3 pt-4 border-t border-line flex flex-col gap-2">
              <p className="font-display text-lg font-semibold text-ink">
                {gift.surpriseHeading}
              </p>
              <p className="font-sans text-[15px] leading-[1.65] text-ink/90">
                {gift.surpriseMessage}
              </p>
              <p className="pt-1 font-sans text-[13px] font-medium text-gold-deep">
                {gift.tokenNote}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-line">
          {isOpened ? (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className={cn(
                  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 py-2 font-sans text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150',
                  copied
                    ? 'bg-ink text-cream'
                    : 'bg-surface border border-line-strong text-ink hover:bg-soft-pink/60'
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
                    <span>Copy Note</span>
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 py-2 font-sans text-[13px] font-medium text-ink whitespace-nowrap shrink-0 bg-gold/25 border border-gold/55 hover:bg-gold/35 transition-colors duration-150"
              >
                <MessageCircle className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={(event) => onToggle(event.currentTarget)}
                className="ml-auto inline-flex min-h-10 items-center gap-1.5 px-2 font-sans text-[13px] font-medium text-ink-muted hover:text-ink cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Wrap Again</span>
              </button>
            </>
          ) : (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Gift className="h-4 w-4" />}
              onClick={(event) => onToggle(event.currentTarget)}
              className="w-full sm:w-auto"
            >
              Open Gift
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Interactive Digital Gifts grid with custom gouache illustrations and click-to-reveal notes.
 */
export function DigitalGiftsSection() {
  const [openedIds, setOpenedIds] = useState<string[]>([]);

  const handleToggleGift = (giftId: string, buttonEl: HTMLElement | null) => {
    setOpenedIds((prev) => {
      if (prev.includes(giftId)) {
        return prev.filter((id) => id !== giftId);
      }
      playGiftOpen();
      launchConfettiFromElement(buttonEl, 'gold-rose', 52, true);
      void trackAnalyticsEvent('gift_open', { detail: giftId });
      return [...prev, giftId];
    });
  };

  return (
    <Section id="gifts" tone="pink" bordered>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-10">
        <Heading
          eyebrow="Digital Gifts"
          title="Illustrated keepsakes you can open and share"
          description="Tap any gift card to unwrap a hidden birthday note and keepsake token, complete with confetti."
        />

        <div className="flex items-center gap-4 shrink-0 text-[13px] text-ink-muted">
          <span className="tabular-nums">
            {openedIds.length} of {digitalGifts.length} opened
          </span>
          {openedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setOpenedIds([])}
              className="font-medium text-rose-deep underline underline-offset-4 hover:text-ink cursor-pointer whitespace-nowrap"
            >
              Reset all
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-7">
        {digitalGifts.map((gift) => (
          <GiftCard
            key={gift.id}
            gift={gift}
            isOpened={openedIds.includes(gift.id)}
            onToggle={(el) => handleToggleGift(gift.id, el)}
          />
        ))}
      </div>
    </Section>
  );
}
