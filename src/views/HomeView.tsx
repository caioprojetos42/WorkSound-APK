import React, { useState, useEffect } from 'react';
import { Track } from '../types/music';
import { musicService } from '../services/music/MusicService';
import { offlineStorage } from '../storage/OfflineStorage';
import { playerService } from '../services/player/PlayerService';
import { CURATED_GENRES } from '../data/localPlaylistsData';

interface HomeViewProps {
  onNavigateTab: (tab: 'home' | 'search' | 'library' | 'playlists' | 'offline' | 'settings') => void;
  onOpenPlaylistSelector: (track: Track) => void;
  onOpenImportModal: () => void;
  isOfflineMode: boolean;
  onToggleOfflineMode: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigateTab,
  onOpenPlaylistSelector,
  onOpenImportModal,
  isOfflineMode,
  onToggleOfflineMode
}) => {
  const [recommendedTracks, setRecommendedTracks] = useState<Track[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>([]);
  const [favoritesMap, setFavoritesMap] = useState<Record<string, boolean>>({});
  const [userName, setUserName] = useState('Lucas');

  useEffect(() => {
    loadHomeData();
  }, [isOfflineMode]);

  const loadHomeData = async () => {
    // Get user settings
    const settings = await offlineStorage.getSettings();
    setUserName(settings.userName || 'Lucas');

    // Get recently played history
    const history = await offlineStorage.getRecentlyPlayed(10);
    setRecentlyPlayed(history);

    // Load recommendations
    if (isOfflineMode) {
      const local = await offlineStorage.getAllLocalTracks();
      setRecommendedTracks(local.length > 0 ? local : await musicService.getRecommendedFocus(6));
    } else {
      const recs = await musicService.getRecommendedFocus(6);
      setRecommendedTracks(recs);
    }

    // Check favorite status for tracks
    const favs = await offlineStorage.getFavorites();
    const favMap: Record<string, boolean> = {};
    favs.forEach(f => { favMap[f.id] = true; });
    setFavoritesMap(favMap);
  };

  const handleToggleFavorite = async (track: Track, e: React.MouseEvent) => {
    e.stopPropagation();
    const isFav = await musicService.toggleFavorite(track);
    setFavoritesMap(prev => ({ ...prev, [track.id]: isFav }));
  };

  const handlePlayTrack = (track: Track, list: Track[]) => {
    playerService.playTrack(track, list);
  };

  return (
    <div className="flex flex-col gap-8 pb-32 pt-4 px-4 md:px-8 max-w-[1440px] mx-auto w-full">
      {/* Header Greeting */}
      <section className="flex justify-between items-end">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">PAINEL DE FOCO</span>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-0.5">
            Bom dia, {userName}
          </h1>
        </div>
      </section>

      {/* Quick Action Tiles */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <button
          onClick={() => onNavigateTab('library')}
          className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4 flex items-center gap-3.5 hover:border-red-500/40 hover:bg-zinc-900/90 transition-all text-left active:scale-[0.98] group shadow-sm"
        >
          <div className="bg-red-500/10 p-2.5 rounded-xl flex items-center justify-center text-red-500 border border-red-500/20 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[20px] filled">favorite</span>
          </div>
          <span className="font-semibold text-sm text-zinc-100">Favoritos</span>
        </button>

        <button
          onClick={onToggleOfflineMode}
          className={`rounded-2xl p-4 flex items-center gap-3.5 transition-all text-left active:scale-[0.98] group shadow-sm ${
            isOfflineMode
              ? 'bg-amber-500/10 border border-amber-500/30 text-amber-300'
              : 'bg-zinc-900/60 border border-white/10 hover:border-red-500/40 hover:bg-zinc-900/90'
          }`}
        >
          <div className="bg-red-500/10 p-2.5 rounded-xl flex items-center justify-center text-red-500 border border-red-500/20 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[20px]">
              {isOfflineMode ? 'cloud_off' : 'wifi_tethering'}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm text-zinc-100">Modo Offline</span>
            <span className="text-[10px] text-zinc-400 font-medium">
              {isOfflineMode ? 'Ativado' : 'Alternar'}
            </span>
          </div>
        </button>

        <button
          onClick={() => onNavigateTab('playlists')}
          className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4 flex items-center gap-3.5 hover:border-red-500/40 hover:bg-zinc-900/90 transition-all text-left active:scale-[0.98] group shadow-sm"
        >
          <div className="bg-red-500/10 p-2.5 rounded-xl flex items-center justify-center text-red-500 border border-red-500/20 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[20px]">queue_music</span>
          </div>
          <span className="font-semibold text-sm text-zinc-100">Playlists</span>
        </button>

        <button
          onClick={onOpenImportModal}
          className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4 flex items-center gap-3.5 hover:border-red-500/40 hover:bg-zinc-900/90 transition-all text-left active:scale-[0.98] group shadow-sm"
        >
          <div className="bg-red-500/10 p-2.5 rounded-xl flex items-center justify-center text-red-500 border border-red-500/20 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[20px]">folder</span>
          </div>
          <span className="font-semibold text-sm text-zinc-100 truncate">
            Importar Áudio
          </span>
        </button>
      </section>

      {/* Featured Local Playlists by Genre & Artist */}
      <section className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
              <span>Playlists Locais por Gênero</span>
              <span className="text-[11px] bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-0.5 rounded-full font-semibold">
                Funk, Pagode & Mais
              </span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">Explore por gênero &gt; artistas &gt; músicas em MP3</p>
          </div>
          <button
            onClick={() => onNavigateTab('playlists')}
            className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1"
          >
            <span>Ver todas</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {CURATED_GENRES.map((genre) => (
            <button
              key={genre.id}
              onClick={() => onNavigateTab('playlists')}
              className="p-4 rounded-2xl border border-white/10 bg-zinc-900/60 hover:bg-zinc-800/80 hover:border-red-500/40 transition-all flex flex-col justify-between text-left shadow-sm h-32 group"
            >
              <div className="flex justify-between items-start">
                <span className="material-symbols-outlined text-2xl text-red-500">
                  {genre.icon}
                </span>
                <span className="text-[10px] font-semibold bg-white/5 text-zinc-300 border border-white/5 px-2 py-0.5 rounded-full">
                  {genre.artists.length} Artistas
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-white leading-tight group-hover:text-red-400 transition-colors">
                  {genre.name}
                </h3>
                <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                  {genre.artists.map(a => a.name).slice(0, 2).join(', ')}...
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recommended For Work */}
      <section className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Recomendado para o Trabalho</h2>
          <button
            onClick={() => onNavigateTab('search')}
            className="text-xs text-red-400 hover:text-red-300 hover:underline font-semibold"
          >
            Ver mais
          </button>
        </div>

        <div className="flex overflow-x-auto gap-4 pb-2 hide-scrollbar snap-x">
          {recommendedTracks.map((track) => (
            <div
              key={track.id}
              onClick={() => handlePlayTrack(track, recommendedTracks)}
              className="min-w-[160px] md:min-w-[200px] flex flex-col gap-2 snap-start group cursor-pointer"
            >
              <div className="relative aspect-square rounded-2xl overflow-hidden shadow-xl border border-white/10 group-hover:border-red-500/50 transition-all bg-[#080305]">
                <img
                  src={track.image}
                  alt={track.name}
                  className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <button className="bg-red-600 text-white rounded-full p-3 shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-all hover:bg-red-500">
                    <span className="material-symbols-outlined filled">play_arrow</span>
                  </button>
                </div>
              </div>
              <span className="font-semibold text-sm text-white truncate mt-1 group-hover:text-red-400 transition-colors">
                {track.name}
              </span>
              <span className="text-xs text-gray-400 truncate">
                {track.artist_name}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Played / Mais Ouvidas Recentemente */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold text-white">Mais Ouvidas Recentemente</h2>

        {recentlyPlayed.length === 0 ? (
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-8 text-center text-gray-400">
            <span className="material-symbols-outlined text-[40px] text-gray-600 mb-2">
              history
            </span>
            <p className="text-sm">Nenhuma música tocada recentemente.</p>
            <p className="text-xs mt-1 text-gray-500">
              Explore a busca ou suas playlists para iniciar a reprodução.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentlyPlayed.map((track) => {
              const isFav = Boolean(favoritesMap[track.id]);
              return (
                <div
                  key={track.id}
                  onClick={() => handlePlayTrack(track, recentlyPlayed)}
                  className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] transition-all cursor-pointer group border border-white/5 hover:border-red-500/30 shadow-sm"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="relative w-12 h-12 rounded-xl bg-white/5 overflow-hidden shrink-0 border border-white/10">
                      <img
                        src={track.image}
                        alt={track.name}
                        className="object-cover w-full h-full"
                      />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-white text-base filled">
                          play_arrow
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-sm text-white truncate group-hover:text-red-400 transition-colors">
                        {track.name}
                      </span>
                      <span className="text-xs text-gray-400 truncate">
                        {track.artist_name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={(e) => handleToggleFavorite(track, e)}
                      className={`p-1.5 rounded-full transition-colors ${
                        isFav ? 'text-red-500' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className={`material-symbols-outlined text-[20px] ${isFav ? 'filled' : ''}`}>
                        favorite
                      </span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPlaylistSelector(track);
                      }}
                      className="p-1.5 text-gray-400 hover:text-white transition-colors"
                      title="Opções"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        more_vert
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
