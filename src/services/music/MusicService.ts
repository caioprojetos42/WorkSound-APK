import { MusicProvider } from './MusicProvider';
import { JamendoProvider } from '../jamendo/JamendoProvider';
import { AudiusProvider } from '../audius/AudiusProvider';
import { YouTubeProvider } from '../youtube/YouTubeProvider';
import { offlineStorage } from '../../storage/OfflineStorage';
import { Track, Playlist, Artist, Album } from '../../types/music';

export type DownloadStatus = 'idle' | 'preparing' | 'downloading' | 'completed' | 'error' | 'not_allowed';

export interface ActiveDownload {
  trackId: string;
  progress: number; // 0 - 100
  status: DownloadStatus;
  message?: string;
}

export type SourceFilter = 'all' | 'audius' | 'youtube';

export interface MultiSearchResult {
  tracks: Track[];
  errors: string[];
}

type DownloadListener = (downloads: Map<string, ActiveDownload>) => void;

export class MusicService {
  private provider: MusicProvider;
  private audiusProvider: AudiusProvider;
  private youtubeProvider: YouTubeProvider;
  private jamendoProvider: JamendoProvider; // Inactive / Legacy
  private downloads: Map<string, ActiveDownload> = new Map();
  private downloadListeners: Set<DownloadListener> = new Set();

  constructor(provider?: MusicProvider) {
    this.audiusProvider = new AudiusProvider();
    this.youtubeProvider = new YouTubeProvider();
    this.jamendoProvider = new JamendoProvider();
    this.provider = provider || this.audiusProvider;
  }

  public setProvider(provider: MusicProvider) {
    this.provider = provider;
  }

  public getProvider(): MusicProvider {
    return this.provider;
  }

  public getAudiusProvider(): AudiusProvider {
    return this.audiusProvider;
  }

  public getYouTubeProvider(): YouTubeProvider {
    return this.youtubeProvider;
  }

  public getJamendoProvider(): JamendoProvider {
    return this.jamendoProvider;
  }

  // --- SEARCH & RECOMMENDATIONS ---

  async searchTracks(query: string, offset = 0, limit = 20) {
    return this.provider.searchTracks(query, offset, limit);
  }

  async searchTracksMulti(
    query: string,
    sourceFilter: SourceFilter = 'all',
    offset = 0,
    limit = 20
  ): Promise<MultiSearchResult> {
    const errors: string[] = [];
    let audiusTracks: Track[] = [];
    let youtubeTracks: Track[] = [];

    const fetchAudius = sourceFilter === 'all' || sourceFilter === 'audius';
    const fetchYouTube = sourceFilter === 'all' || sourceFilter === 'youtube';

    const promises: Promise<void>[] = [];

    if (fetchAudius) {
      promises.push(
        this.audiusProvider
          .searchTracks(query, offset, limit)
          .then((res) => {
            audiusTracks = res.tracks;
          })
          .catch((err) => {
            console.error('Audius search error:', err);
            errors.push(`Audius: ${err.message || 'Falha na busca'}`);
          })
      );
    }

    if (fetchYouTube) {
      promises.push(
        this.youtubeProvider
          .searchTracks(query, offset, limit)
          .then((res) => {
            youtubeTracks = res.tracks;
          })
          .catch((err) => {
            console.error('YouTube search error:', err);
            errors.push(`YouTube: ${err.message || 'Falha na busca'}`);
          })
      );
    }

    await Promise.allSettled(promises);

    let combined: Track[] = [];
    if (sourceFilter === 'audius') {
      combined = audiusTracks;
    } else if (sourceFilter === 'youtube') {
      combined = youtubeTracks;
    } else {
      // Interleave results cleanly
      const maxLen = Math.max(audiusTracks.length, youtubeTracks.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < audiusTracks.length) combined.push(audiusTracks[i]);
        if (i < youtubeTracks.length) combined.push(youtubeTracks[i]);
      }
    }

