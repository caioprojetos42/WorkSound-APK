import React, { useState, useEffect } from 'react';
import { NavTab, BottomNavBar } from './components/BottomNavBar';
import { TopAppBar } from './components/TopAppBar';
import { MiniPlayer } from './components/MiniPlayer';
import { NowPlayingModal } from './components/NowPlayingModal';
import { PlaylistModal } from './components/PlaylistModal';
import { ImportMusicModal } from './components/ImportMusicModal';

import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { LibraryView } from './views/LibraryView';
import { PlaylistsView } from './views/PlaylistsView';
import { OfflineView } from './views/OfflineView';
import { SettingsView } from './views/SettingsView';

import { PlayerState, playerService } from './services/player/PlayerService';
import { musicService } from './services/music/MusicService';
import { offlineStorage } from './storage/OfflineStorage';
import { Track } from './types/music';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [playerState, setPlayerState] = useState<PlayerState>(playerService.getState());
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(!navigator.onLine);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState<boolean>(false);
  const [playlistTrackTarget, setPlaylistTrackTarget] = useState<Track | null>(null);
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isCurrentFavorite, setIsCurrentFavorite] = useState<boolean>(false);

  // App Settings State (Theme & User Avatar)
  const [currentTheme, setCurrentTheme] = useState<'black_red' | 'white_blue' | 'black_purple'>('black_red');
  const [userAvatar, setUserAvatar] = useState<string>('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80');
  const [userName, setUserName] = useState<string>('Lucas');

  useEffect(() => {
    // Load persisted settings for Theme & Avatar
    offlineStorage.getSettings().then((sets) => {
      if (sets.theme) setCurrentTheme(sets.theme);
      if (sets.userAvatar) setUserAvatar(sets.userAvatar);
      if (sets.userName) setUserName(sets.userName);
    });

    // Subscribe to Audio Player Service
    const unsubscribePlayer = playerService.subscribe((state) => {
      setPlayerState(state);
      if (state.currentTrack) {
        offlineStorage.isFavorite(state.currentTrack.id).then(setIsCurrentFavorite);
      }
    });

    // Handle online/offline network detection
    const handleOnline = () => setIsOfflineMode(false);
    const handleOffline = () => setIsOfflineMode(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribePlayer();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const themeClass =
    currentTheme === 'white_blue'
      ? 'theme-white-blue'
      : currentTheme === 'black_purple'
      ? 'theme-black-purple'
      : 'theme-black-red';

  const handleToggleFavoriteCurrent = async () => {
    if (!playerState.currentTrack) return;
    const isFav = await musicService.toggleFavorite(playerState.currentTrack);
    setIsCurrentFavorite(isFav);
  };

  const handleOpenPlaylistSelector = (track: Track) => {
    setPlaylistTrackTarget(track);
    setIsPlaylistModalOpen(true);
  };

  const handleToggleOfflineMode = () => {
    setIsOfflineMode(prev => !prev);
  };

  return (
    <div className={`min-h-screen ${themeClass} bg-[#080305] text-[#e5e1e4] flex flex-col font-['Inter',sans-serif] selection:bg-red-600 selection:text-white transition-colors duration-300`}>
      {/* Top Bar */}
      <TopAppBar
        onOpenSettings={() => setActiveTab('settings')}
        onOpenProfile={() => setActiveTab('settings')}
        isOfflineMode={isOfflineMode}
        userAvatar={userAvatar}
        userName={userName}
      />

      {/* Main Active Tab View */}
      <main className="flex-1 w-full">
        {activeTab === 'home' && (
          <HomeView
            onNavigateTab={(tab) => setActiveTab(tab as NavTab)}
            onOpenPlaylistSelector={handleOpenPlaylistSelector}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            isOfflineMode={isOfflineMode}
            onToggleOfflineMode={handleToggleOfflineMode}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            isOfflineMode={isOfflineMode}
            onOpenPlaylistSelector={handleOpenPlaylistSelector}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            onNavigateTab={(tab) => setActiveTab(tab as NavTab)}
            onOpenImportModal={() => setIsImportModalOpen(true)}
          />
        )}

        {activeTab === 'playlists' && (
          <PlaylistsView
            onOpenCreatePlaylist={() => {
              setPlaylistTrackTarget(null);
              setIsPlaylistModalOpen(true);
            }}
            onOpenPlaylistSelector={handleOpenPlaylistSelector}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineView
            onNavigateSettings={() => setActiveTab('settings')}
            onOpenImportModal={() => setIsImportModalOpen(true)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            onBack={() => setActiveTab('home')}
            onThemeChange={(th) => setCurrentTheme(th)}
            onAvatarChange={(av) => setUserAvatar(av)}
          />
        )}
      </main>

      {/* Floating Mini Player (Fixed above bottom nav bar) */}
      <MiniPlayer
        playerState={playerState}
        onOpenFullPlayer={() => setIsNowPlayingOpen(true)}
        isFavorite={isCurrentFavorite}
        onToggleFavorite={handleToggleFavoriteCurrent}
      />

      {/* Bottom Navigation Bar */}
      {activeTab !== 'settings' && (
        <BottomNavBar
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab)}
        />
      )}

      {/* Full Screen "Now Playing" Modal */}
      <NowPlayingModal
        isOpen={isNowPlayingOpen}
        onClose={() => setIsNowPlayingOpen(false)}
        playerState={playerState}
        isFavorite={isCurrentFavorite}
        onToggleFavorite={handleToggleFavoriteCurrent}
        onOpenPlaylistSelector={handleOpenPlaylistSelector}
      />

      {/* Add To Playlist / Create Playlist Modal */}
      <PlaylistModal
        isOpen={isPlaylistModalOpen}
        onClose={() => {
          setIsPlaylistModalOpen(false);
          setPlaylistTrackTarget(null);
        }}
        trackToAdd={playlistTrackTarget}
      />

      {/* Import Audio Modal */}
      <ImportMusicModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
}
