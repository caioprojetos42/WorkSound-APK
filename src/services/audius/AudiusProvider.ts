import { MusicProvider } from '../music/MusicProvider';
import { Track, Artist, Album, Playlist } from '../../types/music';

export interface AudiusRawTrack {
  id: string;
  title: string;
  duration: number; // seconds
  genre?: string;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    id: string;
    name: string;
    handle: string;
    profile_picture?: {
      '150x150'?: string;
      '480x480'?: string;
      '1000x1000'?: string;
    };
  };
  is_downloadable?: boolean;
  downloadable?: boolean;
  download?: {
    cid?: string;
  } | null;
  permalink?: string;
  release_date?: string;
}

export interface AudiusRawUser {
  id: string;
  name: string;
  handle: string;
  bio?: string;
  profile_picture?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
}

export interface AudiusRawPlaylist {
  id: string;
  playlist_name: string;
  description?: string;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    id: string;
    name: string;
  };
}

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80';

export class AudiusProvider implements MusicProvider {
  private baseUrl = '/api/audius';

  private async parseResponse<T>(res: Response): Promise<{ data: T[] }> {
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const errMsg = data?.error || data?.message || data?.details || `Erro HTTP ${res.status}`;
      throw new Error(errMsg);
    }
    return data || { data: [] };
  }

  private convertTrack(raw: AudiusRawTrack): Track {
    const isDownloadable = Boolean(raw.is_downloadable || raw.downloadable || raw.download);
    const streamUrl = `${this.baseUrl}/stream/${raw.id}`;
    const downloadUrl = isDownloadable ? streamUrl : undefined;

    const coverImage =
      raw.artwork?.['480x480'] ||
      raw.artwork?.['1000x1000'] ||
      raw.artwork?.['150x150'] ||
      raw.user?.profile_picture?.['480x480'] ||
      DEFAULT_COVER;

    return {
      id: raw.id,
      name: raw.title || 'Faixa sem título',
      artist_id: raw.user?.id,
      artist_name: raw.user?.name || raw.user?.handle || 'Artista Audius',
      album_name: raw.genre ? `Gênero: ${raw.genre}` : 'Audius Single',
      image: coverImage,
      audio: streamUrl,
      audiodownload: downloadUrl,
      audiodownload_allowed: isDownloadable,
      duration: raw.duration || 180,
      origin: 'JAMENDO_STREAM', // keeps same internal stream origin type for player compatibility
      releasedate: raw.release_date
    };
  }

  private convertArtist(raw: AudiusRawUser): Artist {
    const image =
      raw.profile_picture?.['480x480'] ||
      raw.profile_picture?.['1000x1000'] ||
      raw.profile_picture?.['150x150'] ||
      DEFAULT_COVER;

    return {
      id: raw.id,
      name: raw.name || raw.handle || 'Artista Audius',
      image
    };
  }

  private convertPlaylist(raw: AudiusRawPlaylist): Playlist {
    const coverImage =
      raw.artwork?.['480x480'] ||
      raw.artwork?.['1000x1000'] ||
      DEFAULT_COVER;

    return {
      id: raw.id,
      name: raw.playlist_name || 'Playlist Audius',
      description: raw.description || `Criada por ${raw.user?.name || 'Audius'}`,
      tracks: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      coverImage
    };
  }

  getStreamUrl(track: Track): string {
    return track.audio;
  }

  getDownloadInfo(track: Track): { allowed: boolean; downloadUrl?: string } {
    return {
      allowed: track.audiodownload_allowed,
      downloadUrl: track.audiodownload
    };
  }

  async searchTracks(query: string, offset = 0, limit = 20): Promise<{ tracks: Track[]; hasMore: boolean }> {
    const searchTerm = query.trim() || 'ambient focus lofi';
    const queryParams = new URLSearchParams({
      query: searchTerm,
      limit: limit.toString(),
      offset: offset.toString()
    });

    const res = await fetch(`${this.baseUrl}/search?${queryParams.toString()}`);
    const result = await this.parseResponse<AudiusRawTrack>(res);

    if (result.data && result.data.length > 0) {
      const tracks = result.data.map(raw => this.convertTrack(raw));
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
    const searchTerm = query.trim() || 'lofi';
    const queryParams = new URLSearchParams({
      query: searchTerm,
      limit: limit.toString()
    });

    const res = await fetch(`${this.baseUrl}/users/search?${queryParams.toString()}`);
    const result = await this.parseResponse<AudiusRawUser>(res);

    if (result.data && result.data.length > 0) {
      return result.data.map(raw => this.convertArtist(raw));
    }

    return [];
  }

  async searchAlbums(query: string, limit = 10): Promise<Album[]> {
    // Audius uses playlists/albums endpoint
    const searchTerm = query.trim() || 'chill';
    const queryParams = new URLSearchParams({
      query: searchTerm,
      limit: limit.toString()
    });

    const res = await fetch(`${this.baseUrl}/playlists/search?${queryParams.toString()}`);
    const result = await this.parseResponse<AudiusRawPlaylist>(res);

    if (result.data && result.data.length > 0) {
      return result.data.map(raw => ({
        id: raw.id,
        name: raw.playlist_name || 'Álbum Audius',
        artist_name: raw.user?.name || 'Audius',
        image: raw.artwork?.['480x480'] || DEFAULT_COVER
      }));
    }

    return [];
  }

  async getTrack(id: string): Promise<Track | null> {
    try {
      const res = await fetch(`${this.baseUrl}/tracks/${id}`);
      const data = await res.json();
      if (data && data.data) {
        return this.convertTrack(data.data);
      }
    } catch (e) {
      console.error('Error fetching Audius track:', e);
    }
    return null;
  }

  async getArtist(id: string): Promise<Artist | null> {
    try {
      const res = await fetch(`${this.baseUrl}/users/${id}`);
      const data = await res.json();
      if (data && data.data) {
        return this.convertArtist(data.data);
      }
    } catch (e) {
      console.error('Error fetching Audius user:', e);
    }
    return null;
  }

  async getAlbum(id: string): Promise<Album | null> {
    return null;
  }

  async getPlaylists(limit = 10): Promise<Playlist[]> {
    try {
      const res = await fetch(`${this.baseUrl}/playlists/trending?limit=${limit}`);
      const result = await this.parseResponse<AudiusRawPlaylist>(res);
      if (result.data) {
        return result.data.map(raw => this.convertPlaylist(raw));
      }
    } catch (e) {
      console.error('Error fetching trending playlists:', e);
    }
    return [];
  }

  async getRecommendedFocus(limit = 10): Promise<Track[]> {
    try {
      const res = await fetch(`${this.baseUrl}/trending?limit=${limit}`);
      const result = await this.parseResponse<AudiusRawTrack>(res);
      if (result.data && result.data.length > 0) {
        return result.data.map(raw => this.convertTrack(raw));
      }
    } catch (e) {
      console.warn('Audius trending fallback to focus search:', e);
    }
    const searchRes = await this.searchTracks('focus chill lofi', 0, limit);
    return searchRes.tracks;
  }
}
