import React, { useState, useEffect } from 'react';
import { Track } from '../types/music';
import { PlayerState, playerService } from '../services/player/PlayerService';
import { musicService, ActiveDownload } from '../services/music/MusicService';
import { offlineStorage } from '../storage/OfflineStorage';
import { YouTubeDownloadModal } from './YouTubeDownloadModal';

interface NowPlayingModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerState: PlayerState;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpenPlaylistSelector: (track: Track) => void;
}

export const NowPlayingModal: React.FC<NowPlayingModalProps> = ({
  isOpen,
  onClose,
  playerState,
  isFavorite,
  onToggleFavorite,
  onOpenPlaylistSelector
}) => {
  const { currentTrack, isPlaying, currentTime, duration, shuffle, repeat } = playerState;
  const [downloadState, setDownloadState] = useState<ActiveDownload | undefined>(undefined);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [showYtModal, setShowYtModal] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const isYouTube = currentTrack?.source === 'youtube' || currentTrack?.origin === 'YOUTUBE' || Boolean(currentTrack?.youtubeVideoId);

  useEffect(() => {
    if (!currentTrack) return;

    // Check if downloaded
    offlineStorage.isTrackDownloaded(currentTrack.id).then(setIsDownloaded);

    // Subscribe to download progress
    const unsubscribe = musicService.subscribeDownloads((downloads) => {
      setDownloadState(downloads.get(currentTrack.id));
    });
    return unsubscribe;
  }, [currentTrack]);

  if (!isOpen || !currentTrack) return null;

  const formatTime = (seconds: number): string => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    playerService.seek(val);
  };

  const handleOfflineSave = async () => {
    if (isDownloaded) return;
    await musicService.downloadTrackOffline(currentTrack);
    const check = await offlineStorage.isTrackDownloaded(currentTrack.id);
    setIsDownloaded(check);
  };

  // Render download action button status
  const renderDownloadButton = () => {
    const isYT = currentTrack.source === 'youtube' || currentTrack.origin === 'YOUTUBE';
    if (isYT) {
      return (
        <button
          onClick={() => setShowYtModal(true)}
          className="flex flex-col items-center gap-1 text-red-400 hover:text-red-300 transition-colors active:scale-95"
          title="Baixar em MP3 via Y2Meta (1k/2k/3k)"
        >
          <span className="material-symbols-outlined text-[22px]">download</span>
          <span className="text-[10px] uppercase tracking-wider font-semibold">Baixar MP3</span>
        </button>
      );
    }

    if (isDownloaded || currentTrack.origin === 'JAMENDO_OFFLINE' || currentTrack.origin === 'LOCAL_IMPORT') {
      return (
        <button className="flex flex-col items-center gap-1 text-[#d2bbff] transition-colors cursor-default">
          <span className="material-symbols-outlined filled text-[22px]">download_done</span>
          <span className="text-[10px] uppercase tracking-wider font-semibold">Salvo</span>
        </button>
      );
    }

    if (!currentTrack.audiodownload_allowed) {
      return (
        <button
          disabled
          className="flex flex-col items-center gap-1 text-[#4a4455] cursor-not-allowed"
          title="Download não permitido pelo autor"
        >
          <span className="material-symbols-outlined text-[22px]">block</span>
          <span className="text-[10px] uppercase tracking-wider font-semibold">Sem Download</span>
        </button>
      );
    }

    if (downloadState?.status === 'preparing' || downloadState?.status === 'downloading') {
      return (
        <button disabled className="flex flex-col items-center gap-1 text-[#d2bbff]">
          <span className="material-symbols-outlined text-[22px] animate-spin">sync</span>
          <span className="text-[10px] uppercase tracking-wider font-semibold">
            {downloadState.status === 'preparing' ? 'Preparando...' : 'Baixando...'}
          </span>
        </button>
      );
    }

    return (
      <button
        onClick={handleOfflineSave}
        className="flex flex-col items-center gap-1 text-[#ccc3d8] hover:text-[#d2bbff] transition-colors active:scale-95"
        title="Salvar offline"
      >
        <span className="material-symbols-outlined text-[22px]">download</span>
        <span className="text-[10px] uppercase tracking-wider font-semibold">Salvar Offline</span>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#09090b] text-zinc-100 animate-fade-in-up overflow-hidden">
      {/* Ambient Blurred Artwork Background */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-125 pointer-events-none transition-all duration-1000"
        style={{ backgroundImage: `url(${currentTrack.image})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#09090b]/60 via-[#09090b]/90 to-[#09090b] pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-6 h-16 shrink-0">
        <button
          onClick={onClose}
          className="p-2 -ml-2 text-zinc-400 hover:text-white rounded-full transition-colors active:scale-95"
          title="Minimizar"
          aria-label="Minimizar"
        >
          <span className="material-symbols-outlined text-[32px]">expand_more</span>
        </button>

        <div className="flex flex-col items-center justify-center text-center max-w-[220px]">
          <span className="text-[10px] uppercase tracking-widest text-red-500 font-bold">
            TOCANDO AGORA
          </span>
          <span className="text-sm font-semibold text-white truncate w-full">
            {currentTrack.album_name || 'Single'}
          </span>
        </div>

        <button
          onClick={onToggleFavorite}
          className={`p-2 -mr-2 rounded-full transition-colors ${
            isFavorite ? 'text-red-500' : 'text-zinc-400 hover:text-white'
          }`}
          title="Favoritar"
          aria-label="Favoritar"
        >
          <span className={`material-symbols-outlined text-[28px] ${isFavorite ? 'filled' : ''}`}>
            favorite
          </span>
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-8 max-w-md mx-auto w-full">
        {/* Audio / Video Switcher Selector (if YouTube source) */}
        {isYouTube && (
          <div className="flex items-center bg-white/10 p-1 rounded-full mb-4 border border-white/10">
            <button
              onClick={() => setShowVideo(false)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                !showVideo
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">music_note</span>
              <span>Áudio</span>
            </button>
            <button
              onClick={() => setShowVideo(true)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                showVideo
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">smart_display</span>
              <span>Vídeo</span>
            </button>
          </div>
        )}

        {/* Large Album Art Container with Radiating Sound Waves */}
        <div className="w-full aspect-square relative mb-6 my-2 flex items-center justify-center">
          {/* Radiating Sound Waves Emanating from Artwork */}
          {isPlaying && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {/* Radial Waves */}
              <div className="absolute -inset-3 sm:-inset-5 rounded-3xl border border-red-500/50 animate-sound-wave-1 shadow-[0_0_20px_rgba(239,68,68,0.3)]" />
              <div className="absolute -inset-6 sm:-inset-10 rounded-[32px] border border-rose-500/35 animate-sound-wave-2 shadow-[0_0_30px_rgba(244,63,94,0.2)]" />
              <div className="absolute -inset-9 sm:-inset-14 rounded-[40px] border border-red-600/20 animate-sound-wave-3" />
              
              {/* Glow Aura */}
              <div className="absolute inset-0 rounded-2xl bg-red-600/10 blur-2xl animate-pulse pointer-events-none" />

              {/* Floating Music Notes */}
              <span className="material-symbols-outlined absolute -top-4 left-6 text-red-400 text-xl animate-note-1 select-none pointer-events-none">
                music_note
              </span>
              <span className="material-symbols-outlined absolute top-10 -right-4 text-rose-400 text-2xl animate-note-2 select-none pointer-events-none">
                graphic_eq
              </span>
              <span className="material-symbols-outlined absolute -bottom-2 left-10 text-red-300 text-lg animate-note-3 select-none pointer-events-none">
                volume_up
              </span>
            </div>
          )}

          {/* Main Cover Card */}
          <div className="w-full h-full relative rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black flex items-center justify-center z-10 group">
            {isYouTube && showVideo && currentTrack.youtubeVideoId ? (
              <iframe
                src={`https://www.youtube.com/embed/${currentTrack.youtubeVideoId}?autoplay=1&enablejsapi=1`}
                title={currentTrack.name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0 rounded-2xl"
              />
            ) : (
              <>
                <img
                  src={currentTrack.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=80'}
                  alt={currentTrack.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />

                {/* Animated Sound Equalizer Wave Overlay at Bottom of Cover */}
                {isPlaying && (
                  <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex items-end justify-center pb-3 gap-1 px-4 z-20 pointer-events-none backdrop-blur-[1px]">
                    <div className="flex items-end gap-1 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/10 shadow-lg">
                      <span className="text-[10px] text-red-400 font-bold uppercase tracking-wider mr-1.5 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                        Tocando
                      </span>
                      <div className="eq-bar h-4 eq-bar-1" />
                      <div className="eq-bar h-6 eq-bar-2" />
                      <div className="eq-bar h-3 eq-bar-3" />
                      <div className="eq-bar h-5 eq-bar-4" />
                      <div className="eq-bar h-7 eq-bar-1" />
                      <div className="eq-bar h-4 eq-bar-3" />
                      <div className="eq-bar h-6 eq-bar-2" />
                      <div className="eq-bar h-3 eq-bar-4" />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Track Metadata */}
        <div className="w-full flex justify-between items-start mb-6">
          <div className="flex flex-col flex-1 pr-4 min-w-0">
            <h1 className="text-2xl font-bold text-white truncate">
              {currentTrack.name}
            </h1>
            <p className="text-base text-gray-400 mt-1 truncate font-medium">
              {currentTrack.artist_name}
            </p>
          </div>
          <button
            onClick={() => {
              if (isYouTube) setShowVideo(!showVideo);
            }}
            className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 border flex items-center gap-1 transition-all ${
              isYouTube
                ? 'bg-red-500/10 text-red-300 border-red-500/30 hover:bg-red-500/20 cursor-pointer'
                : 'bg-red-500/10 text-red-300 border-red-500/30 cursor-default'
            }`}
          >
            {isYouTube ? (
              <>
                <span>▶ YouTube</span>
                <span className="material-symbols-outlined text-[14px]">
                  {showVideo ? 'visibility_off' : 'visibility'}
                </span>
              </>
            ) : currentTrack.origin === 'JAMENDO_OFFLINE' ? (
              '📥 Offline'
            ) : currentTrack.origin === 'LOCAL_IMPORT' ? (
              '📱 Importada'
            ) : (
              '🎵 Audius'
            )}
          </button>
        </div>

        {/* Progress Slider */}
        <div className="w-full flex flex-col mb-6">
          <div className="relative w-full h-4 flex items-center">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full z-20 accent-red-500"
            />
          </div>
          <div className="flex justify-between w-full mt-1 text-xs text-gray-400 font-medium">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Primary Playback Controls */}
        <div className="w-full flex justify-between items-center px-2 mb-8">
          <button
            onClick={() => playerService.toggleShuffle()}
            className={`p-2.5 rounded-full transition-all relative ${
              shuffle
                ? 'text-red-300 bg-red-500/20 border border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                : 'text-gray-400 hover:text-white'
            }`}
            title={shuffle ? 'Aleatório: Ativado' : 'Aleatório: Desativado'}
            aria-label="Aleatório"
          >
            <span className="material-symbols-outlined text-[24px]">shuffle</span>
            {shuffle && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 border border-black" />
            )}
          </button>

          <div className="flex items-center gap-6">
            <button
              onClick={() => playerService.previous()}
              className="p-2 text-white hover:text-red-400 transition-colors active:scale-95"
              title="Anterior"
              aria-label="Anterior"
            >
              <span className="material-symbols-outlined filled text-[38px]">
                skip_previous
              </span>
            </button>

            <button
              onClick={() => playerService.togglePlayPause()}
              className="w-20 h-20 rounded-full bg-gradient-to-tr from-red-600 to-rose-600 text-white flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_30px_rgba(239,68,68,0.6)] active:scale-95"
              title={isPlaying ? 'Pausar' : 'Reproduzir'}
              aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
            >
              <span className="material-symbols-outlined filled text-[42px]">
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>

            <button
              onClick={() => playerService.next()}
              className="p-2 text-white hover:text-red-400 transition-colors active:scale-95"
              title="Próxima"
              aria-label="Próxima"
            >
              <span className="material-symbols-outlined filled text-[38px]">
                skip_next
              </span>
            </button>
          </div>

          <button
            onClick={() => playerService.toggleRepeat()}
            className={`p-2.5 rounded-full transition-all relative ${
              repeat !== 'none'
                ? 'text-red-300 bg-red-500/20 border border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                : 'text-gray-400 hover:text-white'
            }`}
            title={
              repeat === 'one'
                ? 'Repetir: Esta música'
                : repeat === 'all'
                ? 'Repetir: Todas'
                : 'Repetir: Desativado'
            }
            aria-label="Repetir"
          >
            <span className="material-symbols-outlined text-[24px]">
              {repeat === 'one' ? 'repeat_one' : 'repeat'}
            </span>
            {repeat !== 'none' && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 border border-black" />
            )}
          </button>
        </div>

        {/* Secondary Actions Panel */}
        <div className="w-full glass-panel rounded-2xl p-4 flex justify-around items-center border border-white/10">
          <button
            onClick={() => onOpenPlaylistSelector(currentTrack)}
            className="flex flex-col items-center gap-1 text-gray-300 hover:text-white transition-colors active:scale-95"
            title="Adicionar à Playlist"
          >
            <span className="material-symbols-outlined text-[22px]">playlist_add</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold">Playlist</span>
          </button>

          {renderDownloadButton()}

          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: currentTrack.name,
                  text: `Ouvindo ${currentTrack.name} por ${currentTrack.artist_name} no WorkSound`,
                  url: window.location.href
                }).catch(() => {});
              }
            }}
            className="flex flex-col items-center gap-1 text-gray-300 hover:text-white transition-colors active:scale-95"
            title="Compartilhar"
          >
            <span className="material-symbols-outlined text-[22px]">share</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold">Compartilhar</span>
          </button>
        </div>
      </main>

      {showYtModal && (
        <YouTubeDownloadModal
          track={currentTrack}
          onClose={() => setShowYtModal(false)}
        />
      )}
    </div>
  );
};
