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

const PRESET_COVERS = [
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600&auto=format&fit=crop&q=80'
];

const SUGGESTED_NAMES = [
  '⚡ Foco Total',
  '☕ Code & Coffee',
  '🚀 Produtividade Extrema',
  '🎧 Lo-Fi & Chill',
  '🔥 Treino & Energia',
  '🌙 Som Noturno'
];

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  isOpen,
  onClose,
  trackToAdd,
  onPlaylistUpdated
}) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedCover, setSelectedCover] = useState(PRESET_COVERS[0]);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadPlaylists();
      if (!trackToAdd) {
        setIsCreating(true);
      }
    }
  }, [isOpen]);

  const loadPlaylists = async () => {
    const list = await offlineStorage.getPlaylists();
    setPlaylists(list);
  };

  if (!isOpen) return null;

  // 1-Click Quick Playlist Creation (Spotify-style)
  const handleQuickCreate = async (customName?: string) => {
    setLoading(true);
    try {
      const nextNumber = playlists.length + 1;
      const title = customName || (newTitle.trim() || `Minha Playlist #${nextNumber}`);
      const tracks = trackToAdd ? [trackToAdd] : [];
      
      const newPl = await musicService.createPlaylist(title, newDesc.trim() || 'Criada no WorkSound', tracks);
      
      // If a cover was selected, update it
      if (selectedCover && !tracks.length) {
        newPl.coverImage = selectedCover;
        await offlineStorage.savePlaylist(newPl);
      }

      setNewTitle('');
      setNewDesc('');
      setIsCreating(false);
      await loadPlaylists();
      if (onPlaylistUpdated) onPlaylistUpdated();
      onClose();
    } catch (err) {
      console.error('Failed to create playlist:', err);
    } finally {
      setLoading(false);
    }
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
      coverImage: playlist.coverImage || trackToAdd.image,
      updatedAt: new Date().toISOString()
    };

    await offlineStorage.savePlaylist(updatedPlaylist);
    await loadPlaylists();
    if (onPlaylistUpdated) onPlaylistUpdated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#0e0e13] border border-white/10 rounded-3xl p-6 text-zinc-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 font-bold shadow-md">
              <span className="material-symbols-outlined text-[22px]">queue_music</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                {trackToAdd ? 'Adicionar à Playlist' : 'Criar Nova Playlist'}
              </h2>
              <p className="text-xs text-zinc-400">Estilo Spotify com 1 clique</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Selected Track Preview if adding track */}
        {trackToAdd && (
          <div className="mb-4 p-3 bg-[#15151e] rounded-2xl flex items-center gap-3 border border-white/10 relative z-10">
            <img
              src={trackToAdd.image}
              alt={trackToAdd.name}
              className="w-12 h-12 rounded-xl object-cover border border-white/10 shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-red-400">Música selecionada</p>
              <p className="text-sm font-bold truncate text-white mt-0.5">{trackToAdd.name}</p>
              <p className="text-xs text-zinc-400 truncate">{trackToAdd.artist_name}</p>
            </div>
          </div>
        )}

        {/* Quick 1-Click Spotify Creation Button */}
        <div className="mb-4 relative z-10">
          <button
            onClick={() => handleQuickCreate()}
            disabled={loading}
            className="w-full py-3 px-4 bg-gradient-to-r from-red-600 via-rose-600 to-red-500 hover:from-red-500 hover:to-rose-500 text-white font-bold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 active:scale-98 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>+ Criar Playlist Rápida (1 Clique)</span>
          </button>
        </div>

        {/* Toggle between creation or existing list */}
        <div className="flex border-b border-white/10 bg-[#09090d] p-1 gap-1 rounded-xl text-xs mb-4 relative z-10">
          <button
            onClick={() => setIsCreating(true)}
            className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
              isCreating ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">tune</span>
            Personalizar
          </button>
          <button
            onClick={() => setIsCreating(false)}
            className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
              !isCreating ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">library_music</span>
            Existentes ({playlists.length})
          </button>
        </div>

        {/* Body content */}
        <div className="overflow-y-auto space-y-4 flex-1 pr-1 relative z-10">
          {isCreating ? (
            <div className="space-y-4">
              {/* Quick name chips */}
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1.5 uppercase tracking-wider">
                  Sugestões Rápidas:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_NAMES.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setNewTitle(sug)}
                      className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${
                        newTitle === sug
                          ? 'bg-red-600/30 border-red-500 text-white font-bold'
                          : 'bg-[#15151e] border-white/10 text-zinc-300 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title input */}
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Nome da Playlist
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={`Minha Playlist #${playlists.length + 1}`}
                  className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-2.5 px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Descrição (Opcional)
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Ex: Minhas melhores faixas para programar"
                  className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-2.5 px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>

              {/* Preset Cover Selector */}
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1.5 uppercase tracking-wider">
                  Estilo de Capa:
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {PRESET_COVERS.map((cover, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedCover(cover)}
                      className={`aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                        selectedCover === cover ? 'border-red-500 scale-105 shadow-md shadow-red-950' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={cover} alt="Cover" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleQuickCreate(newTitle)}
                disabled={loading}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-2xl text-sm transition-all shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">save</span>
                    Salvar e Criar Playlist
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {playlists.length === 0 ? (
                <div className="text-center py-8 text-zinc-500 space-y-2">
                  <span className="material-symbols-outlined text-[36px] text-zinc-600">playlist_add</span>
                  <p className="text-xs">Você ainda não tem playlists criadas.</p>
                  <button
                    type="button"
                    onClick={() => setIsCreating(true)}
                    className="text-xs text-red-400 font-bold hover:underline"
                  >
                    Clique aqui para criar a primeira
                  </button>
                </div>
              ) : (
                playlists.map((pl) => {
                  const hasTrack = trackToAdd && pl.tracks.some(t => t.id === trackToAdd.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => handleAddToPlaylist(pl)}
                      className="w-full p-3 bg-[#15151e] hover:bg-[#1f1f2b] border border-white/10 hover:border-red-500/40 rounded-2xl flex items-center justify-between text-left transition-all active:scale-98 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={pl.coverImage || (pl.tracks[0]?.image) || PRESET_COVERS[0]}
                          alt={pl.name}
                          className="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0 shadow-sm"
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-white group-hover:text-red-400 transition-colors truncate">
                            {pl.name}
                          </h4>
                          <p className="text-xs text-zinc-400">
                            {pl.tracks.length} {pl.tracks.length === 1 ? 'música' : 'músicas'}
                          </p>
                        </div>
                      </div>

                      {trackToAdd && (
                        <div className="shrink-0 pl-2">
                          {hasTrack ? (
                            <span className="text-[11px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">check</span>
                              Já Adicionada
                            </span>
                          ) : (
                            <span className="text-[11px] bg-red-600/20 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-full font-bold flex items-center gap-1 group-hover:bg-red-600 group-hover:text-white transition-all">
                              <span className="material-symbols-outlined text-[14px]">add</span>
                              Adicionar
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
