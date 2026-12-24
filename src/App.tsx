/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Footer, Header } from '@/src/components/layout';
import { AdminPanel } from '@/src/components/admin/AdminPanel';
import {
  BirthdayWishesSection,
  DigitalGiftsSection,
  HeroSection,
  StudioPreviewSection,
  SurprisesSection,
} from '@/src/components/home';
import { useAuth } from '@/src/context/AuthContext';
import { trackSessionVisit } from '@/src/lib/analytics';

export default function App() {
  const { authReady, isAdmin } = useAuth();
  const [showAdmin, setShowAdmin] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );

  // Sync admin panel with browser hash navigation (#admin)
  useEffect(() => {
    const onHashChange = () => {
      setShowAdmin(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Track one session visit for non-admin users only (guest & other Google accounts)
  useEffect(() => {
    if (!authReady || isAdmin) return;
    trackSessionVisit();
  }, [authReady, isAdmin]);

  const openAdmin = () => {
    setShowAdmin(true);
    if (window.location.hash !== '#admin') {
      window.history.pushState(null, '', '#admin');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeAdmin = () => {
    setShowAdmin(false);
    if (window.location.hash === '#admin') {
      window.history.pushState(null, '', '#studio');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (showAdmin) {
    return <AdminPanel onBack={closeAdmin} />;
  }

  return (
    <div className="min-h-svh flex flex-col bg-cream text-ink">
      <Header onOpenAdmin={openAdmin} />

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
