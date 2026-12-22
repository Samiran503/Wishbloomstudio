/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Footer, Header } from '@/src/components/layout';
import {
  BirthdayWishesSection,
  DigitalGiftsSection,
  HeroSection,
  StudioPreviewSection,
  SurprisesSection,
} from '@/src/components/home';

export default function App() {
  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-svh flex flex-col bg-cream text-ink">
      <Header />

      <main className="flex-1">
        <StudioPreviewSection />
        <BirthdayWishesSection />
        <DigitalGiftsSection />
        <SurprisesSection />
        <HeroSection
          onExploreWishes={() => scrollToSection('wishes')}
          onDiscoverSurprises={() => scrollToSection('surprises')}
        />
      </main>

      <Footer />
    </div>
  );
}
