declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: any;
  }
}

type YTStateListener = (state: {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isEnded: boolean;
  isLoading: boolean;
}) => void;

export class YouTubePlayerService {
  private player: any = null;
  private isReady = false;
  private currentVideoId: string | null = null;
  private timer: any = null;
  private listeners: Set<YTStateListener> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      this.initApi();
    }
  }

  private initApi() {
    if (typeof window === 'undefined') return;

    if (window.YT && window.YT.Player) {
      this.createPlayer();
      return;
    }

    if (!document.getElementById('yt-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    }

    const prevOnReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevOnReady === 'function') prevOnReady();
      this.createPlayer();
    };
  }

  private createPlayer() {
    if (this.player || typeof window === 'undefined' || !window.YT || !window.YT.Player) return;

    let container = document.getElementById('youtube-global-player');
    if (!container) {
      container = document.createElement('div');
      container.id = 'youtube-global-player';
      container.style.position = 'fixed';
      container.style.bottom = '-9999px';
      container.style.left = '-9999px';
      container.style.width = '1px';
      container.style.height = '1px';
      container.style.opacity = '0';
      container.style.pointerEvents = 'none';
      document.body.appendChild(container);
    }

    try {
      this.player = new window.YT.Player('youtube-global-player', {
        height: '1',
        width: '1',
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          enablejsapi: 1
        },
        events: {
          onReady: () => {
            this.isReady = true;
            if (this.currentVideoId) {
              this.player.loadVideoById(this.currentVideoId);
            }
          },
          onStateChange: (event: any) => {
            this.handleStateChange(event.data);
          },
          onError: (e: any) => {
            console.error('YouTube Player Error:', e);
            this.notifyListeners({ isPlaying: false, currentTime: 0, duration: 0, isEnded: false, isLoading: false });
          }
        }
      });
    } catch (err) {
      console.error('Failed to create YT Player instance:', err);
    }
  }

  private handleStateChange(stateCode: number) {
    if (!window.YT) return;
    const isPlaying = stateCode === window.YT.PlayerState.PLAYING;
    const isLoading = stateCode === window.YT.PlayerState.BUFFERING;
    const isEnded = stateCode === window.YT.PlayerState.ENDED;

    if (isPlaying) {
      this.startTimer();
    } else {
      this.stopTimer();
    }

    const duration = this.player?.getDuration?.() || 0;
    const currentTime = this.player?.getCurrentTime?.() || 0;

    this.notifyListeners({
      isPlaying,
      isLoading,
      isEnded,
      currentTime,
      duration
    });
  }

  private startTimer() {
    this.stopTimer();
    this.timer = setInterval(() => {
      if (this.player && this.isReady) {
        const currentTime = this.player.getCurrentTime?.() || 0;
        const duration = this.player.getDuration?.() || 0;
        this.notifyListeners({
          isPlaying: true,
          isLoading: false,
          isEnded: false,
          currentTime,
          duration
        });
      }
    }, 500);
  }

  private stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private notifyListeners(data: {
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    isEnded: boolean;
    isLoading: boolean;
  }) {
    this.listeners.forEach(l => l(data));
  }

  public subscribe(listener: YTStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public loadAndPlay(videoId: string) {
    this.currentVideoId = videoId;
    if (this.isReady && this.player && this.player.loadVideoById) {
      this.player.loadVideoById(videoId);
    } else {
      this.initApi();
    }
  }

  public play() {
    if (this.isReady && this.player && this.player.playVideo) {
      this.player.playVideo();
    }
  }

  public pause() {
    if (this.isReady && this.player && this.player.pauseVideo) {
      this.player.pauseVideo();
    }
    this.stopTimer();
  }

  public seekTo(seconds: number) {
    if (this.isReady && this.player && this.player.seekTo) {
      this.player.seekTo(seconds, true);
    }
  }

  public setVolume(volume: number) {
    if (this.isReady && this.player && this.player.setVolume) {
      this.player.setVolume(Math.round(volume * 100));
    }
  }

  public stop() {
    if (this.isReady && this.player && this.player.stopVideo) {
      this.player.stopVideo();
    }
    this.stopTimer();
  }
}

export const youtubePlayerService = new YouTubePlayerService();
