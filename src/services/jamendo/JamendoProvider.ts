import { MusicProvider } from '../music/MusicProvider';
import { Track, Artist, Album, Playlist } from '../../types/music';
import { jamendoApi } from './jamendoApi';
import { JamendoRawTrack, JamendoRawArtist, JamendoRawAlbum } from './jamendoTypes';

// High quality fallback images matching Stitch design system
const DEFAULT_COVERS = [
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80"
];

// Curated focus tracks available for instant streaming / offline demonstration
const CURATED_FOCUS_TRACKS: Track[] = [
  {
    id: "focus_101",
    name: "Deep Work Flow",
    artist_id: "art_1",
    artist_name: "Focus Architect",
    album_id: "alb_1",
    album_name: "Deep Focus Ambient",
    album_image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
    audio: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3",
    audiodownload: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3",
    audiodownload_allowed: true,
    duration: 225,
    origin: "JAMENDO_STREAM",
    releasedate: "2024-01-15",
    license_ccurl: "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    id: "focus_102",
    name: "Binaural Beats Hz",
    artist_id: "art_2",
    artist_name: "Neural Soundscapes",
    album_id: "alb_2",
    album_name: "Brainwave Concentration",
    album_image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80",
    audio: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73220.mp3?filename=chill-abstract-intention-12099.mp3",
    audiodownload: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73220.mp3?filename=chill-abstract-intention-12099.mp3",
    audiodownload_allowed: true,
    duration: 270,
    origin: "JAMENDO_STREAM",
    releasedate: "2023-11-20",
    license_ccurl: "https://creativecommons.org/licenses/by/4.0/"
  },
  {
    id: "focus_103",
    name: "Midnight Coding",
    artist_id: "art_3",
    artist_name: "Lofi Dev",
    album_id: "alb_3",
    album_name: "Lofi Workstation Vol. 1",
    album_image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80",
    audio: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=soft-notice-15182.mp3",
    audiodownload: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=soft-notice-15182.mp3",
    audiodownload_allowed: true,
    duration: 198,
    origin: "JAMENDO_STREAM",
    releasedate: "2024-02-01"
  },
  {
    id: "focus_104",
    name: "White Noise Ambient",
    artist_id: "art_4",
    artist_name: "Sleep & Focus",
    album_id: "alb_4",
    album_name: "Pure Ambient Tones",
    album_image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80",
    audio: "https://cdn.pixabay.com/download/audio/2022/10/14/audio_9939f76a14.mp3?filename=ambient-piano-amp-strings-10711.mp3",
    audiodownload: "",
    audiodownload_allowed: false, // Explicitly tests audiodownload_allowed === false constraint
    duration: 312,
    origin: "JAMENDO_STREAM",
    releasedate: "2023-09-10"
  },
  {
    id: "focus_105",
    name: "Alpha Waves Study",
    artist_id: "art_5",
    artist_name: "Brainscape",
    album_id: "alb_5",
    album_name: "Cognitive Enhancer",
    album_image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80",
    audio: "https://cdn.pixabay.com/download/audio/2022/05/16/audio_db6591201e.mp3?filename=relaxing-music-vol1-124477.mp3",
    audiodownload: "https://cdn.pixabay.com/download/audio/2022/05/16/audio_db6591201e.mp3?filename=relaxing-music-vol1-124477.mp3",
    audiodownload_allowed: true,
    duration: 2700,
    origin: "JAMENDO_STREAM",
    releasedate: "2024-03-12"
  },
  {
    id: "focus_106",
    name: "Nocturne Op. 9 No. 2",
    artist_id: "art_6",
    artist_name: "Classical Focus",
    album_id: "alb_6",
    album_name: "Chopin Piano Studies",
    album_image: "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=600&auto=format&fit=crop&q=80",
    image: "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=600&auto=format&fit=crop&q=80",
    audio: "https://cdn.pixabay.com/download/audio/2022/11/06/audio_c3ecaa44dd.mp3?filename=ambient-calm-126284.mp3",
    audiodownload: "https://cdn.pixabay.com/download/audio/2022/11/06/audio_c3ecaa44dd.mp3?filename=ambient-calm-126284.mp3",
    audiodownload_allowed: true,
    duration: 268,
    origin: "JAMENDO_STREAM",
    releasedate: "2023-08-05"
  }
];

