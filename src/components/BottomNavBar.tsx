import React from 'react';

export type NavTab = 'home' | 'search' | 'library' | 'playlists' | 'offline' | 'settings';

interface BottomNavBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({ activeTab, onTabChange }) => {
  const tabs: { id: NavTab; label: string; icon: string }[] = [
    { id: 'home', label: 'Início', icon: 'home' },
    { id: 'search', label: 'Pesquisar', icon: 'search' },
    { id: 'library', label: 'Biblioteca', icon: 'library_music' },
    { id: 'playlists', label: 'Playlists', icon: 'queue_music' }
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full z-40 flex justify-center items-center px-4 py-2 pb-safe bg-[#09090b]/90 backdrop-blur-2xl border-t border-white/[0.08] shadow-2xl">
      <div className="flex items-center justify-around w-full max-w-lg">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-4 rounded-xl transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'text-red-500 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isActive && (
                <span className="absolute -top-2 w-8 h-0.5 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
              )}
              <span
                className={`material-symbols-outlined mb-0.5 text-[22px] ${isActive ? 'filled' : ''}`}
              >
                {tab.icon}
              </span>
              <span className="text-[10px] tracking-wide font-medium">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};


