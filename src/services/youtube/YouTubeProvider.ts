import { MusicProvider } from '../music/MusicProvider';
import { Track, Artist, Album, Playlist } from '../../types/music';

export interface YouTubeSnippet {
  publishedAt?: string;
  channelId?: string;
  title: string;
  description?: string;
  thumbnails?: {
    default?: { url: string };
    medium?: { url: string };
    high?: { url: string };
  };
  channelTitle: string;
}

export interface YouTubeSearchResult {
  id: {
    kind?: string;
    videoId?: string;
    channelId?: string;
    playlistId?: string;
  } | string;
  snippet: YouTubeSnippet;
}

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80';

function decodeHtmlEntities(str: string): string {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

export class YouTubeProvider implements MusicProvider {
  private baseUrl = '/api/youtube';

  private async parseResponse<T>(res: Response): Promise<T> {
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const errMsg = data?.error || data?.message || data?.details || `Erro HTTP ${res.status}`;
      throw new Error(errMsg);
    }
    return data;
  }

  private convertTrack(raw: YouTubeSearchResult): Track | null {
    const videoId = typeof raw.id === 'object' ? raw.id.videoId : raw.id;
    if (!videoId) return null;

    const title = decodeHtmlEntities(raw.snippet.title || 'Vídeo do YouTube');
    const artistName = decodeHtmlEntities(raw.snippet.channelTitle || 'Canal do YouTube');
    const coverImage =
      raw.snippet.thumbnails?.high?.url ||
      raw.snippet.thumbnails?.medium?.url ||
      raw.snippet.thumbnails?.default?.url ||
      DEFAULT_COVER;

    return {
      id: `yt_${videoId}`,
      name: title,
      artist_id: raw.snippet.channelId,
      artist_name: artistName,
      album_name: 'YouTube',
      image: coverImage,
      audio: `https://www.youtube.com/watch?v=${videoId}`,
      audiodownload: undefined,
      audiodownload_allowed: false, // MANDATORY: YouTube does not support offline downloads
      duration: 210, // Default duration placeholder
      origin: 'YOUTUBE',
      source: 'youtube',
      youtubeVideoId: videoId,
      releasedate: raw.snippet.publishedAt
    };
  }

  getStreamUrl(track: Track): string {
    return track.audio;
  }

  getDownloadInfo(track: Track): { allowed: boolean; downloadUrl?: string } {
    return {
      allowed: false,
      downloadUrl: undefined
    };
  }

  async searchTracks(query: string, offset = 0, limit = 20): Promise<{ tracks: Track[]; hasMore: boolean }> {
    const searchTerm = query.trim() || 'official music video';
    const queryParams = new URLSearchParams({
      q: searchTerm,
      maxResults: limit.toString(),
      type: 'video',
      videoCategoryId: '10' // Music category
    });

    const res = await fetch(`${this.baseUrl}/search?${queryParams.toString()}`);
    const result = await this.parseResponse<{ items?: YouTubeSearchResult[] }>(res);

    if (result && result.items && result.items.length > 0) {
      const tracks = result.items
        .map(item => this.convertTrack(item))
        .filter((t): t is Track => t !== null);

      return {
        tracks,
        hasMore: tracks.length >= limit
      };
    }

    return {
      tracks: [],
      hasMore: false
    };
  }

  async searchArtists(query: string, limit = 10): Promise<Artist[]> {
    try {
      const queryParams = new URLSearchParams({
        q: query || 'artist',
        maxResults: limit.toString(),
        type: 'channel'
      });

      const res = await fetch(`${this.baseUrl}/search?${queryParams.toString()}`);
      const result = await this.parseResponse<{ items?: YouTubeSearchResult[] }>(res);

      if (result && result.items) {
        return result.items.map(item => ({
          id: typeof item.id === 'object' ? item.id.channelId || item.snippet.channelId || '' : item.id,
          name: decodeHtmlEntities(item.snippet.title || item.snippet.channelTitle || 'Canal YouTube'),
          image: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || DEFAULT_COVER
        }));
      }
    } catch (e) {
      console.warn('YouTube searchArtists error:', e);
    }
    return [];
  }

  async searchAlbums(query: string, limit = 10): Promise<Album[]> {
    try {
      const queryParams = new URLSearchParams({
        q: `${query} album` || 'album',
        maxResults: limit.toString(),
        type: 'playlist'
      });

      const res = await fetch(`${this.baseUrl}/search?${queryParams.toString()}`);
      const result = await this.parseResponse<{ items?: YouTubeSearchResult[] }>(res);

      if (result && result.items) {
        return result.items.map(item => ({
          id: typeof item.id === 'object' ? item.id.playlistId || item.id.videoId || '' : item.id,
          name: decodeHtmlEntities(item.snippet.title || 'Álbum do YouTube'),
          artist_name: decodeHtmlEntities(item.snippet.channelTitle || 'YouTube'),
          image: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || DEFAULT_COVER
        }));
      }
    } catch (e) {
      console.warn('YouTube searchAlbums error:', e);
    }
    return [];
  }

  async searchPlaylists(query: string, limit = 10): Promise<Playlist[]> {
    try {
      const queryParams = new URLSearchParams({
        q: query || 'playlist',
        maxResults: limit.toString(),
        type: 'playlist'
      });

      const res = await fetch(`${this.baseUrl}/search?${queryParams.toString()}`);
      const result = await this.parseResponse<{ items?: YouTubeSearchResult[] }>(res);

      if (result && result.items) {
        return result.items.map(item => ({
          id: typeof item.id === 'object' ? item.id.playlistId || '' : item.id,
          name: decodeHtmlEntities(item.snippet.title || 'Playlist do YouTube'),
          description: `Criada no canal ${decodeHtmlEntities(item.snippet.channelTitle || 'YouTube')}`,
          tracks: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          coverImage: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || DEFAULT_COVER
        }));
      }
    } catch (e) {
      console.warn('YouTube searchPlaylists error:', e);
    }
    return [];
  }

  async getTrack(id: string): Promise<Track | null> {
    const videoId = id.startsWith('yt_') ? id.replace('yt_', '') : id;
    return {
      id: `yt_${videoId}`,
      name: 'Vídeo do YouTube',
      artist_name: 'YouTube',
      album_name: 'YouTube',
      image: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      audio: `https://www.youtube.com/watch?v=${videoId}`,
      audiodownload_allowed: false,
      duration: 210,
      origin: 'YOUTUBE',
      source: 'youtube',
      youtubeVideoId: videoId
    };
  }

  async getArtist(id: string): Promise<Artist | null> {
    return null;
  }

  async getAlbum(id: string): Promise<Album | null> {
    return null;
  }

  async getPlaylists(limit = 10): Promise<Playlist[]> {
    return [];
  }

  async getRecommendedFocus(limit = 10): Promise<Track[]> {
    const searchRes = await this.searchTracks('lofi hip hop radio beats to relax study to', 0, limit);
    return searchRes.tracks;
  }
}
