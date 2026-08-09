import React, { useState } from 'react';
import { CURATED_GENRES, CuratedGenre, CuratedArtist } from '../data/localPlaylistsData';
import { Track } from '../types/music';
import { playerService } from '../services/player/PlayerService';

interface LocalGenreExplorerProps {
  onOpenPlaylistSelector?: (track: Track) => void;
  onOpenYtDownloadModal?: (track: Track) => void;
}

export const LocalGenreExplorer: React.FC<LocalGenreExplorerProps> = ({
  onOpenPlaylistSelector,
  onOpenYtDownloadModal
}) => {
  const [selectedGenre, setSelectedGenre] = useState<CuratedGenre | null>(CURATED_GENRES[0]); // Default Funk
  const [selectedArtist, setSelectedArtist] = useState<CuratedArtist | null>(CURATED_GENRES[0].artists[0]);

  const handleSelectGenre = (genre: CuratedGenre) => {
    setSelectedGenre(genre);
    if (genre.artists.length > 0) {
      setSelectedArtist(genre.artists[0]);
    } else {
      setSelectedArtist(null);
    }
  };

  const handleSelectArtist = (artist: CuratedArtist) => {
    setSelectedArtist(artist);
  };

  const handlePlayArtistTracks = (artist: CuratedArtist) => {
    if (artist.tracks.length > 0) {
      playerService.playTrack(artist.tracks[0], artist.tracks);
    }
  };

  const handlePlayGenreAll = (genre: CuratedGenre) => {
    const allTracks: Track[] = genre.artists.flatMap(a => a.tracks);
    if (allTracks.length > 0) {
      playerService.playTrack(allTracks[0], allTracks);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">
            DISCOGRAFIAS LOCAIS & GÊNEROS
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight mt-0.5 flex items-center gap-2">
            <span>Playlists por Gênero & Artista</span>
            <span className="text-xs bg-red-600/30 text-red-300 border border-red-500/30 px-2.5 py-0.5 rounded-full font-bold">
              {CURATED_GENRES.length} Gêneros
            </span>
          </h2>
        </div>

        {selectedGenre && (
          <button
            onClick={() => handlePlayGenreAll(selectedGenre)}
            className="self-start sm:self-auto bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-2 shadow-lg shadow-red-950/50 transition-all hover:scale-105"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            <span>Tocar Todo {selectedGenre.name}</span>
          </button>
        )}
      </div>

      {/* STEP 1: Genre Cards Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CURATED_GENRES.map((genre) => {
          const isSelected = selectedGenre?.id === genre.id;
          const totalTracks = genre.artists.reduce((acc, a) => acc + a.tracks.length, 0);

          return (
            <button
              key={genre.id}
              onClick={() => handleSelectGenre(genre)}
              className={`relative overflow-hidden rounded-2xl p-4 flex flex-col justify-between text-left transition-all duration-300 border ${
                isSelected
                  ? 'border-red-500 shadow-xl shadow-red-950/40 bg-zinc-900 text-white'
                  : 'border-white/10 bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-400 hover:text-white'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className={`material-symbols-outlined text-2xl ${isSelected ? 'text-red-500' : 'text-zinc-400'}`}>
                  {genre.icon}
                </span>
                <span className="text-[10px] font-semibold bg-white/5 text-zinc-300 border border-white/5 px-2 py-0.5 rounded-full">
                  {genre.artists.length} Artistas
                </span>
              </div>

              <div className="mt-6">
                <h3 className={`font-bold text-sm leading-tight truncate ${isSelected ? 'text-white' : 'text-zinc-200'}`}>
                  {genre.name}
                </h3>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  {totalTracks} Músicas
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* STEP 2 & 3: Selected Genre Details (Artists & Tracks) */}
      {selectedGenre && (
        <div className="bg-zinc-900/60 border border-white/10 rounded-3xl p-5 md:p-6 flex flex-col gap-6 shadow-xl">
          {/* Breadcrumb path */}
          <div className="flex items-center gap-2 text-xs text-zinc-400 border-b border-white/10 pb-4">
            <span className="text-red-400 font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">library_music</span>
              {selectedGenre.name}
            </span>
            <span>&gt;</span>
            <span className="text-white font-semibold">
              {selectedArtist ? selectedArtist.name : 'Selecione um Artista'}
            </span>
          </div>

          {/* Artists List in selected Genre */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Artistas em {selectedGenre.name}
            </h4>
            <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
              {selectedGenre.artists.map((artist) => {
                const isSelected = selectedArtist?.id === artist.id;
                return (
                  <button
                    key={artist.id}
                    onClick={() => handleSelectArtist(artist)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border text-xs font-semibold shrink-0 transition-all ${
                      isSelected
                        ? 'bg-red-600/30 border-red-500 text-white shadow-lg shadow-red-950/40'
                        : 'bg-white/[0.03] border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <img
                      src={artist.image}
                      alt={artist.name}
                      className="w-8 h-8 rounded-full object-cover border border-white/20"
                    />
                    <div className="text-left">
                      <p className="text-xs font-bold truncate">{artist.name}</p>
                      <p className="text-[10px] text-gray-400 font-normal">{artist.tracks.length} Músicas</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tracks of Selected Artist */}
          {selectedArtist ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>Músicas de {selectedArtist.name}</span>
                  </h3>
                  {selectedArtist.bio && (
                    <p className="text-xs text-gray-400 mt-0.5">{selectedArtist.bio}</p>
                  )}
                </div>

                <button
                  onClick={() => handlePlayArtistTracks(selectedArtist)}
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-md shadow-red-950/40 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                  <span>Tocar Artista</span>
                </button>
              </div>

              {/* Track Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedArtist.tracks.map((track) => (
                  <div
                    key={track.id}
                    onClick={() => playerService.playTrack(track, selectedArtist.tracks)}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-red-500/30 hover:bg-white/[0.06] transition-all group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                      <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/10">
                        <img
                          src={track.image}
                          alt={track.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="material-symbols-outlined text-white text-[20px]">
                            play_arrow
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-white truncate group-hover:text-red-400 transition-colors">
                            {track.name}
                          </p>
                          <span className="text-[10px] bg-red-600/20 text-red-300 border border-red-500/30 px-1.5 py-0.5 rounded font-semibold shrink-0 flex items-center gap-1">
                            <span>▶</span> YouTube
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 truncate mt-0.5">
                          {track.artist_name} • {track.album_name || 'Single'}
                        </p>
                      </div>
                    </div>

                    {/* Track Actions */}
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {/* Download MP3 via Y2Meta */}
                      {onOpenYtDownloadModal && (
                        <button
                          onClick={() => onOpenYtDownloadModal(track)}
                          className="p-2 rounded-full text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                          title="Baixar MP3 via Y2Meta (1k/2k/3k)"
                        >
                          <span className="material-symbols-outlined text-[20px]">download</span>
                        </button>
                      )}

                      {/* Add to custom user playlist */}
                      {onOpenPlaylistSelector && (
                        <button
                          onClick={() => onOpenPlaylistSelector(track)}
                          className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                          title="Adicionar à Playlist"
                        >
                          <span className="material-symbols-outlined text-[20px]">playlist_add</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-gray-500 text-xs">
              Selecione um artista acima para ver suas músicas.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
