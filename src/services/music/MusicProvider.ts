import { Track, Artist, Album, Playlist } from '../../types/music';

export interface MusicProvider {
  searchTracks(query: string, offset?: number, limit?: number): Promise<{ tracks: Track[]; hasMore: boolean }>;
  searchArtists(query: string, limit?: number): Promise<Artist[]>;
  searchAlbums(query: string, limit?: number): Promise<Album[]>;
  getTrack(id: string): Promise<Track | null>;
  getArtist(id: string): Promise<Artist | null>;
  getAlbum(id: string): Promise<Album | null>;
  getPlaylists(limit?: number): Promise<Playlist[]>;
  getRecommendedFocus(limit?: number): Promise<Track[]>;
  getStreamUrl(track: Track): string;
  getDownloadInfo(track: Track): { allowed: boolean; downloadUrl?: string };
}
