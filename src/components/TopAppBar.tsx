import React from 'react';
import { Tenant } from '../types/auth';

interface TopAppBarProps {
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
  onOpenTenantSwitcher?: () => void;
  isOfflineMode?: boolean;
  userAvatar?: string;
  userName?: string;
  activeTenant?: Tenant | null;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  onOpenSettings,
  onOpenProfile,
  onOpenTenantSwitcher,
  isOfflineMode = false,
  userAvatar,
  userName,
  activeTenant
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
            <h1 className="font-bold text-lg tracking-tight text-white hidden sm:block">
              WorkSound
            </h1>
            {isOfflineMode ? (
              <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                Offline
              </span>
            ) : (
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-bold uppercase tracking-wider hidden md:flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Conectado
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Center/Right: Multi-Tenant Workspace Selector Pill & User Avatar */}
      <div className="flex items-center gap-2.5">
        {activeTenant && (
          <button
            onClick={onOpenTenantSwitcher}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 transition-all active:scale-95 group shadow-sm"
            title={`Alternar workspace (Ativo: ${activeTenant.name})`}
          >
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: activeTenant.brandColor || '#ef4444' }}
            />
            <div className="flex flex-col text-left max-w-[130px] sm:max-w-[180px]">
              <span className="text-xs font-bold text-white truncate group-hover:text-red-400 transition-colors">
                {activeTenant.name}
              </span>
              <span className="text-[9px] text-zinc-400 uppercase tracking-wider font-semibold truncate">
                {activeTenant.role || 'Member'} • {activeTenant.plan}
              </span>
            </div>
            <span className="material-symbols-outlined text-zinc-500 text-[18px] group-hover:text-white transition-colors">
              expand_more
            </span>
          </button>
        )}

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


