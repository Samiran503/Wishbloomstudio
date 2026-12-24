/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Footer, Header } from '@/src/components/layout';
import { AdminPanel } from '@/src/components/admin/AdminPanel';
import { BottomNav, type AppTab } from '@/src/components/app/BottomNav';
import { SettingsView } from '@/src/components/app/SettingsView';
import { TemplatesGalleryView } from '@/src/components/app/TemplatesGalleryView';
import { StudioPreviewSection } from '@/src/components/home';
import { useAuth } from '@/src/context/AuthContext';
import { trackAnalyticsEvent, trackSessionVisit } from '@/src/lib/analytics';
import { playSoftChime } from '@/src/lib/sound';

function resolveInitialTab(): AppTab {
  if (typeof window === 'undefined') return 'templates';
  if (window.location.hash === '#studio') return 'studio';
  if (window.location.hash === '#settings') return 'settings';
  return 'templates';
}

export default function App() {
  const { authReady, isAdmin } = useAuth();
  const [showAdmin, setShowAdmin] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );
  const [activeTab, setActiveTab] = useState<AppTab>(resolveInitialTab);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('soft-pink-floral');
  const [selectedWish, setSelectedWish] = useState<{ text: string; seq: number } | null>(null);

  // Sync admin panel & tab navigation with browser hash
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#admin') {
        setShowAdmin(true);
        return;
      }
      setShowAdmin(false);
      if (hash === '#studio') setActiveTab('studio');
      else if (hash === '#settings') setActiveTab('settings');
      else setActiveTab('templates');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Track one session visit for non-admin users only (guest & other Google accounts)
  useEffect(() => {
    if (!authReady || isAdmin) return;
    trackSessionVisit();
  }, [authReady, isAdmin]);

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    setShowAdmin(false);
    const nextHash = `#${tab}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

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
      window.history.pushState(null, '', `#${activeTab}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    playSoftChime();
    void trackAnalyticsEvent('template_use', { templateId });
    switchTab('studio');
  };

  const handleUseWishInCard = (message: string) => {
    setSelectedWish({ text: message, seq: Date.now() });
    playSoftChime();
    switchTab('studio');
  };

  if (showAdmin) {
    return <AdminPanel onBack={closeAdmin} />;
  }

  return (
    <div className="min-h-svh flex flex-col bg-cream text-ink">
      <Header
        activeTab={activeTab}
        onChangeTab={switchTab}
        onOpenAdmin={openAdmin}
      />

      <main className="flex-1 pb-20 lg:pb-0">
        {activeTab === 'templates' && (
          <TemplatesGalleryView
            activeTemplateId={selectedTemplateId}
            onSelectTemplate={handleSelectTemplate}
            onUseWishInCard={handleUseWishInCard}
          />
        )}

        {activeTab === 'studio' && (
          <StudioPreviewSection
            externalTemplateId={selectedTemplateId}
            externalWish={selectedWish}
            onTemplateChange={setSelectedTemplateId}
            onBackToTemplates={() => switchTab('templates')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            onOpenAdmin={openAdmin}
            onGoToTemplates={() => switchTab('templates')}
            onGoToStudio={() => switchTab('studio')}
          />
        )}
      </main>

      <div className="hidden lg:block">
        <Footer onChangeTab={switchTab} />
      </div>

      <BottomNav activeTab={activeTab} onChangeTab={switchTab} />
    </div>
  );
}
