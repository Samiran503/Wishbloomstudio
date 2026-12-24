import { LayoutGrid, Layers, Settings } from 'lucide-react';
import { cn } from '@/src/lib/cn';

export type AppTab = 'studio' | 'templates' | 'settings';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const tabs: Array<{
  id: AppTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'studio', label: 'My Card', icon: Layers },
  { id: 'templates', label: 'Templates', icon: LayoutGrid },
  { id: 'settings', label: 'Settings', icon: Settings },
];

/**
 * Clean fixed mobile bottom tab bar mirroring the reference app shell
 * with My Card, Templates, and Settings tabs.
 */
export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary app navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-line bg-white/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-3 items-center px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex h-full flex-col items-center justify-center gap-1 cursor-pointer transition-colors duration-150',
                isActive ? 'text-[#FA7518]' : 'text-[#8C7B6E] hover:text-ink'
              )}
            >
              <Icon
                className="h-[22px] w-[22px]"
                strokeWidth={isActive ? 2.4 : 1.9}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'font-sans text-[11px] leading-none',
                  isActive ? 'font-semibold text-[#C2410C]' : 'font-medium'
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
