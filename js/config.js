// API Configuration
const REMOTE_API_URL = "https://music-backend-4o7y.onrender.com/api";
const LOCAL_API_URL = "http://localhost:5005/api";

const API_BASE_URL = (() => {
  const params = new URLSearchParams(window.location.search);
  const useLocalApi = params.get('useLocalApi') === 'true';

  // Default to the Render backend in production and Vercel environments.
  // Use ?useLocalApi=true locally only when you explicitly want the local backend.
  return useLocalApi ? LOCAL_API_URL : REMOTE_API_URL;
})();

console.log('[config] API_BASE_URL:', API_BASE_URL, 'hostname:', window.location.hostname);

// Local Storage Keys
const STORAGE_KEYS = {
  token: 'music_token',
  user: 'music_user',
  currentSong: 'current_song',
  playlist: 'current_playlist',
  settings: 'music_settings',
};

// App State
const appState = {
  isAuthenticated: false,
  currentUser: null,
  currentSong: null,
  isPlaying: false,
  currentPlaylist: [],
  currentIndex: 0,
  isShuffle: false,
  repeatMode: 0, // 0: no repeat, 1: repeat all, 2: repeat one
  volume: 70,
  allSongs: [],
  userPlaylists: [],
  userFavorites: [],
  recentlyPlayed: [],
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
});

function initializeApp() {
  // Check if user is logged in
  const token = localStorage.getItem(STORAGE_KEYS.token);
  if (token) {
    appState.isAuthenticated = true;
    appState.currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.user));
    showMainApp();
  } else {
    showAuthSection();
  }
}

window.API_BASE_URL = API_BASE_URL;
