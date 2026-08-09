import React from 'react';

interface TopAppBarProps {
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
  isOfflineMode?: boolean;
  userAvatar?: string;
  userName?: string;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  onOpenSettings,
  onOpenProfile,
  isOfflineMode = false,
  userAvatar,
  userName
}) => {
  const avatarUrl = userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between w-full h-16 px-4 md:px-8 bg-[#09090b]/90 backdrop-blur-xl border-b border-white/[0.08] transition-all">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-all border border-transparent hover:border-white/10 active:scale-95"
          title="Configurações"
          aria-label="Configurações"
        >
          <span className="material-symbols-outlined text-[22px]">tune</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-red-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-red-950/50">
            W
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-bold text-lg tracking-tight text-white">
              WorkSound
            </h1>
            {isOfflineMode ? (
              <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                Offline
              </span>
            ) : (
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-bold uppercase tracking-wider hidden sm:flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Conectado
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenProfile}
          className="relative w-9 h-9 rounded-xl overflow-hidden border border-white/10 hover:border-red-500/50 transition-all active:scale-95 shadow-sm group"
          title={`Perfil de ${userName || 'Usuário'}`}
          aria-label="Perfil do usuário"
        >
          <img
            src={avatarUrl}
            alt="User profile avatar"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </button>
      </div>
    </header>
  );
};