    return { tracks: combined, errors };
  }

  async searchArtists(query: string, limit = 10): Promise<Artist[]> {
    return this.searchArtistsMulti(query, limit);
  }

  async searchArtistsMulti(query: string, limit = 10): Promise<Artist[]> {
    const [ytArtists, audiusArtists] = await Promise.allSettled([
      this.youtubeProvider.searchArtists(query, limit),
      this.audiusProvider.searchArtists(query, limit)
    ]);

    const list1 = ytArtists.status === 'fulfilled' ? ytArtists.value : [];
    const list2 = audiusArtists.status === 'fulfilled' ? audiusArtists.value : [];

    // Combine & interleave cleanly
    const combined: Artist[] = [];
    const maxLen = Math.max(list1.length, list2.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < list1.length) combined.push(list1[i]);
      if (i < list2.length) combined.push(list2[i]);
    }
    return combined;
  }

  async searchAlbums(query: string, limit = 10): Promise<Album[]> {
    return this.searchAlbumsMulti(query, limit);
  }

  async searchAlbumsMulti(query: string, limit = 10): Promise<Album[]> {
    const [ytAlbums, audiusAlbums] = await Promise.allSettled([
      this.youtubeProvider.searchAlbums(query, limit),
      this.audiusProvider.searchAlbums(query, limit)
    ]);

    const list1 = ytAlbums.status === 'fulfilled' ? ytAlbums.value : [];
    const list2 = audiusAlbums.status === 'fulfilled' ? audiusAlbums.value : [];

    const combined: Album[] = [];
    const maxLen = Math.max(list1.length, list2.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < list1.length) combined.push(list1[i]);
      if (i < list2.length) combined.push(list2[i]);
    }
    return combined;
  }

  async searchPlaylistsMulti(query: string, limit = 10): Promise<Playlist[]> {
    const [ytPlaylists, audiusPlaylists] = await Promise.allSettled([
      this.youtubeProvider.searchPlaylists(query, limit),
      this.audiusProvider.getPlaylists(limit)
    ]);

    const list1 = ytPlaylists.status === 'fulfilled' ? ytPlaylists.value : [];
    const list2 = audiusPlaylists.status === 'fulfilled' ? audiusPlaylists.value : [];

    const combined: Playlist[] = [];
    const maxLen = Math.max(list1.length, list2.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < list1.length) combined.push(list1[i]);
      if (i < list2.length) combined.push(list2[i]);
    }
    return combined;
  }

  async getRecommendedFocus(limit = 10): Promise<Track[]> {
    return this.provider.getRecommendedFocus(limit);
  }

  // --- DOWNLOAD OFFLINE LOGIC ---

  public subscribeDownloads(listener: DownloadListener): () => void {
    this.downloadListeners.add(listener);
    listener(this.downloads);
    return () => {
      this.downloadListeners.delete(listener);
    };
  }

  private notifyDownloadChange() {
    this.downloadListeners.forEach(l => l(new Map(this.downloads)));
  }

  public getDownloadStatus(trackId: string): ActiveDownload | undefined {
    return this.downloads.get(trackId);
  }

  async downloadTrackOffline(track: Track): Promise<boolean> {
    // REQUIREMENT #10: Check audiodownload_allowed
    if (!track.audiodownload_allowed && track.origin !== 'LOCAL_IMPORT') {
      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 0,
        status: 'not_allowed',
        message: 'Download não permitido para esta faixa.'
      });
      this.notifyDownloadChange();
      return false;
    }

    // Check if already downloaded
    const already = await offlineStorage.isTrackDownloaded(track.id);
    if (already) {
      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 100,
        status: 'completed',
        message: 'Disponível offline ✓'
      });
      this.notifyDownloadChange();
      return true;
    }

    // Check storage limits
    const settings = await offlineStorage.getSettings();
    const storageInfo = await offlineStorage.getStorageInfo(settings.storageLimitGB);
    if (storageInfo.usedBytes >= storageInfo.totalBytes) {
      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 0,
        status: 'error',
        message: 'Não há espaço suficiente para salvar esta música.'
      });
      this.notifyDownloadChange();
      return false;
    }

    // Check Wi-Fi only setting
    if (settings.wifiOnlyDownloads && typeof window !== 'undefined' && 'navigator' in window) {
      const nav = navigator as any;
      if (nav.connection && nav.connection.type === 'cellular') {
        this.downloads.set(track.id, {
          trackId: track.id,
          progress: 0,
          status: 'error',
          message: 'Download aguardando Wi-Fi.'
        });
        this.notifyDownloadChange();
        return false;
      }
    }

    try {
      // Step 1: Preparing
      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 10,
        status: 'preparing',
        message: 'Preparando download...'
      });
      this.notifyDownloadChange();

      // Step 2: Determine correct download URL for the track source
      let downloadUrl = '';
      const isYouTube = track.source === 'youtube' || track.origin === 'YOUTUBE' || track.id.startsWith('yt_') || Boolean(track.youtubeVideoId);
      const isAudius = track.source === 'audius' || track.id.startsWith('audius_');

      if (isYouTube) {
        const videoId = track.youtubeVideoId || (track.id.startsWith('yt_') ? track.id.replace(/^yt_/, '') : '');
        const params = new URLSearchParams({
          title: track.name,
          artist: track.artist_name,
          videoId,
          streamUrl: track.audio || (track as any).audio_url || '',
          query: `${track.artist_name} ${track.name}`,
          quality: '3k'
        });
        downloadUrl = `/api/download/mp3?${params.toString()}`;
      } else if (isAudius) {
        const audiusId = track.id.replace(/^audius_/, '');
        downloadUrl = track.audio || `/api/audius/stream/${audiusId}`;
      } else if (track.audiodownload) {
        downloadUrl = track.audiodownload;
      } else if (track.audio && track.audio.startsWith('http')) {
        downloadUrl = track.audio;
      } else {
        downloadUrl = `/api/jamendo/download?id=${track.id}`;
      }

      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 30,
        status: 'downloading',
        message: 'Baixando áudio original...'
      });
      this.notifyDownloadChange();

      const response = await fetch(downloadUrl);
      if (!response.ok) {
        let errMsg = `HTTP Error ${response.status}`;
        try {
          const errData = await response.json();
          if (errData.error) errMsg = errData.error;
        } catch (_) {}
        throw new Error(errMsg);
      }

      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 70,
        status: 'downloading',
        message: 'Processando áudio...'
      });
      this.notifyDownloadChange();

      const blob = await response.blob();

      if (!blob || blob.size < 1000) {
        throw new Error('Arquivo de áudio recebido está incompleto.');
      }

      // Step 3: Save to IndexedDB & Cache Storage
      await offlineStorage.saveTrackOffline(track, blob);

      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 100,
        status: 'completed',
        message: 'Disponível offline ✓'
      });
      this.notifyDownloadChange();

      return true;
    } catch (err: any) {
      console.error('Download error:', err);
      this.downloads.set(track.id, {
        trackId: track.id,
        progress: 0,
        status: 'error',
        message: 'Erro no download: ' + (err.message || 'Falha na conexão')
      });
      this.notifyDownloadChange();
      return false;
    }
  }

  // --- LOCAL FILE IMPORT ---

  async importLocalAudioFile(file: File): Promise<Track> {
    const fileId = 'import_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, "");

    // Extract title & artist if structured like "Artist - Title"
    let title = fileNameWithoutExt;
    let artist = 'Música Importada';
    if (fileNameWithoutExt.includes(' - ')) {
      const parts = fileNameWithoutExt.split(' - ');
      artist = parts[0].trim();
      title = parts[1].trim();
    }

    const importedTrack: Track = {
      id: fileId,
      name: title,
      artist_name: artist,
      album_name: 'Arquivos Importados',
      image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
      audio: URL.createObjectURL(file),
      audiodownload_allowed: true,
      duration: 210, // estimated or read from metadata
      origin: 'LOCAL_IMPORT',
      size: file.size,
      downloadedAt: new Date().toISOString()
    };

    await offlineStorage.saveTrackOffline(importedTrack, file);
    return importedTrack;
  }

  // --- FAVORITES & PLAYLISTS HELPERS ---

  async toggleFavorite(track: Track): Promise<boolean> {
    return offlineStorage.toggleFavorite(track);
  }

  async isFavorite(trackId: string): Promise<boolean> {
    return offlineStorage.isFavorite(trackId);
  }

  async createPlaylist(name: string, description = '', initialTracks: Track[] = []): Promise<Playlist> {
    const playlist: Playlist = {
      id: 'pl_' + Date.now(),
      name,
      description,
      tracks: initialTracks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      coverImage: initialTracks[0]?.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
      isCustom: true
    };
    return offlineStorage.savePlaylist(playlist);
  }
}

export const musicService = new MusicService();