export class JamendoProvider implements MusicProvider {
  private convertTrack(raw: JamendoRawTrack): Track {
    const cover = raw.album_image || raw.image || DEFAULT_COVERS[Math.abs(hashString(raw.id)) % DEFAULT_COVERS.length];
    return {
      id: raw.id,
      name: raw.name || 'Sem título',
      artist_id: raw.artist_id,
      artist_name: raw.artist_name || 'Artista Jamendo',
      album_id: raw.album_id,
      album_name: raw.album_name || 'Single',
      album_image: cover,
      image: cover,
      audio: raw.audio || '',
      audiodownload: raw.audiodownload || raw.audio || '',
      audiodownload_allowed: Boolean(raw.audiodownload_allowed),
      license_ccurl: raw.license_ccurl,
      releasedate: raw.releasedate,
      duration: raw.duration || 180,
      origin: 'JAMENDO_STREAM'
    };
  }

  private convertArtist(raw: JamendoRawArtist): Artist {
    return {
      id: raw.id,
      name: raw.name || 'Artista',
      image: raw.image || DEFAULT_COVERS[0],
      website: raw.website,
      joindate: raw.joindate
    };
  }

  private convertAlbum(raw: JamendoRawAlbum): Album {
    return {
      id: raw.id,
      name: raw.name || 'Álbum',
      artist_id: raw.artist_id,
      artist_name: raw.artist_name || 'Artista',
      image: raw.image || DEFAULT_COVERS[1],
      releasedate: raw.releasedate
    };
  }

  async searchTracks(query: string, offset = 0, limit = 20): Promise<{ tracks: Track[]; hasMore: boolean }> {
    const response = await jamendoApi.fetchTracks({
      search: query || 'ambient focus lofi',
      limit,
      offset,
      order: 'popularity_week_desc'
    });

    if (response && response.results && response.results.length > 0) {
      const tracks = response.results.map(raw => this.convertTrack(raw));
      return {
        tracks,
        hasMore: Boolean(response.headers?.next)
      };
    }

    // If query was empty and no results returned, use initial curated focus tracks as default list
    if (!query) {
      return {
        tracks: CURATED_FOCUS_TRACKS,
        hasMore: false
      };
    }

    return {
      tracks: [],
      hasMore: false
    };
  }

  async searchArtists(query: string, limit = 10): Promise<Artist[]> {
    const response = await jamendoApi.fetchArtists({ search: query, limit });
    if (response && response.results && response.results.length > 0) {
      return response.results.map(a => this.convertArtist(a));
    }
    return [];
  }

  async searchAlbums(query: string, limit = 10): Promise<Album[]> {
    const response = await jamendoApi.fetchAlbums({ search: query, limit });
    if (response && response.results && response.results.length > 0) {
      return response.results.map(a => this.convertAlbum(a));
    }
    return [];
  }

  async getTrack(id: string): Promise<Track | null> {
    const curated = CURATED_FOCUS_TRACKS.find(t => t.id === id);
    if (curated) return curated;

    try {
      const response = await jamendoApi.fetchTracks({ search: id, limit: 1 });
      if (response?.results?.[0]) {
        return this.convertTrack(response.results[0]);
      }
    } catch (err) {
      console.error('getTrack error:', err);
    }
    return null;
  }

  async getArtist(id: string): Promise<Artist | null> {
    const artists = await this.searchArtists(id, 1);
    return artists[0] || null;
  }

  async getAlbum(id: string): Promise<Album | null> {
    const albums = await this.searchAlbums(id, 1);
    return albums[0] || null;
  }

  async getPlaylists(limit = 10): Promise<Playlist[]> {
    return [
      {
        id: "pl_focus_flow",
        name: "Focus Flow",
        description: "Electronic, Lo-Fi para trabalho profundo",
        coverImage: CURATED_FOCUS_TRACKS[0].image,
        tracks: [CURATED_FOCUS_TRACKS[0], CURATED_FOCUS_TRACKS[2]],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: "pl_ambient_beats",
        name: "Ambient Beats",
        description: "Músicas relaxantes para manter a concentração",
        coverImage: CURATED_FOCUS_TRACKS[1].image,
        tracks: [CURATED_FOCUS_TRACKS[1], CURATED_FOCUS_TRACKS[3]],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  }

  async getRecommendedFocus(limit = 10): Promise<Track[]> {
    try {
      const response = await jamendoApi.fetchTracks({
        tags: "ambient,lofi,chillout,piano,focus",
        limit,
        order: "popularity_week_desc"
      });

      if (response?.results && response.results.length > 0) {
        return response.results.map(r => this.convertTrack(r));
      }
    } catch (err) {
      console.warn('getRecommendedFocus using fallback:', err);
    }
    return CURATED_FOCUS_TRACKS;
  }

  getStreamUrl(track: Track): string {
    return track.audioBlobUrl || track.audio || '';
  }

  getDownloadInfo(track: Track): { allowed: boolean; downloadUrl?: string } {
    return {
      allowed: track.audiodownload_allowed,
      downloadUrl: track.audiodownload_allowed ? (track.audiodownload || track.audio) : undefined
    };
  }
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
