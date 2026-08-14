import React, { useState, useEffect } from 'react';
import { Track, Playlist } from '../types/music';
import { libraryStorage } from '../storage/LibraryStorage';
import { playerService } from '../services/player/PlayerService';

interface LibraryViewProps {
  onNavigateTab: (tab: 'home' | 'search' | 'library' | 'playlists' | 'offline' | 'settings') => void;
  onOpenImportModal: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onNavigateTab,
  onOpenImportModal
}) => {
  const [data, setData] = useState<{
    offlineTracks: Track[];
    importedTracks: Track[];
    playlists: Playlist[];
    favorites: Track[];
    history: Track[];
  }>({
    offlineTracks: [],
    importedTracks: [],
    playlists: [],
    favorites: [],
    history: []
  });

  const [onlyDownloaded, setOnlyDownloaded] = useState(true);

  useEffect(() => {
    loadLibraryData();
  }, []);

  const loadLibraryData = async () => {
    const res = await libraryStorage.getOfflineLibraryData();
    setData(res);
  };

  const categories = [
    {
      id: 'favorites',
      label: 'Favoritos',
      count: `${data.favorites.length} faixas`,
      icon: 'favorite',
      onClick: () => onNavigateTab('home')
    },
    {
      id: 'offline',
      label: 'Músicas Offline',
      count: `${data.offlineTracks.length} faixas`,
      icon: 'offline_pin',
      onClick: () => onNavigateTab('offline')
    },
    {
      id: 'playlists',
      label: 'Playlists',
      count: `${data.playlists.length} playlists`,
      icon: 'queue_music',
      onClick: () => onNavigateTab('playlists')
    },
    {
      id: 'imported',
      label: 'Arquivos Importados',
      count: `${data.importedTracks.length} faixas`,
      icon: 'folder',
      onClick: onOpenImportModal
    },
    {
      id: 'history',
      label: 'Histórico de Reprodução',
      count: `${data.history.length} tocadas`,
      icon: 'history',
      onClick: () => onNavigateTab('home')
    }
  ];

  return (
    <div className="flex flex-col gap-6 pb-36 pt-4 px-4 md:px-8 max-w-[1440px] mx-auto w-full">
      {/* Offline Storage Card matching Screenshot 4 */}
      <div className="bg-[#15171e] rounded-3xl border-l-2 border-red-500 border border-white/5 p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white tracking-tight">Armazenamento Offline</h2>
          <span className="material-symbols-outlined text-zinc-400 text-xl">folder_zip</span>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-zinc-400">Espaço Utilizado</span>
            <span className="text-white font-bold">
              {libraryStorage.formatBytes(data.storageInfo?.usedBytes || 0)} / {libraryStorage.formatBytes(data.storageInfo?.totalBytes || (10 * 1024 * 1024 * 1024))}
            </span>
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-red-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(2, Math.min(100, Math.round(((data.storageInfo?.usedBytes || 0) / (data.storageInfo?.totalBytes || 1)) * 100)))}%` }}
            />
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          {data.offlineTracks.length + data.importedTracks.length} faixas salvas no armazenamento local do seu dispositivo.
        </p>

        <button
          onClick={() => onNavigateTab('offline')}
          className="w-full py-2.5 rounded-2xl border border-white/20 hover:border-white/40 bg-zinc-900/50 hover:bg-zinc-800 text-white font-mono text-xs font-semibold tracking-wide transition-all active:scale-[0.99] mt-1"
        >
          Gerenciar Músicas Offline ({data.offlineTracks.length + data.importedTracks.length})
        </button>
      </div>

      {/* VIEW OPTIONS matching Screenshot 4 */}
      <div className="bg-[#15171e] rounded-2xl border border-white/5 p-4 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
            OPÇÕES DE VISUALIZAÇÃO
          </span>
          <span className="text-sm font-semibold text-white">Exibir apenas músicas offline</span>
        </div>

        <button
          onClick={() => setOnlyDownloaded(!onlyDownloaded)}
          className={`w-12 h-6 rounded-full p-1 transition-colors relative flex items-center ${
            onlyDownloaded ? 'bg-red-500' : 'bg-zinc-700'
          }`}
        >
          <div
            className={`w-4 h-4 rounded-full bg-white transition-transform ${
              onlyDownloaded ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Main Title */}
      <div>
        <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">Sua Biblioteca</h1>
      </div>

      {/* Library Playlist Banners */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          onClick={() => onNavigateTab('playlists')}
          className="relative h-44 rounded-2xl overflow-hidden cursor-pointer group border border-white/10 hover:border-red-500/50 transition-all p-5 flex flex-col justify-end bg-gradient-to-t from-black via-black/60 to-transparent"
        >
          <img
            src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80"
            alt="Deep Focus"
            className="absolute inset-0 w-full h-full object-cover -z-10 group-hover:scale-105 transition-transform duration-500 opacity-40"
          />
          <div className="flex justify-between items-end">
            <div>
              <h3 className="text-2xl font-bold text-white group-hover:text-red-400 transition-colors">
                Deep Focus
              </h3>
              <p className="text-xs font-mono text-zinc-400 mt-1">
                Sua coleção de áudios para concentração
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-900/80 border border-white/20 flex items-center justify-center text-red-400">
              <span className="material-symbols-outlined text-base">check_circle</span>
            </div>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('offline')}
          className="relative h-44 rounded-2xl overflow-hidden cursor-pointer group border border-white/10 hover:border-red-500/50 transition-all p-5 flex flex-col justify-end bg-gradient-to-t from-black via-black/60 to-transparent"
        >
          <img
            src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80"
            alt="Músicas Baixadas"
            className="absolute inset-0 w-full h-full object-cover -z-10 group-hover:scale-105 transition-transform duration-500 opacity-40"
          />
          <div className="flex justify-between items-end">
            <div>
              <h3 className="text-2xl font-bold text-white group-hover:text-red-400 transition-colors">
                Músicas Offline
              </h3>
              <p className="text-xs font-mono text-zinc-400 mt-1">
                {data.offlineTracks.length + data.importedTracks.length} faixas salvas localmente
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-900/80 border border-white/20 flex items-center justify-center text-red-400">
              <span className="material-symbols-outlined text-base">download_for_offline</span>
            </div>
          </div>
        </div>
      </div>

      {/* RECENTLY DOWNLOADED TRACKS Section */}
      <section className="flex flex-col gap-3 mt-2">
        <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">
          MÚSICAS SALVAS DISPONÍVEIS OFFLINE
        </span>

        {data.offlineTracks.length === 0 && data.importedTracks.length === 0 ? (
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 text-center text-zinc-400 flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-3xl text-zinc-600">download_for_offline</span>
            <p className="text-sm font-medium text-white">Nenhuma música offline encontrada</p>
            <p className="text-xs text-zinc-400 max-w-xs">Importe arquivos do seu dispositivo ou navegue pelo app para salvar músicas para ouvir sem internet.</p>
            <button
              onClick={onOpenImportModal}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-full text-xs font-semibold hover:bg-red-500 transition-colors"
            >
              Importar Áudio Local
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {[...data.offlineTracks, ...data.importedTracks].map((t) => (
              <div
                key={t.id}
                onClick={() => playerService.playTrack(t, [...data.offlineTracks, ...data.importedTracks])}
                className="bg-[#15171e] hover:bg-[#1a1c24] border border-white/5 rounded-2xl p-3 flex items-center justify-between transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img src={t.image} alt={t.name} className="w-11 h-11 rounded-xl object-cover border border-white/10" />
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-white group-hover:text-red-400 transition-colors truncate">
                      {t.name}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-400 truncate">
                      {t.artist_name} • {t.origin === 'LOCAL_IMPORT' ? 'Importada' : 'Baixada'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-red-500 text-lg">
                    offline_pin
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick Category Quick Links */}
      <section className="flex flex-col gap-2.5 mt-2">
        {categories.map((cat, idx) => (
          <button
            key={cat.id}
            onClick={cat.onClick}
            style={{ animationDelay: `${idx * 60}ms` }}
            className="animate-fade-in-up flex items-center gap-4 p-3.5 rounded-2xl bg-[#15171e] hover:bg-[#1a1c24] transition-all duration-200 border border-white/5 text-left group shadow-sm hover:border-red-500/40 active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 group-hover:bg-red-600 group-hover:text-white group-hover:scale-105 transition-all">
              <span className="material-symbols-outlined text-[20px]">{cat.icon}</span>
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-base text-white block group-hover:text-red-400 transition-colors">
                {cat.label}
              </span>
              <span className="text-xs font-mono text-zinc-400">{cat.count}</span>
            </div>
            <span className="material-symbols-outlined text-zinc-400 text-[20px] group-hover:translate-x-1.5 transition-transform">
              chevron_right
            </span>
          </button>
        ))}
      </section>

      {/* Import CTA */}
      <section>
        <button
          onClick={onOpenImportModal}
          className="w-full flex items-center justify-center gap-3 p-4 rounded-2xl border border-red-500/30 bg-red-600/15 hover:bg-red-600/25 transition-all text-red-300 font-semibold text-base shadow-md shadow-red-950/30 active:scale-[0.99]"
        >
          <span className="material-symbols-outlined">upload_file</span>
          Importar Arquivos Locais
        </button>
      </section>
    </div>
  );
};
