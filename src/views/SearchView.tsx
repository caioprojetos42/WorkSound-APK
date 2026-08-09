import React, { useState, useEffect, useRef } from 'react';
import { Track, SearchCategory, Artist, Album, Playlist } from '../types/music';
import { musicService, SourceFilter } from '../services/music/MusicService';
import { playerService } from '../services/player/PlayerService';
import { offlineStorage } from '../storage/OfflineStorage';
import { libraryStorage } from '../storage/LibraryStorage';
import { YouTubeDownloadModal } from '../components/YouTubeDownloadModal';

interface SearchViewProps {
  isOfflineMode: boolean;
  onOpenPlaylistSelector: (track: Track) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  isOfflineMode,
  onOpenPlaylistSelector
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SearchCategory>('tracks');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providerWarnings, setProviderWarnings] = useState<string[]>([]);
  const [favoritesMap, setFavoritesMap] = useState<Record<string, boolean>>({});
  const [downloadMap, setDownloadMap] = useState<Record<string, boolean>>({});
  const [ytModalTrack, setYtModalTrack] = useState<Track | null>(null);

  // Artist Detail Modal state
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [artistTracks, setArtistTracks] = useState<Track[]>([]);
  const [isLoadingArtistTracks, setIsLoadingArtistTracks] = useState(false);

  const [userPreferredStyle, setUserPreferredStyle] = useState<string | null>(null);

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadFavoriteStatus();
    initPersonalizedSearch();
  }, []);

  const initPersonalizedSearch = async () => {
    try {
      const [history, favs] = await Promise.all([
        offlineStorage.getRecentlyPlayed(20),
        offlineStorage.getFavorites()
      ]);

      const combinedTracks = [...history, ...favs];

      if (combinedTracks.length > 0) {
        const artistCounts: Record<string, number> = {};
        combinedTracks.forEach((tr) => {
          if (
            tr.artist_name &&
            tr.artist_name !== 'Unknown Artist' &&
            tr.artist_name !== 'Artista Desconhecido'
          ) {
            artistCounts[tr.artist_name] = (artistCounts[tr.artist_name] || 0) + 1;
          }
        });

        let topArtist = '';
        let maxCount = 0;
        Object.entries(artistCounts).forEach(([artist, count]) => {
          if (count > maxCount) {
            maxCount = count;
            topArtist = artist;
          }
        });

        if (topArtist) {
          setUserPreferredStyle(topArtist);
          setQuery(topArtist);
          performSearch(topArtist, activeCategory, sourceFilter);
          return;
        }
      }

      // Default personalized style fallback
      setUserPreferredStyle('Ferrugem Pagode');
      performSearch('ferrugem pagode', activeCategory, sourceFilter);
    } catch {
      performSearch('ferrugem pagode', activeCategory, sourceFilter);
    }
  };

  const loadFavoriteStatus = async () => {
    const favs = await offlineStorage.getFavorites();
    const map: Record<string, boolean> = {};
    favs.forEach(f => { map[f.id] = true; });
    setFavoritesMap(map);

    const offlineTracks = await offlineStorage.getOfflineTracks();
    const downMap: Record<string, boolean> = {};
    offlineTracks.forEach(t => { downMap[t.id] = true; });
    setDownloadMap(downMap);
  };

  const performSearch = async (searchTerm: string, category: SearchCategory, srcFilter: SourceFilter) => {
    setIsLoading(true);
    setError(null);
    setProviderWarnings([]);

    try {
      if (isOfflineMode) {
        // Local offline search
        const localTracks = await libraryStorage.searchLocalTracks(searchTerm);
        setTracks(localTracks);
        setIsLoading(false);
        return;
      }

      const term = searchTerm.trim() || 'ferrugem pagode';

      // Perform simultaneous multi-search across categories
      const [tracksRes, artistsRes, albumsRes, playlistsRes] = await Promise.allSettled([
        musicService.searchTracksMulti(term, srcFilter),
        musicService.searchArtistsMulti(term, 10),
        musicService.searchAlbumsMulti(term, 10),
        musicService.searchPlaylistsMulti(term, 10)
      ]);

      if (tracksRes.status === 'fulfilled') {
        setTracks(tracksRes.value.tracks);
        if (tracksRes.value.errors && tracksRes.value.errors.length > 0) {
          if (tracksRes.value.tracks.length === 0) {
            setError(tracksRes.value.errors.join(' | '));
          } else {
            setProviderWarnings(tracksRes.value.errors);
          }
        }
      }

      if (artistsRes.status === 'fulfilled') {
        setArtists(artistsRes.value);
      }

      if (albumsRes.status === 'fulfilled') {
        setAlbums(albumsRes.value);
      }

      if (playlistsRes.status === 'fulfilled') {
        setPlaylists(playlistsRes.value);
      }

    } catch (err: any) {
      console.error('Search error:', err);
      setError(err.message || 'Erro ao buscar músicas.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Debounce search by 350ms
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(val, activeCategory, sourceFilter);
    }, 350);
  };

  const handleCategoryChange = (cat: SearchCategory) => {
    setActiveCategory(cat);
  };

  const handleSourceFilterChange = (src: SourceFilter) => {
    setSourceFilter(src);
    performSearch(query, activeCategory, src);
  };

  const handleOpenArtistDetail = async (artist: Artist) => {
    setSelectedArtist(artist);
    setIsLoadingArtistTracks(true);
    setArtistTracks([]);

    try {
      const res = await musicService.searchTracksMulti(artist.name, 'all');
      setArtistTracks(res.tracks);
    } catch (e) {
      console.error('Error fetching artist tracks:', e);
    } finally {
      setIsLoadingArtistTracks(false);
    }
  };

  const handleOpenAlbumDetail = async (album: Album) => {
    setIsLoading(true);
    try {
      const res = await musicService.searchTracksMulti(`${album.artist_name || ''} ${album.name}`, 'all');
      if (res.tracks.length > 0) {
        playerService.playTrack(res.tracks[0], res.tracks);
      }
    } catch (e) {
      console.error('Error playing album:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPlaylistDetail = async (pl: Playlist) => {
    setIsLoading(true);
    try {
      const res = await musicService.searchTracksMulti(pl.name, 'all');
      if (res.tracks.length > 0) {
        playerService.playTrack(res.tracks[0], res.tracks);
      }
    } catch (e) {
      console.error('Error playing playlist:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFavorite = async (track: Track, e: React.MouseEvent) => {
    e.stopPropagation();
    const isFav = await musicService.toggleFavorite(track);
    setFavoritesMap(prev => ({ ...prev, [track.id]: isFav }));
  };

  const handleDownloadOffline = async (track: Track, e: React.MouseEvent) => {
    e.stopPropagation();
    await musicService.downloadTrackOffline(track);
    const check = await offlineStorage.isTrackDownloaded(track.id);
    setDownloadMap(prev => ({ ...prev, [track.id]: check }));
  };

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const topArtistMatch = artists.length > 0 ? artists[0] : null;

  return (
    <div className="flex flex-col gap-6 pb-36 pt-4 px-4 md:px-8 max-w-[1440px] mx-auto w-full">
      {/* Search Input Box matching Screenshot 3 */}
      <div className="relative flex items-center w-full bg-[#15171e] rounded-2xl border border-white/10 focus-within:border-red-500/80 transition-all shadow-md">
        <span className="material-symbols-outlined absolute left-4 text-zinc-400 text-xl">
          search
        </span>
        <input
          type="text"
          value={query}
          onChange={handleQueryChange}
          placeholder={
            isOfflineMode
              ? 'Pesquisar músicas, artistas ou álbuns...'
              : 'Pesquisar músicas, artistas ou álbuns...'
          }
          className="w-full bg-transparent border-none py-3.5 pl-12 pr-4 text-sm font-mono text-white placeholder-zinc-500 focus:outline-none"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              performSearch('', activeCategory, sourceFilter);
            }}
            className="absolute right-4 text-zinc-400 hover:text-white"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        )}
      </div>

      {/* Filter Category Chips & Source Filter matching Screenshot 3 */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
          {(['tracks', 'artists', 'albums', 'playlists'] as SearchCategory[]).map((cat) => {
            const labels: Record<SearchCategory, string> = {
              tracks: 'Músicas',
              artists: 'Artistas',
              albums: 'Álbuns',
              playlists: 'Playlists'
            };
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`whitespace-nowrap px-4 py-2 rounded-2xl text-xs font-mono font-bold tracking-wide transition-all border ${
                  isActive
                    ? 'border-red-500 text-white bg-red-500/10 shadow-sm'
                    : 'border-white/10 text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                {labels[cat]}
              </button>
            );
          })}
        </div>

        {/* Source Filter (Todos / Audius / YouTube) */}
        {activeCategory === 'tracks' && !isOfflineMode && (
          <div className="flex bg-[#15171e] border border-white/10 rounded-xl p-1 gap-1 shrink-0 font-mono">
            <button
              onClick={() => handleSourceFilterChange('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                sourceFilter === 'all'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => handleSourceFilterChange('youtube')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                sourceFilter === 'youtube'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span className="text-[10px]">▶</span> YouTube
            </button>
            <button
              onClick={() => handleSourceFilterChange('audius')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                sourceFilter === 'audius'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span className="text-[10px]">🎵</span> Audius
            </button>
          </div>
        )}
      </div>

      {/* Section Title matching Screenshot 3 */}
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-black text-white tracking-tight">
          {query ? `Resultados da busca por "${query}"` : 'Melhores Resultados'}
        </h2>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-zinc-400">
            <span className="material-symbols-outlined text-[40px] text-red-500 animate-spin">
              sync
            </span>
            <p className="text-sm font-mono font-semibold">Buscando faixas, artistas e canais...</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/30 p-6 rounded-2xl text-center text-red-200 flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[36px] text-red-400">
              warning
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Falha na Pesquisa</p>
              <p className="text-xs text-red-300 mt-1 max-w-md mx-auto">{error}</p>
            </div>
            <button
              onClick={() => performSearch(query, activeCategory, sourceFilter)}
              className="mt-2 px-5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-red-900/40"
            >
              Tentar Novamente
            </button>
          </div>
        ) : activeCategory === 'tracks' ? (
          tracks.length === 0 ? (
            <div className="bg-[#15171e] border border-white/5 p-8 rounded-2xl text-center text-zinc-400">
              <span className="material-symbols-outlined text-[40px] text-zinc-600 mb-2">
                search_off
              </span>
              <p className="text-sm font-mono font-semibold text-white">Nenhum resultado encontrado</p>
              <p className="text-xs font-mono mt-1 text-zinc-500">
                Tente buscar por termos como "Cybernetic", "Focus" ou "Synthwave".
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {tracks.map((track) => {
                const isFav = Boolean(favoritesMap[track.id]);
                const isDown = Boolean(downloadMap[track.id]);
                const isYouTube = track.source === 'youtube' || track.origin === 'YOUTUBE';

                return (
                  <div
                    key={track.id}
                    onClick={() => playerService.playTrack(track, tracks)}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#15171e] hover:bg-[#1a1c24] transition-all group cursor-pointer border border-white/5 hover:border-red-500/30 shadow-sm"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-black border border-white/10">
                        <img
                          src={track.image}
                          alt={track.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="material-symbols-outlined text-white filled">
                            play_arrow
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col min-w-0">
                        <h3 className="text-sm font-mono font-bold text-white truncate group-hover:text-red-400 transition-colors">
                          {track.name}
                        </h3>
                        <p className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                          {track.artist_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={(e) => handleToggleFavorite(track, e)}
                        className={`p-2 rounded-full transition-colors ${
                          isFav ? 'text-red-500' : 'text-zinc-500 hover:text-white'
                        }`}
                        title="Favoritar"
                      >
                        <span className={`material-symbols-outlined text-[20px] ${isFav ? 'filled text-red-500' : ''}`}>
                          favorite
                        </span>
                      </button>

                      <button
                        onClick={(e) => {
                          if (isYouTube) {
                            e.stopPropagation();
                            setYtModalTrack(track);
                          } else {
                            handleDownloadOffline(track, e);
                          }
                        }}
                        className={`p-2 rounded-full transition-colors ${
                          isDown ? 'text-red-400' : 'text-zinc-500 hover:text-white'
                        }`}
                        title={isDown ? 'Salvo offline' : 'Baixar'}
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {isDown ? 'check' : 'download'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : activeCategory === 'artists' ? (
          artists.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 bg-[#15171e] rounded-2xl border border-white/5 font-mono text-xs">
              Nenhum canal ou artista encontrado.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {artists.map((artist) => (
                <div
                  key={artist.id}
                  onClick={() => handleOpenArtistDetail(artist)}
                  className="bg-[#15171e] p-4 rounded-2xl border border-white/5 flex flex-col items-center text-center gap-3 hover:bg-[#1a1c24] hover:border-red-500/40 transition-all shadow-md cursor-pointer group"
                >
                  <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-red-500/30 group-hover:border-red-500 shadow-lg group-hover:scale-105 transition-all">
                    <img src={artist.image} alt={artist.name} className="w-full h-full object-cover" />
                  </div>
                  <span className="font-mono font-bold text-sm text-white truncate w-full group-hover:text-red-400">
                    {artist.name}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="p-8 text-center text-zinc-400 bg-[#15171e] rounded-2xl border border-white/5 font-mono text-xs">
            Nenhum resultado encontrado.
          </div>
        )}
      </div>

      {/* Artist Track Detail Modal */}
      {selectedArtist && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in-up">
          <div className="bg-[#0c0608] border border-red-500/30 rounded-t-3xl sm:rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl shadow-red-950/50">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] shrink-0">
                  <img src={selectedArtist.image} alt={selectedArtist.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                    Músicas do Artista
                  </span>
                  <h3 className="text-xl font-extrabold text-white">{selectedArtist.name}</h3>
                </div>
              </div>

              <button
                onClick={() => setSelectedArtist(null)}
                className="p-2 text-gray-400 hover:text-white bg-white/5 rounded-full"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Play All Artist Tracks button */}
            {artistTracks.length > 0 && (
              <button
                onClick={() => {
                  playerService.playTrack(artistTracks[0], artistTracks);
                  setSelectedArtist(null);
                }}
                className="w-full py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-red-900/40 transition-all flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                Tocar Todas as Músicas ({artistTracks.length})
              </button>
            )}

            {/* Track List */}
            {isLoadingArtistTracks ? (
              <div className="py-12 text-center text-gray-400 flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-red-500 animate-spin text-[32px]">sync</span>
                Carregando faixas do artista...
              </div>
            ) : artistTracks.length === 0 ? (
              <div className="py-8 text-center text-gray-400">
                Nenhuma faixa carregada para este artista.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {artistTracks.map((tr) => (
                  <div
                    key={tr.id}
                    onClick={() => {
                      playerService.playTrack(tr, artistTracks);
                      setSelectedArtist(null);
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] transition-all cursor-pointer border border-white/5 hover:border-red-500/30"
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-black">
                      <img src={tr.image} alt={tr.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{tr.name}</p>
                      <p className="text-xs text-gray-400 truncate">{tr.artist_name}</p>
                    </div>
                    <span className="material-symbols-outlined text-red-400">play_circle</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {ytModalTrack && (
        <YouTubeDownloadModal
          track={ytModalTrack}
          onClose={() => setYtModalTrack(null)}
        />
      )}
    </div>
  );
};
