import React, { useState, useEffect } from 'react';
import { Track, StorageInfo } from '../types/music';
import { offlineStorage } from '../storage/OfflineStorage';
import { playerService } from '../services/player/PlayerService';
import { libraryStorage } from '../storage/LibraryStorage';

interface OfflineViewProps {
  onNavigateSettings: () => void;
  onOpenImportModal: () => void;
}

export const OfflineView: React.FC<OfflineViewProps> = ({
  onNavigateSettings,
  onOpenImportModal
}) => {
  const [offlineTracks, setOfflineTracks] = useState<Track[]>([]);
  const [importedTracks, setImportedTracks] = useState<Track[]>([]);
  const [storageInfo, setStorageInfo] = useState<StorageInfo>({
    usedBytes: 0,
    totalBytes: 10 * 1024 * 1024 * 1024,
    offlineTrackCount: 0,
    importedTrackCount: 0
  });
  const [activeFilter, setActiveCategoryFilter] = useState<'all' | 'downloaded' | 'imported'>('all');

  useEffect(() => {
    loadOfflineData();
  }, []);

  const loadOfflineData = async () => {
    const settings = await offlineStorage.getSettings();
    const info = await offlineStorage.getStorageInfo(settings.storageLimitGB);
    setStorageInfo(info);

    const offline = await offlineStorage.getOfflineTracks();
    const imported = await offlineStorage.getImportedTracks();
    setOfflineTracks(offline);
    setImportedTracks(imported);
  };

  const handleRemoveTrack = async (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Deseja remover esta faixa do armazenamento offline?')) {
      await offlineStorage.removeOfflineTrack(trackId);
      await loadOfflineData();
    }
  };

  const handlePlayTrack = (track: Track, list: Track[]) => {
    playerService.playTrack(track, list);
  };

  const usedPercent = Math.min(
    100,
    Math.round((storageInfo.usedBytes / (storageInfo.totalBytes || 1)) * 100)
  );

  const displayTracks =
    activeFilter === 'downloaded'
      ? offlineTracks
      : activeFilter === 'imported'
      ? importedTracks
      : [...offlineTracks, ...importedTracks];

  return (
    <div className="flex flex-col gap-8 pb-32 pt-4 px-4 md:px-8 max-w-[1440px] mx-auto w-full">
      {/* Offline Header */}
      <section className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-red-500 text-3xl filled">
            cloud_off
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Modo Offline
          </h1>
        </div>
        <p className="text-sm text-gray-400">
          Sua música disponível para reproduzir sem necessidade de conexão com a internet.
        </p>
      </section>

      {/* Storage Meter Info Card */}
      <section className="bg-white/[0.03] rounded-2xl border border-white/10 p-6 shadow-xl flex flex-col gap-4">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">ARMAZENAMENTO LOCAL</span>
            <h2 className="text-base font-bold text-white mb-0.5">Espaço Utilizado</h2>
            <p className="text-xs text-gray-400">
              {libraryStorage.formatBytes(storageInfo.usedBytes)} / {libraryStorage.formatBytes(storageInfo.totalBytes)}
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-red-400">{usedPercent}%</span>
            <button
              onClick={onNavigateSettings}
              className="block text-[11px] text-gray-400 hover:text-white underline mt-0.5"
            >
              Gerenciar limite
            </button>
          </div>
        </div>

        <div className="w-full bg-white/5 h-2.5 rounded-full overflow-hidden border border-white/10">
          <div
            className="bg-gradient-to-r from-red-600 to-rose-500 h-full rounded-full transition-all duration-700 shadow-[0_0_12px_rgba(239,68,68,0.6)]"
            style={{ width: `${Math.max(2, usedPercent)}%` }}
          />
        </div>

        <div className="flex justify-between text-xs text-gray-400 pt-1">
          <span>{storageInfo.offlineTrackCount} baixadas do Jamendo</span>
          <span>{storageInfo.importedTrackCount} importadas do dispositivo</span>
        </div>
      </section>

      {/* Filter Chips & Action */}
      <div className="flex justify-between items-center gap-3">
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
          <button
            onClick={() => setActiveCategoryFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
              activeFilter === 'all'
                ? 'bg-red-600 text-white shadow-md shadow-red-950/40'
                : 'bg-white/[0.03] border border-white/10 text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            Todas ({offlineTracks.length + importedTracks.length})
          </button>

          <button
            onClick={() => setActiveCategoryFilter('downloaded')}
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
              activeFilter === 'downloaded'
                ? 'bg-red-600 text-white shadow-md shadow-red-950/40'
                : 'bg-white/[0.03] border border-white/10 text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            Baixadas ({offlineTracks.length})
          </button>

          <button
            onClick={() => setActiveCategoryFilter('imported')}
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
              activeFilter === 'imported'
                ? 'bg-red-600 text-white shadow-md shadow-red-950/40'
                : 'bg-white/[0.03] border border-white/10 text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            Importadas ({importedTracks.length})
          </button>
        </div>

        <button
          onClick={onOpenImportModal}
          className="text-xs text-red-400 hover:text-red-300 hover:underline font-semibold flex items-center gap-1 shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          Importar
        </button>
      </div>

      {/* Offline Music List / Grid */}
      <section>
        {displayTracks.length === 0 ? (
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-12 text-center text-gray-400 flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-[48px] text-gray-600">
              download_for_offline
            </span>
            <div>
              <p className="text-base font-semibold text-white">
                Nenhuma música disponível offline
              </p>
              <p className="text-xs text-gray-400 mt-1 max-w-sm">
                Pesquise faixas com permissão de download e salve para ouvir offline, ou importe seus próprios arquivos de áudio.
              </p>
            </div>
            <button
              onClick={onOpenImportModal}
              className="px-5 py-2.5 bg-red-600 text-white rounded-full font-semibold text-xs hover:bg-red-500 transition-colors shadow-md shadow-red-950/40"
            >
              Importar Áudio do Dispositivo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayTracks.map((track, idx) => (
              <div
                key={track.id}
                onClick={() => handlePlayTrack(track, displayTracks)}
                style={{ animationDelay: `${idx * 40}ms` }}
                className="animate-fade-in-up bg-zinc-900/60 border border-white/10 rounded-2xl p-3.5 flex items-center gap-4 hover:bg-zinc-800/80 transition-all duration-200 cursor-pointer group shadow-sm hover:border-red-500/30 active:scale-[0.98]"
              >
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 relative bg-[#080305] border border-white/10">
                  <img
                    src={track.image}
                    alt={track.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="material-symbols-outlined text-white filled">
                      play_arrow
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate group-hover:text-red-400 transition-colors">
                    {track.name}
                  </h3>
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {track.artist_name}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-red-300 bg-red-600/20 px-2 py-0.5 rounded-md font-mono border border-red-500/20">
                      {track.origin === 'LOCAL_IMPORT' ? '📱 Importada' : '📥 Offline'}
                    </span>
                    {track.size && (
                      <span className="text-[10px] text-gray-400">
                        {libraryStorage.formatBytes(track.size)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="material-symbols-outlined text-red-500 text-[20px] filled">
                    download_done
                  </span>
                  <button
                    onClick={(e) => handleRemoveTrack(track.id, e)}
                    className="p-1.5 text-gray-400 hover:text-red-400 transition-colors"
                    title="Remover do armazenamento offline"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
