import { Track } from '../../types/music';
import { offlineStorage } from '../../storage/OfflineStorage';
import { youtubePlayerService } from './YouTubePlayerService';

export type RepeatMode = 'none' | 'one' | 'all';

export interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  queue: Track[];
  currentIndex: number;
  isLoading: boolean;
  error: string | null;
}

type PlayerListener = (state: PlayerState) => void;

export class PlayerService {
  private audio: HTMLAudioElement;
  private listeners: Set<PlayerListener> = new Set();
  private state: PlayerState = {
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    isMuted: false,
    shuffle: false,
    repeat: 'none',
    queue: [],
    currentIndex: -1,
    isLoading: false,
    error: null
  };

  private wakeLock: any = null;

  constructor() {
    this.audio = new Audio();
    if (typeof document !== 'undefined') {
      this.audio.setAttribute('playsinline', 'true');
      this.audio.setAttribute('webkit-playsinline', 'true');
      this.audio.preload = 'auto';
      this.audio.style.display = 'none';
      this.audio.id = 'worksound-global-audio';
      if (!document.getElementById('worksound-global-audio')) {
        document.body.appendChild(this.audio);
      }
    }
    this.setupAudioEvents();
    this.setupYouTubeEvents();
  }

  private isYouTubeTrack(track: Track | null): boolean {
    if (!track) return false;
    return track.origin === 'YOUTUBE' || track.source === 'youtube' || Boolean(track.youtubeVideoId);
  }

  private setupYouTubeEvents() {
    youtubePlayerService.subscribe((ytState) => {
      if (!this.isYouTubeTrack(this.state.currentTrack)) return;

      this.updateState({
        currentTime: ytState.currentTime,
        duration: ytState.duration || this.state.currentTrack?.duration || 0,
        isPlaying: ytState.isPlaying,
        isLoading: ytState.isLoading
      });

      if (ytState.isEnded) {
        this.handleTrackEnded();
      }
    });
  }

  private setupAudioEvents() {
    this.audio.addEventListener('timeupdate', () => {
      if (!this.isYouTubeTrack(this.state.currentTrack) || (this.audio.src && this.audio.src.length > 0)) {
        this.updateState({ currentTime: this.audio.currentTime });

        if ('mediaSession' in navigator && !isNaN(this.audio.duration) && this.audio.duration > 0) {
          try {
            navigator.mediaSession.setPositionState({
              duration: this.audio.duration,
              playbackRate: this.audio.playbackRate || 1,
              position: this.audio.currentTime
            });
          } catch (e) {}
        }
      }
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (!this.isYouTubeTrack(this.state.currentTrack) || (this.audio.src && this.audio.src.length > 0)) {
        this.updateState({
          duration: this.audio.duration || this.state.currentTrack?.duration || 0,
          isLoading: false
        });
      }
    });

    this.audio.addEventListener('play', () => {
      this.updateState({ isPlaying: true, isLoading: false });
      this.updateMediaSessionState(true);
      this.requestWakeLock();
    });

    this.audio.addEventListener('pause', () => {
      this.updateState({ isPlaying: false });
      this.updateMediaSessionState(false);
      this.releaseWakeLock();
    });

    this.audio.addEventListener('ended', () => {
      this.handleTrackEnded();
    });

    this.audio.addEventListener('error', (e) => {
      if (!this.isYouTubeTrack(this.state.currentTrack) || (this.audio.src && this.audio.src.length > 0)) {
        console.error('Audio playback error:', e);
        this.updateState({
          isPlaying: false,
          isLoading: false,
          error: 'Erro de reprodução de áudio. Verifique sua conexão ou arquivo.'
        });
        this.updateMediaSessionState(false);
      }
    });
  }

