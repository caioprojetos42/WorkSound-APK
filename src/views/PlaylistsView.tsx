import React, { useState, useEffect } from 'react';
import { Playlist, Track } from '../types/music';
import { offlineStorage } from '../storage/OfflineStorage';
import { playerService } from '../services/player/PlayerService';
import { musicService } from '../services/music/MusicService';
import { LocalGenreExplorer } from '../components/LocalGenreExplorer';
import { YouTubeDownloadModal } from '../components/YouTubeDownloadModal';

interface PlaylistsViewProps {
  onOpenCreatePlaylist: () => void;
  onOpenPlaylistSelector: (track: Track) => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  onOpenCreatePlaylist,
  onOpenPlaylistSelector
}) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [ytModalTrack, setYtModalTrack] = useState<Track | null>(null);

  useEffect(() => {
    loadPlaylists();
  }, []);

  const loadPlaylists = async () => {
    const list = await offlineStorage.getPlaylists();
    setPlaylists(list);
    if (list.length > 0 && !selectedPlaylist) {
      setSelectedPlaylist(list[0]);
    }
  };

  const handlePlayPlaylist = (playlist: Playlist) => {
    if (playlist.tracks.length > 0) {
      playerService.playTrack(playlist.tracks[0], playlist.tracks);
    }
  };

  const handleDeletePlaylist = async (playlistId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Tem certeza de que deseja excluir esta playlist?')) {
      await offlineStorage.deletePlaylist(playlistId);
      if (selectedPlaylist?.id === playlistId) {
        setSelectedPlaylist(null);
      }
      await loadPlaylists();
    }
  };

  const handleRemoveTrack = async (playlist: Playlist, trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedTracks = playlist.tracks.filter(t => t.id !== trackId);
    const updated: Playlist = {
      ...playlist,
      tracks: updatedTracks,
      updatedAt: new Date().toISOString()
    };
    await offlineStorage.savePlaylist(updated);
    setSelectedPlaylist(updated);
    await loadPlaylists();
  };

  const handleDownloadEligibleTracks = async (playlist: Playlist) => {
    for (const track of playlist.tracks) {
      if (track.audiodownload_allowed) {
        await musicService.downloadTrackOffline(track);
      }
    }
    alert('Downloads de faixas permitidas concluídos ou em andamento!');
  };

  const calculateTotalDuration = (tracks: Track[]) => {
    const totalSecs = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
    const mins = Math.floor(totalSecs / 60);
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return hours > 0 ? `${hours}h ${remMins}m` : `${mins}m`;
  };

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col gap-10 pb-32 pt-4 px-4 md:px-8 max-w-[1440px] mx-auto w-full">
      {/* LOCAL GENRE & ARTIST PLAYLIST EXPLORER */}
      <LocalGenreExplorer
        onOpenPlaylistSelector={onOpenPlaylistSelector}
        onOpenYtDownloadModal={(track) => setYtModalTrack(track)}
      />

      <div className="w-full border-b border-white/10 my-2" />

      {/* Header for User Custom Playlists */}
      <div className="flex items-center justify-between w-full">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">ORGANIZAÇÃO DE ÁUDIO</span>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight mt-0.5">
            Suas Playlists Personalizadas
          </h1>
        </div>
        <button
          onClick={onOpenCreatePlaylist}
          className="bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm hover:from-red-500 hover:to-rose-500 transition-all hover:scale-95 shadow-lg shadow-red-950/50"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Nova Playlist</span>
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-12 text-center text-gray-400 flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-[56px] text-red-500">
            queue_music
          </span>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white">Nenhuma playlist criada</h2>
            <p className="text-xs text-gray-400">
              Crie uma playlist para organizar suas músicas de foco e trabalho.
            </p>
          </div>
          <button
            onClick={onOpenCreatePlaylist}
            className="px-6 py-2.5 bg-red-600 text-white rounded-full font-semibold text-sm hover:bg-red-500 transition-colors shadow-md shadow-red-950/40"
          >
            Criar Minha Primeira Playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Playlist Cards Grid */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {playlists.map((pl, idx) => {
                const isSelected = selectedPlaylist?.id === pl.id;
                return (
                  <div
                    key={pl.id}
                    onClick={() => setSelectedPlaylist(pl)}
                    style={{ animationDelay: `${idx * 50}ms` }}
                    className={`animate-fade-in-up bg-zinc-900/60 border rounded-2xl p-3.5 flex flex-col gap-3 hover:bg-zinc-800/80 transition-all duration-200 cursor-pointer relative group active:scale-[0.98] ${
                      isSelected
                        ? 'border-red-500 ring-2 ring-red-500/30 bg-zinc-900 shadow-lg shadow-red-950/20'
                        : 'border-white/10'
                    }`}
                  >
                    <div className="aspect-square grid grid-cols-2 gap-1 rounded-xl overflow-hidden bg-[#080305] relative border border-white/5">
                      {pl.tracks.slice(0, 4).map((t, idx) => (
                        <img
                          key={idx}
                          src={t.image}
                          alt={t.name}
                          className="w-full h-full object-cover"
                        />
                      ))}
                      {pl.tracks.length < 4 &&
                        Array.from({ length: 4 - pl.tracks.length }).map((_, idx) => (
                          <div
                            key={idx}
                            className="bg-white/5 flex items-center justify-center text-gray-600"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              music_note
                            </span>
                          </div>
                        ))}

                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
                        <span className="material-symbols-outlined text-[36px] text-red-500 filled">
                          play_circle
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-start w-full min-w-0">
                      <div className="flex flex-col flex-1 overflow-hidden">
                        <h3 className="font-semibold text-sm text-white truncate group-hover:text-red-400 transition-colors">
                          {pl.name}
                        </h3>
                        <p className="text-xs text-gray-400 truncate">
                          {pl.tracks.length} {pl.tracks.length === 1 ? 'faixa' : 'faixas'}
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeletePlaylist(pl.id, e)}
                        className="text-gray-400 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Excluir playlist"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Playlist Detailed View */}
          {selectedPlaylist && (
            <div className="lg:col-span-6 bg-[#15171e] border-l-2 border-red-500 border border-white/10 rounded-3xl p-6 flex flex-col gap-6 sticky top-24 shadow-2xl">
              <div className="flex gap-5 items-start">
                <div className="w-32 h-32 rounded-2xl grid grid-cols-2 gap-1 overflow-hidden shadow-2xl shrink-0 border border-white/10 bg-black">
                  {selectedPlaylist.tracks.slice(0, 4).map((t, idx) => (
                    <img key={idx} src={t.image} alt={t.name} className="w-full h-full object-cover" />
                  ))}
                  {selectedPlaylist.tracks.length === 0 && (
                    <div className="col-span-2 row-span-2 flex items-center justify-center text-zinc-600">
                      <span className="material-symbols-outlined text-[40px]">
                        queue_music
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[10px] uppercase font-mono font-bold text-zinc-400 tracking-widest mb-1">
                    PLAYLIST
                  </span>
                  <h3 className="text-3xl md:text-4xl font-black text-white truncate leading-tight">
                    {selectedPlaylist.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                    {selectedPlaylist.description || 'High-intensity instrumental tracks for deep work and coding sessions. Maintained by WorkSound Curators.'}
                  </p>
                  <p className="text-xs font-mono text-zinc-400 mt-2 font-semibold">
                    {selectedPlaylist.tracks.length} Tracks • {calculateTotalDuration(selectedPlaylist.tracks)}
                  </p>
                </div>
              </div>

              {/* Action Buttons matching Screenshot 2 */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handlePlayPlaylist(selectedPlaylist)}
                  disabled={selectedPlaylist.tracks.length === 0}
                  className="w-12 h-12 rounded-2xl bg-[#ef4444] text-white flex items-center justify-center hover:bg-red-600 transition-all shadow-lg shadow-red-950/40 disabled:opacity-50 active:scale-95"
                  title="Reproduzir Playlist"
                >
                  <span className="material-symbols-outlined filled text-[28px]">
                    play_arrow
                  </span>
                </button>

                <button
                  onClick={() => handleDownloadEligibleTracks(selectedPlaylist)}
                  disabled={selectedPlaylist.tracks.length === 0}
                  className="w-12 h-12 rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 text-zinc-300 hover:text-white flex items-center justify-center transition-colors active:scale-95"
                  title="Baixar Elegíveis"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    download
                  </span>
                </button>

                <button
                  className="w-12 h-12 rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 text-zinc-300 hover:text-white flex items-center justify-center transition-colors active:scale-95"
                  title="Opções"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    more_horiz
                  </span>
                </button>
              </div>

              {/* Download Availability Breakdown Badge */}
              {selectedPlaylist.tracks.length > 0 && (
                <div className="bg-[#1a1c24] p-3 rounded-xl border border-white/5 text-xs text-zinc-400 flex justify-between items-center font-mono">
                  <span>
                    <strong className="text-red-400 font-bold">
                      {selectedPlaylist.tracks.filter(t => t.audiodownload_allowed).length}
                    </strong>{' '}
                    disponíveis offline
                  </span>
                  <span className="text-zinc-600">|</span>
                  <span>
                    <strong className="text-zinc-300 font-bold">
                      {selectedPlaylist.tracks.filter(t => !t.audiodownload_allowed).length}
                    </strong>{' '}
                    somente streaming
                  </span>
                </div>
              )}

              {/* Track Table Header matching Screenshot 2 */}
              <div className="flex items-center justify-between px-3 text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider border-b border-white/10 pb-2">
                <div className="flex items-center gap-4">
                  <span className="w-4 text-center">#</span>
                  <span>Title</span>
                </div>
                <span className="material-symbols-outlined text-sm">schedule</span>
              </div>

              {/* Track List */}
              <div className="flex flex-col gap-1 max-h-[350px] overflow-y-auto hide-scrollbar">
                {selectedPlaylist.tracks.length === 0 ? (
                  <p className="text-xs font-mono text-center text-zinc-500 py-8">
                    Esta playlist está vazia. Adicione músicas clicando no menu de opções de qualquer faixa.
                  </p>
                ) : (
                  selectedPlaylist.tracks.map((track, idx) => (
                    <div
                      key={track.id}
                      onClick={() => playerService.playTrack(track, selectedPlaylist.tracks)}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#1a1c24] transition-colors group cursor-pointer border border-transparent hover:border-white/5"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <span className="w-4 text-center font-mono text-xs text-zinc-400 font-semibold group-hover:text-red-400">
                          {idx + 1}
                        </span>
                        <img
                          src={track.image}
                          alt={track.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/10"
                        />
                        <div className="flex flex-col min-w-0">
                          <p className="text-xs font-mono font-bold text-white truncate group-hover:text-red-400 transition-colors">
                            {track.name}
                          </p>
                          <p className="text-[10px] font-mono text-zinc-400 truncate">
                            {track.artist_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono text-zinc-400">
                          {formatDuration(track.duration)}
                        </span>

                        <button
                          onClick={(e) => handleRemoveTrack(selectedPlaylist, track.id, e)}
                          className="text-zinc-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Remover da playlist"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            close
                          </span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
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
