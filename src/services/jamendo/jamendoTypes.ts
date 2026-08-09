export interface JamendoRawTrack {
  id: string;
  name: string;
  duration: number;
  artist_id?: string;
  artist_name: string;
  album_id?: string;
  album_name?: string;
  album_image?: string;
  image?: string;
  audio?: string;
  audiodownload?: string;
  audiodownload_allowed?: boolean;
  license_ccurl?: string;
  releasedate?: string;
}

export interface JamendoRawArtist {
  id: string;
  name: string;
  image?: string;
  website?: string;
  joindate?: string;
}

export interface JamendoRawAlbum {
  id: string;
  name: string;
  artist_id?: string;
  artist_name?: string;
  image?: string;
  releasedate?: string;
}

export interface JamendoRawPlaylist {
  id: string;
  name: string;
  creationdate?: string;
  user_id?: string;
  user_name?: string;
  tracks?: JamendoRawTrack[];
}

export interface JamendoApiResponse<T> {
  headers: {
    status: string;
    code: number;
    error_message: string;
    warnings: string;
    results_count: number;
    next?: string;
  };
  results: T[];
}
