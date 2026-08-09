import React from 'react';
import { PlayerState, playerService } from '../services/player/PlayerService';

interface MiniPlayerProps {
  playerState: PlayerState;
  onOpenFullPlayer: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  playerState,
  onOpenFullPlayer,
  isFavorite,
  onToggleFavorite
}) => {
  const { currentTrack, isPlaying, currentTime, duration, isLoading } = playerState;

  if (!currentTrack) return null;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed bottom-[64px] left-0 w-full px-2 md:px-6 z-40 pb-safe">
      <div
        onClick={onOpenFullPlayer}
        className="glass-panel mx-auto max-w-2xl rounded-2xl overflow-hidden flex items-center p-2.5 gap-3.5 shadow-2xl cursor-pointer hover:bg-zinc-800/90 transition-all duration-200 relative group border border-white/10"
      >
        {/* Progress Bar Top/Bottom Line */}
        <div className="absolute bottom-0 left-0 w-full h-1 bg-white/10">
          <div
            className="h-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] transition-all duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Thumbnail Cover Art & Equalizer indicator */}
        <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-zinc-950 border border-white/10 shadow-sm">
          <img
            src={currentTrack.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80'}
            alt={currentTrack.name}
            className="w-full h-full object-cover"
          />
          {isPlaying && !isLoading && (
            <div className="absolute inset-0 bg-black/40 flex items-end justify-center pb-1 gap-0.5">
              <span className="eq-bar eq-bar-1" />
              <span className="eq-bar eq-bar-2" />
              <span className="eq-bar eq-bar-3" />
              <span className="eq-bar eq-bar-4" />
            </div>
          )}
          {isLoading && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="material-symbols-outlined text-red-500 animate-spin text-sm">
                sync
              </span>
            </div>
          )}
        </div>

        {/* Track Title & Artist */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <span className="text-sm font-bold text-white truncate group-hover:text-red-400 transition-colors">
            {currentTrack.name}
          </span>
          <span className="text-xs text-zinc-400 truncate flex items-center gap-1.5 font-medium">
            {currentTrack.artist_name}
            {currentTrack.source === 'youtube' || currentTrack.origin === 'YOUTUBE' ? (
              <span className="text-[10px] text-red-400 font-bold bg-red-500/10 px-1.5 py-0.2 rounded border border-red-500/20">▶ YouTube</span>
            ) : currentTrack.source === 'audius' || currentTrack.origin === 'AUDIUS_STREAM' ? (
              <span className="text-[10px] text-zinc-300 font-bold bg-white/10 px-1.5 py-0.2 rounded border border-white/10">🎵 Audius</span>
            ) : currentTrack.origin === 'JAMENDO_OFFLINE' ? (
              <span className="text-[10px] text-amber-300 font-bold bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">📥 Offline</span>
            ) : currentTrack.origin === 'LOCAL_IMPORT' ? (
              <span className="text-[10px] text-red-300 font-bold bg-red-500/10 px-1.5 py-0.2 rounded border border-red-500/20">📱 Importada</span>
            ) : null}
          </span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 pr-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onToggleFavorite}
            className={`p-2 rounded-full transition-colors ${
              isFavorite ? 'text-red-500' : 'text-zinc-400 hover:text-white'
            }`}
            title={isFavorite ? 'Remover dos favoritos' : 'Favoritar'}
            aria-label="Favoritar"
          >
            <span className={`material-symbols-outlined text-[22px] ${isFavorite ? 'filled' : ''}`}>
              favorite
            </span>
          </button>

          <button
            onClick={() => playerService.togglePlayPause()}
            className="w-10 h-10 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center hover:scale-105 transition-all active:scale-95 shadow-md shadow-red-950/50"
            title={isPlaying ? 'Pausar' : 'Reproduzir'}
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
          >
            <span className="material-symbols-outlined filled text-[24px]">
              {isPlaying ? 'pause' : 'play_arrow'}
            </span>
          </button>

          <button
            onClick={() => playerService.next()}
            className="p-2 text-zinc-300 hover:text-red-400 transition-colors active:scale-95"
            title="Próxima"
            aria-label="Próxima"
          >
            <span className="material-symbols-outlined filled text-[24px]">
              skip_next
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

