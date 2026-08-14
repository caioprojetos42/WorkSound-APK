import React, { useState } from 'react';
import { Track } from '../types/music';
import { offlineStorage } from '../storage/OfflineStorage';

interface YouTubeDownloadModalProps {
  track: Track;
  onClose: () => void;
}

export const YouTubeDownloadModal: React.FC<YouTubeDownloadModalProps> = ({ track, onClose }) => {
  const [quality, setQuality] = useState<'1k' | '2k' | '3k'>('3k');
  const [status, setStatus] = useState<'idle' | 'downloading' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const qualityLabel = quality === '1k' ? '128 kbps' : quality === '2k' ? '256 kbps' : '320 kbps (Alta Fidelidade)';

  const handleStartDirectDownload = async () => {
    try {
      setStatus('downloading');
      setProgress(15);

      const title = track.name;
      const artist = track.artist_name;
      const streamUrl = track.audio_url || track.audio || '';
      const videoId = track.youtubeVideoId || (track.id.startsWith('yt_') ? track.id.replace(/^yt_/, '') : '');
      const query = `${artist} ${title}`;

      setProgress(40);

      const params = new URLSearchParams({
        title,
        artist,
        streamUrl,
        videoId,
        query,
        quality,
        id: track.id
      });

      const downloadApiUrl = `/api/download/mp3?${params.toString()}`;

      const res = await fetch(downloadApiUrl);

      if (!res.ok) {
        let errText = `Falha no servidor (${res.status}).`;
        try {
          const errJson = await res.json();
          if (errJson.error) errText = errJson.error;
        } catch (_) {}
        throw new Error(errText);
      }

      setProgress(75);

      const blob = await res.blob();

      if (!blob || blob.size < 1000) {
        throw new Error('Arquivo de áudio recebido está incompleto ou inválido.');
      }

      // 1. Save track audio directly to app IndexedDB & Cache for internal offline playback
      await offlineStorage.saveTrackOffline(track, blob);

      setProgress(100);
      setStatus('success');
    } catch (err: any) {
      console.error('Direct MP3 Download Error:', err);
      setErrorMessage(err.message || 'Erro ao realizar download do áudio.');
      setStatus('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-[#080305] border border-red-500/20 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-white">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
            <span className="material-symbols-outlined text-[22px]">download</span>
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">Baixar MP3 Direto</h2>
            <p className="text-xs text-gray-400">Download direto no dispositivo sem links externos</p>
          </div>
        </div>

        {/* Track Preview Info */}
        <div className="flex items-center gap-3 p-3 bg-white/[0.03] border border-white/10 rounded-2xl">
          <img
            src={track.image}
            alt={track.name}
            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{track.name}</p>
            <p className="text-xs text-gray-400 truncate mt-0.5">{track.artist_name}</p>
          </div>
        </div>

        {/* Quality Options (if idle) */}
        {status === 'idle' && (
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Selecione a Qualidade do Áudio
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setQuality('1k')}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-semibold transition-all ${
                  quality === '1k'
                    ? 'bg-red-600/30 border-red-500 text-red-200 shadow-lg shadow-red-950/50'
                    : 'bg-white/[0.02] border-white/10 text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="text-sm mb-1">🎵</span>
                <span>128 kbps</span>
                <span className="text-[10px] text-gray-400 font-normal mt-0.5">(1k)</span>
              </button>

              <button
                onClick={() => setQuality('2k')}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-semibold transition-all ${
                  quality === '2k'
                    ? 'bg-red-600/30 border-red-500 text-red-200 shadow-lg shadow-red-950/50'
                    : 'bg-white/[0.02] border-white/10 text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="text-sm mb-1">🎧</span>
                <span>256 kbps</span>
                <span className="text-[10px] text-gray-400 font-normal mt-0.5">(2k)</span>
              </button>

              <button
                onClick={() => setQuality('3k')}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-semibold transition-all ${
                  quality === '3k'
                    ? 'bg-red-600/30 border-red-500 text-red-200 shadow-lg shadow-red-950/50'
                    : 'bg-white/[0.02] border-white/10 text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="text-sm mb-1">🔥</span>
                <span>320 kbps</span>
                <span className="text-[10px] text-gray-400 font-normal mt-0.5">(3k)</span>
              </button>
            </div>
          </div>
        )}

        {/* Status: Downloading Progress */}
        {status === 'downloading' && (
          <div className="p-4 bg-red-950/30 border border-red-500/30 rounded-2xl flex flex-col gap-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-red-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                <span>Baixando MP3 ({qualityLabel})...</span>
              </span>
              <span className="font-mono text-red-300 font-bold">{progress}%</span>
            </div>
            <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-rose-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[11px] text-gray-400 text-center">
              Gerando arquivo e salvando na biblioteca offline do aplicativo...
            </p>
          </div>
        )}

        {/* Status: Success */}
        {status === 'success' && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex flex-col items-center gap-2 text-center text-emerald-300">
            <span className="material-symbols-outlined text-3xl text-emerald-400">check_circle</span>
            <p className="text-sm font-bold">Download Concluído!</p>
            <p className="text-xs text-gray-300 leading-relaxed">
              Música salva com sucesso! Ela já está disponível na sua aba <strong>Músicas Salvas / Offline</strong> para ouvir mesmo sem internet no WorkSound.
            </p>
          </div>
        )}

        {/* Status: Error */}
        {status === 'error' && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex flex-col items-center gap-1 text-center text-red-300">
            <span className="material-symbols-outlined text-2xl text-red-400">error</span>
            <p className="text-xs font-semibold">{errorMessage}</p>
          </div>
        )}

        {/* Direct Download Info Badge */}
        {status === 'idle' && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-2xl text-xs text-red-200/90 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 font-semibold text-red-300">
              <span className="material-symbols-outlined text-[16px]">bolt</span>
              <span>Download Interno Offline</span>
            </div>
            <p className="text-[11px] leading-relaxed text-red-200/80">
              A música será salva com segurança no banco de dados interno do aplicativo (IndexedDB) para reprodução offline instantânea dentro do WorkSound!
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 mt-1">
          {status === 'success' ? (
            <button
              onClick={onClose}
              className="w-full py-3 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-950/50 transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">done</span>
              <span>Pronto</span>
            </button>
          ) : (
            <>
              <button
                onClick={onClose}
                disabled={status === 'downloading'}
                className="flex-1 py-3 px-4 rounded-full border border-white/10 text-xs font-semibold text-gray-300 hover:bg-white/5 transition-all disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                onClick={handleStartDirectDownload}
                disabled={status === 'downloading'}
                className="flex-1 py-3 px-4 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-semibold shadow-lg shadow-red-950/50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Baixar MP3 Agora</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
