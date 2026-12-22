import { Section } from '@/src/components/layout';
import { Heading } from '@/src/components/ui';
import { aboutPillars } from '@/src/data/homepage';
import { siteConfig } from '@/src/config/site';

/**
 * Quiet editorial About section summarizing WishBloom's purpose.
 */
export function AboutSection() {
  return (
    <Section id="about" tone="cream" bordered>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <Heading
            eyebrow={`About ${siteConfig.name}`}
            title="A gentler way to say happy birthday"
            description="Birthdays do not need loud clutter to feel unforgettable. WishBloom gathers heartfelt words, hand-illustrated keepsakes, and playful surprises into one calm, joyful corner of the web."
          />
        </div>

        <div className="lg:col-span-7 flex flex-col border-t border-line">
          {aboutPillars.map((pillar) => (
            <div
              key={pillar.index}
              className="grid grid-cols-1 gap-2 py-6 border-b border-line sm:grid-cols-12 sm:items-baseline sm:gap-6"
            >
              <span className="sm:col-span-2 font-display text-sm font-semibold text-rose-deep tabular-nums">
                {pillar.index}.
              </span>
              <div className="sm:col-span-10 flex flex-col gap-1.5">
                <h3 className="font-display text-lg font-semibold text-ink">
                  {pillar.title}
                </h3>
                <p className="font-sans text-sm text-ink-muted leading-relaxed max-w-[54ch]">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
