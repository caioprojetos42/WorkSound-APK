import React, { useState, useEffect } from 'react';
import { Track, Playlist } from '../types/music';
import { offlineStorage } from '../storage/OfflineStorage';
import { musicService } from '../services/music/MusicService';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  trackToAdd?: Track | null;
  onPlaylistUpdated?: () => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  isOpen,
  onClose,
  trackToAdd,
  onPlaylistUpdated
}) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadPlaylists();
    }
  }, [isOpen]);

  const loadPlaylists = async () => {
    const list = await offlineStorage.getPlaylists();
    setPlaylists(list);
  };

  if (!isOpen) return null;

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const tracks = trackToAdd ? [trackToAdd] : [];
    await musicService.createPlaylist(newTitle.trim(), newDesc.trim(), tracks);
    setNewTitle('');
    setNewDesc('');
    setIsCreating(false);
    await loadPlaylists();
    if (onPlaylistUpdated) onPlaylistUpdated();
    if (trackToAdd) onClose();
  };

  const handleAddToPlaylist = async (playlist: Playlist) => {
    if (!trackToAdd) return;

    const exists = playlist.tracks.some(t => t.id === trackToAdd.id);
    let updatedTracks = playlist.tracks;
    if (!exists) {
      updatedTracks = [...playlist.tracks, trackToAdd];
    }

    const updatedPlaylist: Playlist = {
      ...playlist,
      tracks: updatedTracks,
      updatedAt: new Date().toISOString()
    };

    await offlineStorage.savePlaylist(updatedPlaylist);
    await loadPlaylists();
    if (onPlaylistUpdated) onPlaylistUpdated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in-up">
      <div className="w-full max-w-md bg-[#0a0a0c] border border-white/10 rounded-2xl p-6 text-gray-100 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-full transition-colors"
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-red-500">queue_music</span>
          {trackToAdd ? 'Adicionar à Playlist' : 'Suas Playlists'}
        </h2>

        {trackToAdd && (
          <div className="mb-4 p-3 bg-white/[0.03] rounded-xl flex items-center gap-3 border border-white/10">
            <img
              src={trackToAdd.image}
              alt={trackToAdd.name}
              className="w-10 h-10 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate text-white">{trackToAdd.name}</p>
              <p className="text-xs text-gray-400 truncate">{trackToAdd.artist_name}</p>
            </div>
          </div>
        )}

        {isCreating ? (
          <form onSubmit={handleCreateNew} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Nome da Playlist
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex: Minha Lista de Foco"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Descrição (opcional)
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Ex: Músicas para programar"
                className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-500 transition-colors text-sm shadow-md shadow-red-950/40"
              >
                Criar
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <button
              onClick={() => setIsCreating(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-red-600/20 text-red-300 border border-red-500/30 rounded-xl font-semibold hover:bg-red-600/30 transition-colors text-sm"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Criar Nova Playlist
            </button>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {playlists.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-4">
                  Nenhuma playlist criada ainda.
                </p>
              ) : (
                playlists.map((pl) => (
                  <div
                    key={pl.id}
                    onClick={() => trackToAdd && handleAddToPlaylist(pl)}
                    className="flex items-center justify-between p-3 bg-white/[0.03] hover:bg-white/[0.08] rounded-xl cursor-pointer border border-white/5 transition-colors hover:border-red-500/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                        {pl.coverImage ? (
                          <img
                            src={pl.coverImage}
                            alt={pl.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="material-symbols-outlined text-gray-400">
                            queue_music
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{pl.name}</p>
                        <p className="text-xs text-gray-400">
                          {pl.tracks.length} {pl.tracks.length === 1 ? 'faixa' : 'faixas'}
                        </p>
                      </div>
                    </div>

                    {trackToAdd && (
                      <span className="material-symbols-outlined text-red-500 text-[20px]">
                        add_circle
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
