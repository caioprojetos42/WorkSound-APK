import React, { useState, useEffect } from 'react';
import { Track } from '../types/music';
import { musicService } from '../services/music/MusicService';
import { offlineStorage } from '../storage/OfflineStorage';
import { playerService, PlayerState } from '../services/player/PlayerService';
import { tenantService } from '../services/tenant/TenantService';
import { CURATED_GENRES } from '../data/localPlaylistsData';

interface HomeViewProps {
  onNavigateTab: (tab: 'home' | 'search' | 'library' | 'playlists' | 'offline' | 'settings') => void;
  onOpenPlaylistSelector: (track: Track) => void;
  onOpenImportModal: () => void;
  onOpenCreatePlaylist?: () => void;
  isOfflineMode: boolean;
  onToggleOfflineMode: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigateTab,
  onOpenPlaylistSelector,
  onOpenImportModal,
  onOpenCreatePlaylist,
  isOfflineMode,
  onToggleOfflineMode
}) => {
  const [recommendedTracks, setRecommendedTracks] = useState<Track[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>([]);
  const [favoritesMap, setFavoritesMap] = useState<Record<string, boolean>>({});
  const [userName, setUserName] = useState('Lucas');
  const [activeTenantName, setActiveTenantName] = useState('WorkSound HQ');
  const [playerState, setPlayerState] = useState<PlayerState>(playerService.getState());

  useEffect(() => {
    loadHomeData();

    const unsubscribePlayer = playerService.subscribe((state) => {
      setPlayerState(state);
    });

    const unsubscribeTenant = tenantService.subscribe((user, activeTenant) => {
      if (user) {
        setUserName(user.name || user.username || 'Lucas');
      }
      if (activeTenant) {
        setActiveTenantName(activeTenant.name);
      }
    });

    return () => {
      unsubscribePlayer();
      unsubscribeTenant();
    };
  }, [isOfflineMode]);

  const loadHomeData = async () => {
    // Current user from tenant service or settings
    const currentUser = tenantService.getUser();
    const currentTenant = tenantService.getActiveTenant();
    if (currentUser) {
      setUserName(currentUser.name || currentUser.username || 'Lucas');
    } else {
      const settings = await offlineStorage.getSettings();
      setUserName(settings.userName || 'Lucas');
    }

    if (currentTenant) {
      setActiveTenantName(currentTenant.name);
    }

    // Get recently played history
    const history = await offlineStorage.getRecentlyPlayed(10);
    setRecentlyPlayed(history);

    // Load recommendations
    if (isOfflineMode) {
      const local = await offlineStorage.getAllLocalTracks();
      setRecommendedTracks(local.length > 0 ? local : await musicService.getRecommendedFocus(8));
    } else {
      const recs = await musicService.getRecommendedFocus(8);
      setRecommendedTracks(recs);
    }

    // Check favorite status for tracks
    const favs = await offlineStorage.getFavorites();
    const favMap: Record<string, boolean> = {};
    favs.forEach(f => { favMap[f.id] = true; });
    setFavoritesMap(favMap);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return { text: 'Bom dia', icon: 'wb_sunny' };
    if (hour >= 12 && hour < 18) return { text: 'Boa tarde', icon: 'light_mode' };
    return { text: 'Boa noite', icon: 'dark_mode' };
  };

  const handleToggleFavorite = async (track: Track, e: React.MouseEvent) => {
    e.stopPropagation();
    const isFav = await musicService.toggleFavorite(track);
    setFavoritesMap(prev => ({ ...prev, [track.id]: isFav }));
  };

  const handlePlayTrack = (track: Track, list: Track[]) => {
    playerService.playTrack(track, list);
  };

  const greeting = getGreeting();
  const isCurrentTrackPlaying = (trackId: string) => {
    return playerState.currentTrack?.id === trackId && playerState.isPlaying;
  };

  return (
    <div className="flex flex-col gap-8 pb-36 pt-2 px-4 md:px-8 max-w-[1440px] mx-auto w-full animate-fade-in">
      {/* 1. Header Greeting & Workspace Status */}
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 border-b border-white/5 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-amber-400 text-[18px]">
              {greeting.icon}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
              WorkSound Audio Space
            </span>
            <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold border border-red-500/30">
              {activeTenantName}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            {greeting.text}, <span className="bg-gradient-to-r from-white via-zinc-200 to-red-400 bg-clip-text text-transparent">{userName}</span>
          </h1>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => onOpenCreatePlaylist ? onOpenCreatePlaylist() : onNavigateTab('playlists')}
            className="flex-1 sm:flex-initial bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-lg shadow-red-950/60 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>+ Criar Playlist</span>
          </button>

          <button
            onClick={onToggleOfflineMode}
            className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all border ${
              isOfflineMode
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
            }`}
            title="Alternar Modo Offline"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isOfflineMode ? 'cloud_off' : 'wifi'}
            </span>
            <span>{isOfflineMode ? 'Offline' : 'Online'}</span>
          </button>
        </div>
      </section>

      {/* 2. Spotify-Style Quick Access 6-Grid (Atalhos Rápidos com Play Hover) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {/* Quick Item 1: Favoritos */}
        <div
          onClick={() => onNavigateTab('library')}
          className="group relative bg-[#181822]/70 hover:bg-[#232332] border border-white/5 hover:border-red-500/30 rounded-2xl p-2.5 flex items-center justify-between cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-red-950/20 overflow-hidden active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-rose-600 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[28px] filled">favorite</span>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white group-hover:text-red-400 transition-colors truncate">
                Músicas Curtidas
              </h3>
              <p className="text-[11px] text-zinc-400">Sua coleção de favoritos</p>
            </div>
          </div>

          <div className="mr-2 w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shrink-0">
            <span className="material-symbols-outlined text-[22px] filled">play_arrow</span>
          </div>
        </div>

        {/* Quick Item 2: + Criar Playlist (Instantâneo Spotify) */}
        <div
          onClick={() => onOpenCreatePlaylist ? onOpenCreatePlaylist() : onNavigateTab('playlists')}
          className="group relative bg-[#181822]/70 hover:bg-[#232332] border border-white/5 hover:border-red-500/30 rounded-2xl p-2.5 flex items-center justify-between cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-red-950/20 overflow-hidden active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[28px]">add_box</span>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white group-hover:text-red-400 transition-colors truncate">
                Criar Nova Playlist
              </h3>
              <p className="text-[11px] text-zinc-400">1-Clique estilo Spotify</p>
            </div>
          </div>

          <div className="mr-2 w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shrink-0">
            <span className="material-symbols-outlined text-[22px]">add</span>
          </div>
        </div>

        {/* Quick Item 3: Funk, Pagode & Gêneros */}
        <div
          onClick={() => onNavigateTab('playlists')}
          className="group relative bg-[#181822]/70 hover:bg-[#232332] border border-white/5 hover:border-red-500/30 rounded-2xl p-2.5 flex items-center justify-between cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-red-950/20 overflow-hidden active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[28px]">local_fire_department</span>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                Funk & Pagode Local
              </h3>
              <p className="text-[11px] text-zinc-400">Playlists por artista & MP3</p>
            </div>
          </div>

          <div className="mr-2 w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shrink-0">
            <span className="material-symbols-outlined text-[22px] filled">play_arrow</span>
          </div>
        </div>

        {/* Quick Item 4: Foco & Produtividade */}
        <div
          onClick={() => onNavigateTab('search')}
          className="group relative bg-[#181822]/70 hover:bg-[#232332] border border-white/5 hover:border-red-500/30 rounded-2xl p-2.5 flex items-center justify-between cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-red-950/20 overflow-hidden active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[28px]">graphic_eq</span>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors truncate">
                Foco & Deep Work
              </h3>
              <p className="text-[11px] text-zinc-400">Ondas Alpha e Lo-Fi</p>
            </div>
          </div>

          <div className="mr-2 w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shrink-0">
            <span className="material-symbols-outlined text-[22px] filled">play_arrow</span>
          </div>
        </div>

        {/* Quick Item 5: Offline Cache & Downloads */}
        <div
          onClick={() => onNavigateTab('offline')}
          className="group relative bg-[#181822]/70 hover:bg-[#232332] border border-white/5 hover:border-red-500/30 rounded-2xl p-2.5 flex items-center justify-between cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-red-950/20 overflow-hidden active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-600 to-blue-700 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[28px]">cloud_download</span>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors truncate">
                Cache Offline & Armazenamento
              </h3>
              <p className="text-[11px] text-zinc-400">Músicas salvas sem internet</p>
            </div>
          </div>

          <div className="mr-2 w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shrink-0">
            <span className="material-symbols-outlined text-[22px] filled">play_arrow</span>
          </div>
        </div>

        {/* Quick Item 6: Importar MP3s */}
        <div
          onClick={onOpenImportModal}
          className="group relative bg-[#181822]/70 hover:bg-[#232332] border border-white/5 hover:border-red-500/30 rounded-2xl p-2.5 flex items-center justify-between cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-red-950/20 overflow-hidden active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-fuchsia-600 to-pink-600 flex items-center justify-center text-white shadow-lg shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[28px]">upload_file</span>
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white group-hover:text-fuchsia-400 transition-colors truncate">
                Importar Áudios MP3
              </h3>
              <p className="text-[11px] text-zinc-400">Do celular ou computador</p>
            </div>
          </div>

          <div className="mr-2 w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shrink-0">
            <span className="material-symbols-outlined text-[22px]">upload</span>
          </div>
        </div>
      </section>

      {/* 3. Hero Feature Animated Banner (Vinyl / Soundwave effect) */}
      <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-r from-red-950/60 via-[#18121a] to-[#121218] p-6 sm:p-8 shadow-2xl">
        {/* Glow ambient background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              Sessão de Alta Performance
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              Sua Trilha Sonora para Foco & Produtividade
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Músicas sem interrupções, armazenamento local em cache offline e gerenciamento inteligente de playlists estilo Spotify.
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
              <button
                onClick={() => {
                  if (recommendedTracks.length > 0) {
                    playerService.playTrack(recommendedTracks[0], recommendedTracks);
                  }
                }}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-full text-sm flex items-center gap-2 shadow-lg shadow-red-950/70 hover:scale-105 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined filled text-[20px]">play_arrow</span>
                <span>Tocar Destaques</span>
              </button>
              <button
                onClick={() => onNavigateTab('playlists')}
                className="px-5 py-3 bg-white/10 hover:bg-white/15 text-white font-semibold rounded-full text-sm border border-white/10 backdrop-blur-sm transition-all"
              >
                Explorar Playlists
              </button>
            </div>
          </div>

          {/* Rotating Vinyl/Album Art with Live Equalizer */}
          <div className="relative shrink-0 flex items-center justify-center">
            <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-black/90 border-4 border-zinc-800 flex items-center justify-center shadow-2xl shadow-black/80">
              {/* Vinyl grooves */}
              <div className="absolute inset-2 rounded-full border border-zinc-800/80" />
              <div className="absolute inset-5 rounded-full border border-zinc-800/60" />
              <div className="absolute inset-8 rounded-full border border-zinc-800/40" />

              {/* Center Album Art */}
              <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-red-500/50 shadow-inner ${playerState.isPlaying ? 'animate-spin-slow' : ''}`}>
                <img
                  src={playerState.currentTrack?.image || recommendedTracks[0]?.image || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80'}
                  alt="Vinil"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Vinyl Center Hole */}
              <div className="absolute w-5 h-5 rounded-full bg-zinc-950 border-2 border-white/30" />
            </div>

            {/* Live Audio Equalizer Wave Bars */}
            {playerState.isPlaying && (
              <div className="absolute -bottom-2 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-red-500/40 flex items-center gap-1 shadow-lg">
                <span className="w-1 bg-red-500 rounded-full animate-soundwave-1 h-3" />
                <span className="w-1 bg-red-500 rounded-full animate-soundwave-2 h-5" />
                <span className="w-1 bg-red-500 rounded-full animate-soundwave-3 h-4" />
                <span className="w-1 bg-red-500 rounded-full animate-soundwave-2 h-2" />
                <span className="text-[10px] font-bold text-red-400 ml-1">TOCANDO AGORA</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Curated Genres (Gêneros Locais com Funk, Pagode, etc.) */}
      <section className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span>Gêneros Populares & Playlists Locais</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">Explore por gênero &gt; artistas &gt; músicas em MP3</p>
          </div>
          <button
            onClick={() => onNavigateTab('playlists')}
            className="text-xs text-red-400 hover:text-red-300 font-bold flex items-center gap-1 hover:underline"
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
              className="p-4 rounded-2xl border border-white/5 bg-[#14141d] hover:bg-[#1f1f2c] hover:border-red-500/40 transition-all duration-200 flex flex-col justify-between text-left shadow-sm h-32 group active:scale-95"
            >
              <div className="flex justify-between items-start">
                <span className="material-symbols-outlined text-2xl text-red-500 group-hover:scale-110 group-hover:rotate-6 transition-transform">
                  {genre.icon}
                </span>
                <span className="text-[10px] font-bold bg-white/5 text-zinc-300 border border-white/5 px-2 py-0.5 rounded-full">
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

      {/* 5. Recommended Tracks (Carrossel Horizontal Estilo Spotify) */}
      <section className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Recomendado para Você</h2>
            <p className="text-xs text-zinc-400">Baseado no seu estilo e ritmo de trabalho</p>
          </div>
          <button
            onClick={() => onNavigateTab('search')}
            className="text-xs text-red-400 hover:text-red-300 hover:underline font-bold"
          >
            Explorar Mais
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-4">
          {recommendedTracks.map((track) => {
            const isPlaying = isCurrentTrackPlaying(track.id);
            return (
              <div
                key={track.id}
                onClick={() => handlePlayTrack(track, recommendedTracks)}
                className="group flex flex-col gap-2.5 p-3 rounded-2xl bg-[#14141d]/80 hover:bg-[#1e1e2b] border border-white/5 hover:border-red-500/40 transition-all duration-300 cursor-pointer shadow-md hover:shadow-xl hover:shadow-red-950/20 active:scale-95"
              >
                <div className="relative aspect-square rounded-xl overflow-hidden shadow-lg border border-white/10 bg-[#080305]">
                  <img
                    src={track.image}
                    alt={track.name}
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Play Button Overlay (Spotify Style) */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300">
                    <button className="bg-red-600 text-white rounded-full p-3 shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-all hover:bg-red-500 hover:scale-110 active:scale-95">
                      <span className="material-symbols-outlined filled text-[24px]">
                        {isPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                  </div>

                  {/* Equalizer indicator if playing */}
                  {isPlaying && (
                    <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md p-1.5 rounded-lg flex items-center gap-0.5 border border-red-500/50 shadow-md">
                      <span className="w-1 bg-red-500 rounded-full animate-soundwave-1 h-3" />
                      <span className="w-1 bg-red-500 rounded-full animate-soundwave-2 h-4" />
                      <span className="w-1 bg-red-500 rounded-full animate-soundwave-3 h-2" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-white truncate group-hover:text-red-400 transition-colors">
                    {track.name}
                  </h4>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {track.artist_name}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Recently Played / Histórico com Layout Moderno */}
      <section className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Tocadas Recentemente</h2>
            <p className="text-xs text-zinc-400">Continue de onde parou</p>
          </div>
        </div>

        {recentlyPlayed.length === 0 ? (
          <div className="bg-[#14141d]/60 border border-white/5 rounded-3xl p-8 text-center text-zinc-400 space-y-2">
            <span className="material-symbols-outlined text-[40px] text-zinc-600">
              history
            </span>
            <p className="text-sm font-semibold text-white">Nenhuma música tocada recentemente.</p>
            <p className="text-xs text-zinc-400">
              Escolha uma música recomendada acima ou busque seus artistas favoritos.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {recentlyPlayed.map((track, idx) => {
              const isFav = Boolean(favoritesMap[track.id]);
              const isPlaying = isCurrentTrackPlaying(track.id);

              return (
                <div
                  key={track.id}
                  onClick={() => handlePlayTrack(track, recentlyPlayed)}
                  className="flex items-center justify-between p-2.5 rounded-2xl bg-[#14141d]/60 hover:bg-[#1e1e2b] transition-all cursor-pointer group border border-white/5 hover:border-red-500/30 shadow-sm"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="text-xs font-bold text-zinc-500 w-4 text-center group-hover:text-red-400">
                      {idx + 1}
                    </span>

                    <div className="relative w-12 h-12 rounded-xl bg-white/5 overflow-hidden shrink-0 border border-white/10">
                      <img
                        src={track.image}
                        alt={track.name}
                        className="object-cover w-full h-full"
                      />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="material-symbols-outlined text-white text-base filled">
                          {isPlaying ? 'pause' : 'play_arrow'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col min-w-0">
                      <span className={`font-bold text-sm truncate group-hover:text-red-400 transition-colors ${isPlaying ? 'text-red-400' : 'text-white'}`}>
                        {track.name}
                      </span>
                      <span className="text-xs text-zinc-400 truncate">
                        {track.artist_name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => handleToggleFavorite(track, e)}
                      className={`p-2 rounded-full transition-all active:scale-125 ${
                        isFav ? 'text-red-500' : 'text-zinc-500 hover:text-white'
                      }`}
                      title={isFav ? 'Remover dos favoritos' : 'Favoritar'}
                    >
                      <span className={`material-symbols-outlined text-[20px] ${isFav ? 'filled animate-pulse' : ''}`}>
                        favorite
                      </span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPlaylistSelector(track);
                      }}
                      className="p-2 text-zinc-500 hover:text-white rounded-full hover:bg-white/5 transition-colors"
                      title="Adicionar à playlist"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        playlist_add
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