  private updateMediaSession(track: Track | null) {
    if (typeof window === 'undefined' || !('mediaSession' in navigator) || !track) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.name,
        artist: track.artist_name || 'Desconhecido',
        album: track.album_name || 'WorkSound',
        artwork: [
          {
            src: track.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=80',
            sizes: '512x512',
            type: 'image/jpeg'
          }
        ]
      });

      // Register OS background audio & lock screen media controls
      navigator.mediaSession.setActionHandler('play', () => {
        this.togglePlayPause();
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        this.togglePlayPause();
      });

      navigator.mediaSession.setActionHandler('previoustrack', () => {
        this.previous();
      });

      navigator.mediaSession.setActionHandler('nexttrack', () => {
        this.next();
      });

      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined && !isNaN(details.seekTime)) {
          this.seek(details.seekTime);
        }
      });
    } catch (e) {
      console.warn('MediaSession setup warning:', e);
    }
  }

  private updateMediaSessionState(isPlaying: boolean) {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch (e) {}
  }

  private async requestWakeLock() {
    if (typeof window !== 'undefined' && 'wakeLock' in navigator) {
      try {
        if (!this.wakeLock) {
          this.wakeLock = await (navigator as any).wakeLock.request('screen');
        }
      } catch (e) {}
    }
  }

  private releaseWakeLock() {
    if (this.wakeLock) {
      try {
        this.wakeLock.release();
      } catch (e) {}
      this.wakeLock = null;
    }
  }

  public subscribe(listener: PlayerListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private updateState(partial: Partial<PlayerState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach(l => l(this.state));
  }

  public getState(): PlayerState {
    return this.state;
  }

  public async playTrack(track: Track, newQueue?: Track[]) {
    try {
      this.updateState({ isLoading: true, error: null });

      let queue = newQueue || this.state.queue;
      if (queue.length === 0 || !queue.some(t => t.id === track.id)) {
        queue = [track, ...queue.filter(t => t.id !== track.id)];
      }

      const index = queue.findIndex(t => t.id === track.id);

      // 1. ALWAYS check if local audio Blob exists in IndexedDB first
      const offlineBlobUrl = await offlineStorage.getAudioBlobUrl(track.id);

      if (offlineBlobUrl) {
        // Stop YouTube player if active
        youtubePlayerService.pause();

        this.audio.src = offlineBlobUrl;
        this.audio.volume = this.state.volume;

        await this.audio.play();

        offlineStorage.recordPlayHistory(track).catch(() => {});
        this.updateMediaSession(track);

        this.updateState({
          currentTrack: track,
          queue,
          currentIndex: index >= 0 ? index : 0,
          isPlaying: true,
          isLoading: false
        });
        return;
      }

      // 2. If no local blob exists and device is offline, block online fetch
      if (typeof window !== 'undefined' && !navigator.onLine) {
        throw new Error('Sem conexão à internet. Esta faixa precisa ser baixada previamente.');
      }

      // 3. YouTube track stream
      if (this.isYouTubeTrack(track)) {
        // Stop HTML5 audio
        this.audio.pause();
        this.audio.src = '';

        const videoId = track.youtubeVideoId || track.id.replace('yt_', '');
        youtubePlayerService.loadAndPlay(videoId);
        youtubePlayerService.setVolume(this.state.volume);

        offlineStorage.recordPlayHistory(track).catch(() => {});
        this.updateMediaSession(track);

        this.updateState({
          currentTrack: track,
          queue,
          currentIndex: index >= 0 ? index : 0,
          isPlaying: true,
          isLoading: false
        });
        return;
      }

      // 4. Standard online audio stream
      youtubePlayerService.pause();

      if (!track.audio) {
        throw new Error('URL de áudio indisponível para esta faixa.');
      }

      this.audio.src = track.audio;
      this.audio.volume = this.state.volume;

      await this.audio.play();

      offlineStorage.recordPlayHistory(track).catch(() => {});
      this.updateMediaSession(track);

      this.updateState({
        currentTrack: track,
        queue,
        currentIndex: index >= 0 ? index : 0,
        isPlaying: true,
        isLoading: false
      });
    } catch (err: any) {
      console.error('Play error:', err);
      this.updateState({
        isLoading: false,
        isPlaying: false,
        error: err.message || 'Não foi possível reproduzir a faixa'
      });
    }
  }

  public togglePlayPause() {
    if (!this.state.currentTrack) return;

    if (this.isYouTubeTrack(this.state.currentTrack)) {
      if (this.state.isPlaying) {
        youtubePlayerService.pause();
        this.updateState({ isPlaying: false });
      } else {
        youtubePlayerService.play();
        this.updateState({ isPlaying: true });
      }
      return;
    }

    if (this.state.isPlaying) {
      this.audio.pause();
    } else {
      this.audio.play().catch(err => {
        this.updateState({ error: 'Erro ao iniciar áudio: ' + err.message });
      });
    }
  }

  public seek(seconds: number) {
    if (this.isYouTubeTrack(this.state.currentTrack)) {
      youtubePlayerService.seekTo(seconds);
      this.updateState({ currentTime: seconds });
      return;
    }

    if (this.audio && !isNaN(seconds)) {
      this.audio.currentTime = seconds;
      this.updateState({ currentTime: seconds });
    }
  }

  public setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.audio.volume = clamped;
    youtubePlayerService.setVolume(clamped);
    this.updateState({ volume: clamped, isMuted: clamped === 0 });
  }

  public toggleMute() {
    if (this.state.isMuted) {
      const vol = this.state.volume || 0.8;
      this.audio.volume = vol;
      youtubePlayerService.setVolume(vol);
      this.updateState({ isMuted: false });
    } else {
      this.audio.volume = 0;
      youtubePlayerService.setVolume(0);
      this.updateState({ isMuted: true });
    }
  }

  public toggleShuffle() {
    this.updateState({ shuffle: !this.state.shuffle });
  }

  public toggleRepeat() {
    const modes: RepeatMode[] = ['none', 'all', 'one'];
    const nextIndex = (modes.indexOf(this.state.repeat) + 1) % modes.length;
    this.updateState({ repeat: modes[nextIndex] });
  }

  public next() {
    const { queue, currentIndex, shuffle, repeat } = this.state;
    if (queue.length === 0) return;

    if (repeat === 'one' && this.state.currentTrack) {
      this.seek(0);
      if (this.isYouTubeTrack(this.state.currentTrack)) {
        youtubePlayerService.play();
      } else {
        this.audio.play();
      }
      return;
    }

    let nextIdx = currentIndex + 1;
    if (shuffle) {
      nextIdx = Math.floor(Math.random() * queue.length);
    } else if (nextIdx >= queue.length) {
      if (repeat === 'all') {
        nextIdx = 0;
      } else {
        if (this.isYouTubeTrack(this.state.currentTrack)) {
          youtubePlayerService.pause();
        } else {
          this.audio.pause();
        }
        this.updateState({ isPlaying: false, currentTime: 0 });
        return;
      }
    }

    const nextTrack = queue[nextIdx];
    if (nextTrack) {
      this.playTrack(nextTrack, queue);
    }
  }

  public previous() {
    const { queue, currentIndex } = this.state;
    if (queue.length === 0) return;

    // If played more than 3 seconds, restart current track
    if (this.state.currentTime > 3) {
      this.seek(0);
      return;
    }

    const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
    const prevTrack = queue[prevIdx];
    if (prevTrack) {
      this.playTrack(prevTrack, queue);
    }
  }

  private handleTrackEnded() {
    const { repeat } = this.state;
    if (repeat === 'one') {
      this.seek(0);
      if (this.isYouTubeTrack(this.state.currentTrack)) {
        youtubePlayerService.play();
      } else {
        this.audio.play();
      }
    } else {
      this.next();
    }
  }

  public addToQueue(track: Track) {
    const newQueue = [...this.state.queue, track];
    this.updateState({ queue: newQueue });
  }
}

export const playerService = new PlayerService();
