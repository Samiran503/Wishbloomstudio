import { useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Crown,
  Gift,
  Heart,
  LayoutGrid,
  MessageCircle,
  Sparkles,
  Star,
} from 'lucide-react';
import { cardTemplates } from '@/src/data/cardTemplates';
import { birthdayWishes } from '@/src/data/homepage';
import { DigitalGiftsSection, SurprisesSection } from '@/src/components/home';
import { buildWhatsAppShareUrl, copyToClipboard } from '@/src/lib/share';
import { playSoftChime } from '@/src/lib/sound';
import { trackAnalyticsEvent } from '@/src/lib/analytics';
import { cn } from '@/src/lib/cn';
import type { CardTemplate } from '@/src/types';

type GalleryCategory = 'birthday' | 'all' | 'wishes' | 'gifts' | 'surprises';

const categoryTiles: Array<{
  id: GalleryCategory;
  label: string;
  icon: typeof Gift;
}> = [
  { id: 'birthday', label: 'Birthday', icon: Gift },
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'wishes', label: 'Wishes', icon: Heart },
  { id: 'gifts', label: 'Gifts', icon: Sparkles },
  { id: 'surprises', label: 'Surprises', icon: Star },
];

const templateCardStyles: Record<
  CardTemplate['motif'],
  { gradient: string; textClass: string; iconBg: string; sampleWish: string; Icon: typeof Gift }
> = {
  floral: {
    gradient: 'bg-gradient-to-br from-[#FF6E2E] via-[#FF8547] to-[#FFA76B]',
    textClass: 'text-white',
    iconBg: 'bg-white/20 text-white',
    sampleWish: 'Wishing you a day filled with love, laughter, and every joy blooming right on time.',
    Icon: Gift,
  },
  polaroid: {
    gradient: 'bg-gradient-to-br from-[#F78436] via-[#F59B56] to-[#F3B983]',
    textClass: 'text-white',
    iconBg: 'bg-white/20 text-white',
    sampleWish: 'A tilted instant photo frame taped on warm cream paper for unforgettable memories.',
    Icon: Camera,
  },
  lavender: {
    gradient: 'bg-gradient-to-br from-[#FF784E] via-[#FF936A] to-[#FFB38E]',
    textClass: 'text-white',
    iconBg: 'bg-white/20 text-white',
    sampleWish: 'Another year older, another year wiser, another year brighter and kinder.',
    Icon: Heart,
  },
  classic: {
    gradient: 'bg-gradient-to-br from-[#F29C2E] via-[#F5B047] to-[#F7C76F]',
    textClass: 'text-white',
    iconBg: 'bg-white/22 text-white',
    sampleWish: 'May your birthday be as warm, timeless, and special as you truly are!',
    Icon: Sparkles,
  },
  confetti: {
    gradient: 'bg-gradient-to-br from-[#FA7518] via-[#FB923C] to-[#FBBF24]',
    textClass: 'text-white',
    iconBg: 'bg-white/20 text-white',
    sampleWish: 'Cheers to cake, bright candles, golden confetti, and unforgettable smiles today!',
    Icon: Star,
  },
  midnight: {
    gradient: 'bg-gradient-to-br from-[#2C1E17] via-[#4A2512] to-[#C2410C]',
    textClass: 'text-[#FFFBF6]',
    iconBg: 'bg-[#FA7518]/30 text-[#FFE1C2]',
    sampleWish: 'Bold evening velvet touched with glowing orange & golden celebration stars.',
    Icon: Crown,
  },
  social: {
    gradient: 'bg-gradient-to-br from-[#E8A0BF] via-[#D6899E] to-[#B86B82]',
    textClass: 'text-white',
    iconBg: 'bg-white/20 text-white',
    sampleWish: 'Modern Instagram-style social card with like button, comments & bold typography.',
    Icon: Camera,
  },
};

interface TemplatesGalleryViewProps {
  activeTemplateId: string;
  onSelectTemplate: (templateId: string) => void;
  onUseWishInCard: (message: string) => void;
}

/**
 * Clean mobile-first Templates Gallery inspired by modern card apps,
 * styled in WishBloom Studio's warm orange & cream palette.
 */
