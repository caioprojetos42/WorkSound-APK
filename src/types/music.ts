export type TrackType = 'JAMENDO_STREAM' | 'JAMENDO_OFFLINE' | 'LOCAL_IMPORT' | 'AUDIUS_STREAM' | 'YOUTUBE';

export interface Track {
  id: string;
  name: string;
  artist_id?: string;
  artist_name: string;
  album_id?: string;
  album_name?: string;
  album_image?: string;
  image: string;
  audio: string;
  audiodownload?: string;
  audiodownload_allowed: boolean;
  license_ccurl?: string;
  releasedate?: string;
  duration: number; // in seconds
  origin: TrackType;
  source?: 'audius' | 'youtube' | 'jamendo' | string;
  youtubeVideoId?: string;
  size?: number; // in bytes
  downloadedAt?: string;
  audioBlobUrl?: string; // object URL when loaded offline
  playsCount?: number;
  lastPlayedAt?: string;
}

export interface Artist {
  id: string;
  name: string;
  image: string;
  website?: string;
  joindate?: string;
}

export interface Album {
  id: string;
  name: string;
  artist_id?: string;
  artist_name?: string;
  image: string;
  releasedate?: string;
}

export interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
  createdAt: string;
  updatedAt: string;
  coverImage?: string;
  description?: string;
  isCustom?: boolean;
}

export type SearchCategory = 'tracks' | 'artists' | 'albums' | 'playlists';

export interface StorageInfo {
  usedBytes: number;
  totalBytes: number;
  offlineTrackCount: number;
  importedTrackCount: number;
}

export interface AppSettings {
  audioQuality: 'normal' | 'high' | 'very_high';
  storageLimitGB: number; // e.g. 10
  wifiOnlyDownloads: boolean;
  autoplay: boolean;
  userName: string;
  userAvatar: string;
  theme?: 'black_red' | 'white_blue' | 'black_purple';
}
