import * as React from 'react';
import { Outlet } from 'react-router-dom';
import { TopNav } from './TopNav';
import { TabBar } from './TabBar';
import { GlobalTour } from './GlobalTour';
import { useAppStore } from '../../store/app.store';
import { cn } from '../../lib/utils';
import i18n from '../../lib/i18n';

export const AppShell = () => {
  const { theme, language } = useAppStore();

  React.useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
  }, [theme]);

  React.useEffect(() => {
    i18n.changeLanguage(language);
  }, [language]);

  return (
    <div className={cn(
      "relative h-[100dvh] w-full bg-bg-void text-text-primary overflow-hidden flex justify-center transition-colors duration-300",
      theme
    )}>
      {/* App Container */}
      <div className={cn(
        "relative z-10 flex h-full w-full max-w-7xl flex-col shadow-2xl overflow-hidden",
        theme === 'light' 
          ? "bg-white/95 backdrop-blur-md" 
          : "bg-bg-void/40 backdrop-blur-sm"
      )}>
        <TopNav />
        
        <main className="flex-1 w-full overflow-y-auto relative px-4 py-3 scrollbar-thin" style={{ paddingBottom: 'calc(7rem + env(safe-area-inset-bottom, 0px))' }}>
          <div className="container mx-auto">
            <Outlet />
          </div>
        </main>

        <TabBar />
        <GlobalTour />
      </div>
    </div>
  );
};