export function TemplatesGalleryView({
  activeTemplateId,
  onSelectTemplate,
  onUseWishInCard,
}: TemplatesGalleryViewProps) {
  const [category, setCategory] = useState<GalleryCategory>('birthday');
  const [copiedWishId, setCopiedWishId] = useState<string | null>(null);

  const handleCopyWish = async (id: string, message: string, cat: string) => {
    const ok = await copyToClipboard(message);
    if (!ok) return;
    playSoftChime();
    setCopiedWishId(id);
    void trackAnalyticsEvent('wish_copy', { detail: cat });
    window.setTimeout(() => {
      setCopiedWishId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-5xl px-4 pt-5 pb-8 sm:px-6 sm:pt-8">
        {/* Bold Mobile-First App Heading */}
        <div className="mb-5 flex items-baseline justify-between gap-3">
          <h1 className="font-display text-[30px] sm:text-4xl font-bold tracking-[-0.03em] text-ink leading-none">
            Templates
          </h1>
          <span className="font-sans text-xs font-medium text-ink-muted tabular-nums">
            {category === 'wishes'
              ? `${birthdayWishes.length} wishes`
              : category === 'gifts'
                ? '4 gifts'
                : category === 'surprises'
                  ? 'Interactive'
                  : `${cardTemplates.length} designs`}
          </span>
        </div>

        {/* Horizontal Rounded Square Icon Category Tiles */}
        <div
          role="tablist"
          aria-label="Template categories"
          className="mb-6 flex items-stretch gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {categoryTiles.map((tile) => {
            const Icon = tile.icon;
            const isActive = category === tile.id;
            return (
              <button
                key={tile.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setCategory(tile.id)}
                className={cn(
                  'flex h-[84px] min-w-[82px] sm:h-[88px] sm:min-w-[96px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[18px] px-2.5 text-center cursor-pointer transition-[transform,background,box-shadow,color] duration-200 active:scale-[0.96]',
                  isActive
                    ? 'bg-gradient-to-br from-[#FF5E1A] via-[#FA7518] to-[#FFA048] text-white shadow-[0_10px_24px_-8px_rgba(250,117,24,0.55)]'
                    : 'bg-[#EFEAE4] text-ink hover:bg-[#E7E0D7]'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="font-sans text-[12px] font-semibold leading-tight whitespace-nowrap">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Card Templates 2-Column Mobile / 3-Column Desktop Grid */}
        {(category === 'birthday' || category === 'all') && (
          <div className="wb-reveal grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3">
            {cardTemplates.map((tpl) => {
              const style = templateCardStyles[tpl.motif];
              const Icon = style.Icon;
              const isCurrent = tpl.id === activeTemplateId;

              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className={cn(
                    'group flex flex-col overflow-hidden rounded-[20px] bg-white text-left cursor-pointer border transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 active:scale-[0.98] shadow-[0_10px_26px_-14px_rgba(31,27,24,0.16)]',
                    isCurrent
                      ? 'border-[#FA7518] ring-2 ring-[#FA7518]/30'
                      : 'border-line/70 hover:border-[#FA7518]/50'
                  )}
                >
                  {/* Visual Gradient Preview Surface */}
                  <div
                    className={cn(
                      'relative flex aspect-[4/4.7] w-full flex-col items-center justify-center gap-2.5 px-3.5 py-5 text-center',
                      style.gradient,
                      style.textClass
                    )}
                  >
                    {isCurrent && (
                      <span className="absolute top-2.5 right-2.5 inline-flex h-6 items-center rounded-full bg-white/95 px-2 font-sans text-[10px] font-semibold text-[#C2410C] shadow-sm">
                        Selected
                      </span>
                    )}

                    <span
                      className={cn(
                        'inline-flex h-11 w-11 items-center justify-center rounded-2xl backdrop-blur-xs',
                        style.iconBg
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>

                    <p className="font-display text-[17px] sm:text-lg font-semibold leading-tight">
                      Birthday Card
                    </p>

                    <p className="font-sans text-[11px] sm:text-xs leading-relaxed opacity-90 line-clamp-3 max-w-[20ch]">
                      {style.sampleWish}
                    </p>
                  </div>

                  {/* Clean White Bottom Label Strip */}
                  <div className="flex flex-col gap-0.5 bg-[#F5F2EE] px-3.5 py-3">
                    <span className="font-display text-[14px] sm:text-[15px] font-semibold text-ink truncate">
                      {tpl.name}
                    </span>
                    <span className="font-sans text-[11px] text-ink-muted">
                      Tap to use
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Wishes Visual Card Grid */}
        {category === 'wishes' && (
          <div className="wb-reveal grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 sm:gap-5">
            {birthdayWishes.map((wish, idx) => {
              const isCopied = copiedWishId === wish.id;
              const grad =
                idx % 3 === 0
                  ? 'from-[#FF6E2E] to-[#FFA76B]'
                  : idx % 3 === 1
                    ? 'from-[#FA7518] to-[#F5B749]'
                    : 'from-[#E9672A] to-[#FF9B62]';

              return (
                <div
                  key={wish.id}
                  className="flex flex-col overflow-hidden rounded-[20px] border border-line/70 bg-white shadow-[0_10px_26px_-14px_rgba(31,27,24,0.14)]"
                >
                  <div
                    className={cn(
                      'flex flex-1 flex-col justify-between gap-3 bg-gradient-to-br p-5 text-white',
                      grad
                    )}
                  >
                    <span className="font-sans text-[11px] font-semibold opacity-90">
                      {wish.category}
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-display text-lg font-semibold leading-snug text-white">
                        {wish.title}
                      </h3>
                      <p className="font-sans text-xs leading-relaxed text-white/95">
                        {wish.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#F5F2EE] px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => onUseWishInCard(wish.message)}
                      className="font-sans text-xs font-semibold text-[#C2410C] hover:text-ink cursor-pointer"
                    >
                      Use in Card →
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyWish(wish.id, wish.message, wish.category)}
                        className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-line bg-white px-2.5 font-sans text-[11px] font-medium text-ink cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-[#C2410C]" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <a
                        href={buildWhatsAppShareUrl(wish.message)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Share ${wish.title} on WhatsApp`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FA7518] text-[#1F1B18] hover:bg-[#E5660E]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Gifts & Surprises Views */}
      {category === 'gifts' && (
        <div className="wb-reveal -mt-6">
          <DigitalGiftsSection />
        </div>
      )}

      {category === 'surprises' && (
        <div className="wb-reveal -mt-6">
          <SurprisesSection />
        </div>
      )}
    </div>
  );
}
