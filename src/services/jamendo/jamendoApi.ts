import {
  JamendoApiResponse,
  JamendoRawTrack,
  JamendoRawArtist,
  JamendoRawAlbum,
  JamendoRawPlaylist
} from './jamendoTypes';

export class JamendoApi {
  private baseUrl = '/api/jamendo';

  private async parseResponse<T>(res: Response): Promise<JamendoApiResponse<T>> {
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const errMsg = data?.message || data?.error || data?.details || `Erro HTTP ${res.status}`;
      throw new Error(errMsg);
    }
    if (data?.headers?.status === 'failed') {
      throw new Error(data.headers.error_message || data.error || 'A requisição para Jamendo falhou');
    }
    return data;
  }

  async fetchTracks(params: {
    search?: string;
    namesearch?: string;
    artist_name?: string;
    album_name?: string;
    tags?: string;
    limit?: number;
    offset?: number;
    order?: string;
  } = {}): Promise<JamendoApiResponse<JamendoRawTrack>> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.namesearch) query.set('namesearch', params.namesearch);
    if (params.artist_name) query.set('artist_name', params.artist_name);
    if (params.album_name) query.set('album_name', params.album_name);
    if (params.tags) query.set('tags', params.tags);
    if (params.limit) query.set('limit', params.limit.toString());
    if (params.offset) query.set('offset', params.offset.toString());
    if (params.order) query.set('order', params.order);

    const res = await fetch(`${this.baseUrl}/tracks?${query.toString()}`);
    return this.parseResponse<JamendoRawTrack>(res);
  }

  async fetchArtists(params: { search?: string; limit?: number; offset?: number } = {}): Promise<JamendoApiResponse<JamendoRawArtist>> {
    const query = new URLSearchParams();
    if (params.search) query.set('namesearch', params.search);
    if (params.limit) query.set('limit', params.limit.toString());
    if (params.offset) query.set('offset', params.offset.toString());

    const res = await fetch(`${this.baseUrl}/artists?${query.toString()}`);
    return this.parseResponse<JamendoRawArtist>(res);
  }

  async fetchAlbums(params: { search?: string; limit?: number; offset?: number } = {}): Promise<JamendoApiResponse<JamendoRawAlbum>> {
    const query = new URLSearchParams();
    if (params.search) query.set('namesearch', params.search);
    if (params.limit) query.set('limit', params.limit.toString());
    if (params.offset) query.set('offset', params.offset.toString());

    const res = await fetch(`${this.baseUrl}/albums?${query.toString()}`);
    return this.parseResponse<JamendoRawAlbum>(res);
  }

  async fetchPlaylists(params: { search?: string; limit?: number; offset?: number } = {}): Promise<JamendoApiResponse<JamendoRawPlaylist>> {
    const query = new URLSearchParams();
    if (params.search) query.set('namesearch', params.search);
    if (params.limit) query.set('limit', params.limit.toString());
    if (params.offset) query.set('offset', params.offset.toString());

    const res = await fetch(`${this.baseUrl}/playlists?${query.toString()}`);
    return this.parseResponse<JamendoRawPlaylist>(res);
  }
}

export const jamendoApi = new JamendoApi();
