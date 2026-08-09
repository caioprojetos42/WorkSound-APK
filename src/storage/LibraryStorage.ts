import { offlineStorage } from './OfflineStorage';
import { Track, Playlist, StorageInfo } from '../types/music';

export class LibraryStorage {
  async searchLocalTracks(query: string): Promise<Track[]> {
    const all = await offlineStorage.getAllLocalTracks();
    if (!query || query.trim() === '') return all;

    const term = query.toLowerCase().trim();
    return all.filter(t =>
      t.name.toLowerCase().includes(term) ||
      t.artist_name.toLowerCase().includes(term) ||
      (t.album_name && t.album_name.toLowerCase().includes(term))
    );
  }

  async getOfflineLibraryData() {
    const offlineTracks = await offlineStorage.getOfflineTracks();
    const importedTracks = await offlineStorage.getImportedTracks();
    const playlists = await offlineStorage.getPlaylists();
    const favorites = await offlineStorage.getFavorites();
    const history = await offlineStorage.getRecentlyPlayed();
    const storageInfo = await offlineStorage.getStorageInfo();

    return {
      offlineTracks,
      importedTracks,
      playlists,
      favorites,
      history,
      storageInfo
    };
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }
}

export const libraryStorage = new LibraryStorage();
