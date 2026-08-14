import { Track, Playlist, AppSettings, StorageInfo } from '../types/music';

const DB_NAME = 'worksound_storage_db';
const DB_VERSION = 1;

export class OfflineStorage {
  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = this.initDB();
  }

  private initDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Store for downloaded Jamendo tracks & imported local tracks
        if (!db.objectStoreNames.contains('tracks')) {
          db.createObjectStore('tracks', { keyPath: 'id' });
        }

        // Store for Audio Blobs (separate for performance)
        if (!db.objectStoreNames.contains('audio_blobs')) {
          db.createObjectStore('audio_blobs');
        }

        // Store for User Playlists
        if (!db.objectStoreNames.contains('playlists')) {
          db.createObjectStore('playlists', { keyPath: 'id' });
        }

        // Store for Favorite Track IDs
        if (!db.objectStoreNames.contains('favorites')) {
          db.createObjectStore('favorites', { keyPath: 'id' });
        }

        // Store for Play History
        if (!db.objectStoreNames.contains('history')) {
          db.createObjectStore('history', { keyPath: 'id' });
        }

        // Store for Settings & Metadata
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      };
    });
  }

  // --- TRACK OFFLINE SAVING & DOWNLOAD ---

  async saveTrackOffline(track: Track, audioBlob: Blob): Promise<Track> {
    const db = await this.dbPromise;
    const downloadedAt = new Date().toISOString();
    const size = audioBlob.size;

    let offlineImage = track.image;
    if (track.image && track.image.startsWith('http') && typeof window !== 'undefined' && navigator.onLine) {
      try {
        const res = await fetch(track.image, { mode: 'cors' });
        if (res.ok) {
          const imgBlob = await res.blob();
          offlineImage = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string || track.image);
            reader.onerror = () => resolve(track.image);
            reader.readAsDataURL(imgBlob);
          });
        }
      } catch (e) {
        console.warn('Cover image offline fetch failed, keeping original URL:', e);
      }
    }

    const offlineTrack: Track = {
      ...track,
      image: offlineImage,
      origin: track.origin === 'LOCAL_IMPORT' ? 'LOCAL_IMPORT' : 'JAMENDO_OFFLINE',
      downloadedAt,
      size
    };

    // Also persist in Cache Storage as redundant web cache
    if (typeof caches !== 'undefined') {
      try {
        const audioCache = await caches.open('worksound-audio-cache');
        const audioResponse = new Response(audioBlob, {
          headers: {
            'Content-Type': audioBlob.type || 'audio/mpeg',
            'Content-Length': audioBlob.size.toString()
          }
        });
        await audioCache.put(`/audio-cache/${track.id}`, audioResponse);
      } catch (cacheErr) {
        console.warn('Could not store audio in CacheStorage:', cacheErr);
      }
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(['tracks', 'audio_blobs'], 'readwrite');
      tx.objectStore('tracks').put(offlineTrack);
      tx.objectStore('audio_blobs').put(audioBlob, track.id);

      tx.oncomplete = () => resolve(offlineTrack);
      tx.onerror = () => reject(tx.error);
    });
  }

  async removeOfflineTrack(trackId: string): Promise<void> {
    const db = await this.dbPromise;

    if (typeof caches !== 'undefined') {
      try {
        const audioCache = await caches.open('worksound-audio-cache');
        await audioCache.delete(`/audio-cache/${trackId}`);
      } catch (_) {}
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(['tracks', 'audio_blobs'], 'readwrite');
      tx.objectStore('tracks').delete(trackId);
      tx.objectStore('audio_blobs').delete(trackId);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async getOfflineTracks(): Promise<Track[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').getAll();

      req.onsuccess = () => {
        const tracks: Track[] = req.result || [];
        resolve(tracks.filter(t => t.origin !== 'LOCAL_IMPORT'));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async getImportedTracks(): Promise<Track[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').getAll();

      req.onsuccess = () => {
        const tracks: Track[] = req.result || [];
        resolve(tracks.filter(t => t.origin === 'LOCAL_IMPORT'));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async getAllLocalTracks(): Promise<Track[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async getAudioBlobUrl(trackId: string): Promise<string | null> {
    const db = await this.dbPromise;

    const fromIndexedDB = await new Promise<string | null>((resolve) => {
      const tx = db.transaction('audio_blobs', 'readonly');
      const req = tx.objectStore('audio_blobs').get(trackId);

      req.onsuccess = () => {
        if (req.result instanceof Blob && req.result.size > 0) {
          resolve(URL.createObjectURL(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });

    if (fromIndexedDB) {
      return fromIndexedDB;
    }

    // Fallback: check Cache Storage
    if (typeof caches !== 'undefined') {
      try {
        const audioCache = await caches.open('worksound-audio-cache');
        const match = await audioCache.match(`/audio-cache/${trackId}`);
        if (match) {
          const blob = await match.blob();
          if (blob && blob.size > 0) {
            return URL.createObjectURL(blob);
          }
        }
      } catch (_) {}
    }

    return null;
  }

  async isTrackDownloaded(trackId: string): Promise<boolean> {
    const db = await this.dbPromise;
    return new Promise((resolve) => {
      const tx = db.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').get(trackId);

      req.onsuccess = () => resolve(Boolean(req.result));
      req.onerror = () => resolve(false);
    });
  }

  // --- FAVORITES ---

  async getFavorites(): Promise<Track[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('favorites', 'readonly');
      const req = tx.objectStore('favorites').getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async toggleFavorite(track: Track): Promise<boolean> {
    const db = await this.dbPromise;
    const isFav = await this.isFavorite(track.id);

    return new Promise((resolve, reject) => {
      const tx = db.transaction('favorites', 'readwrite');
      const store = tx.objectStore('favorites');

      if (isFav) {
        store.delete(track.id);
      } else {
        store.put(track);
      }

      tx.oncomplete = () => resolve(!isFav);
      tx.onerror = () => reject(tx.error);
    });
  }

  async isFavorite(trackId: string): Promise<boolean> {
    const db = await this.dbPromise;
    return new Promise((resolve) => {
      const tx = db.transaction('favorites', 'readonly');
      const req = tx.objectStore('favorites').get(trackId);

      req.onsuccess = () => resolve(Boolean(req.result));
      req.onerror = () => resolve(false);
    });
  }

  // --- PLAYLISTS ---

  async getPlaylists(): Promise<Playlist[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playlists', 'readonly');
      const req = tx.objectStore('playlists').getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async savePlaylist(playlist: Playlist): Promise<Playlist> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playlists', 'readwrite');
      tx.objectStore('playlists').put(playlist);

      tx.oncomplete = () => resolve(playlist);
      tx.onerror = () => reject(tx.error);
    });
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playlists', 'readwrite');
      tx.objectStore('playlists').delete(playlistId);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // --- HISTORY ---

  async recordPlayHistory(track: Track): Promise<void> {
    const db = await this.dbPromise;
    const existing = await this.getHistoryItem(track.id);

    const historyItem: Track = {
      ...track,
      lastPlayedAt: new Date().toISOString(),
      playsCount: (existing?.playsCount || 0) + 1
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction('history', 'readwrite');
      tx.objectStore('history').put(historyItem);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private async getHistoryItem(trackId: string): Promise<Track | null> {
    const db = await this.dbPromise;
    return new Promise((resolve) => {
      const tx = db.transaction('history', 'readonly');
      const req = tx.objectStore('history').get(trackId);

      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async getRecentlyPlayed(limit = 20): Promise<Track[]> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('history', 'readonly');
      const req = tx.objectStore('history').getAll();

      req.onsuccess = () => {
        const items: Track[] = req.result || [];
        items.sort((a, b) => {
          const timeA = new Date(a.lastPlayedAt || 0).getTime();
          const timeB = new Date(b.lastPlayedAt || 0).getTime();
          return timeB - timeA;
        });
        resolve(items.slice(0, limit));
      };
      req.onerror = () => reject(req.error);
    });
  }

  // --- STORAGE CAPACITY & SETTINGS ---

  async getStorageInfo(limitGB = 10): Promise<StorageInfo> {
    const db = await this.dbPromise;
    const localTracks = await this.getAllLocalTracks();

    let usedBytes = 0;
    for (const track of localTracks) {
      if (track.size) {
        usedBytes += track.size;
      }
    }

    const offlineCount = localTracks.filter(t => t.origin === 'JAMENDO_OFFLINE').length;
    const importedCount = localTracks.filter(t => t.origin === 'LOCAL_IMPORT').length;

    return {
      usedBytes,
      totalBytes: limitGB * 1024 * 1024 * 1024,
      offlineTrackCount: offlineCount,
      importedTrackCount: importedCount
    };
  }

  async getSettings(): Promise<AppSettings> {
    const db = await this.dbPromise;
    return new Promise((resolve) => {
      const tx = db.transaction('settings', 'readonly');
      const req = tx.objectStore('settings').get('app_settings');

      req.onsuccess = () => {
        resolve(
          req.result || {
            audioQuality: 'high',
            storageLimitGB: 10,
            wifiOnlyDownloads: true,
            autoplay: true,
            userName: 'Lucas',
            userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
          }
        );
      };
      req.onerror = () => resolve({
        audioQuality: 'high',
        storageLimitGB: 10,
        wifiOnlyDownloads: true,
        autoplay: true,
        userName: 'Lucas',
        userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      });
    });
  }

  async saveSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...settings };
    const db = await this.dbPromise;

    return new Promise((resolve, reject) => {
      const tx = db.transaction('settings', 'readwrite');
      tx.objectStore('settings').put(updated, 'app_settings');

      tx.oncomplete = () => resolve(updated);
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearDownloads(): Promise<void> {
    const db = await this.dbPromise;
    const offlineTracks = await this.getOfflineTracks();

    for (const track of offlineTracks) {
      await this.removeOfflineTrack(track.id);
    }
  }

  async clearHistory(): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('history', 'readwrite');
      tx.objectStore('history').clear();

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const offlineStorage = new OfflineStorage();
