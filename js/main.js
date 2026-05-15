// Main App Logic

// Auth Functions
function register() {
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;
  const confirmPassword = document.getElementById('registerConfirmPassword').value;

  if (!name || !email || !password || !confirmPassword) {
    showToast('Please fill all fields', 'warning');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'warning');
    return;
  }

  if (password !== confirmPassword) {
    showToast('Passwords do not match', 'warning');
    return;
  }

  registerUser(name, email, password, confirmPassword).then((success) => {
    if (success) {
      showMainApp();
      showSection('home');
    }
  });
}

function login() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    showToast('Please fill all fields', 'warning');
    return;
  }

  loginUser(email, password).then((success) => {
    if (success) {
      showMainApp();
      showSection('home');
    }
  });
}

function logout() {
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.user);
  appState.isAuthenticated = false;
  appState.currentUser = null;
  audioElement.pause();
  appState.isPlaying = false;

  // Reset forms
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPassword').value = '';
  document.getElementById('registerName').value = '';
  document.getElementById('registerEmail').value = '';
  document.getElementById('registerPassword').value = '';
  document.getElementById('registerConfirmPassword').value = '';

  showAuthSection();
  showToast('You have been logged out', 'info');
}

// Playlist Functions
async function handleCreatePlaylist(e) {
  e.preventDefault();

  const name = document.getElementById('playlistName').value.trim();
  const description = document.getElementById('playlistDescription').value.trim();

  if (!name) {
    showToast('Please enter playlist name', 'warning');
    return;
  }

  const playlist = await createPlaylistAPI(name, description);

  if (playlist) {
    document.getElementById('playlistName').value = '';
    document.getElementById('playlistDescription').value = '';
    closeModal('createPlaylistModal');
    loadPlaylists();
  }
}

// Upload Functions
async function handleUploadSong(e) {
  e.preventDefault();

  const title = document.getElementById('songTitle').value.trim();
  const artist = document.getElementById('songArtist').value.trim();
  const album = document.getElementById('songAlbum').value.trim();
  const genre = document.getElementById('songGenre').value;
  const file = document.getElementById('songFile').files[0];

  if (!title || !artist || !file) {
    showToast('Please fill required fields', 'warning');
    return;
  }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('artist', artist);
  formData.append('album', album);
  formData.append('genre', genre);
  formData.append('duration', Math.ceil(file.size / 100000)); // Estimate
  formData.append('file', file);

  const song = await uploadSong(formData);

  if (song) {
    document.getElementById('uploadForm').reset();
    showToast('Song uploaded successfully!', 'success');
  }
}

// Recently Played
async function clearRecentlyPlayed() {
  if (confirm('Clear all recently played history?')) {
    await clearRecentlyPlayedAPI();
    loadRecentlyPlayed();
  }
}

// Delete Functions
async function handleDeleteSong(id) {
  if (confirm('Delete this song?')) {
    if (await deleteSong(id)) {
      loadSongs();
    }
  }
}

async function handleDeletePlaylist(id) {
  if (confirm('Delete this playlist?')) {
    if (await deletePlaylist(id)) {
      loadPlaylists();
    }
  }
}

async function handleDeleteUser(id) {
  if (confirm('Delete this user?')) {
    if (await deleteUser(id)) {
      loadAdminDashboard();
    }
  }
}

// Keyboard Shortcuts
document.addEventListener('DOMContentLoaded', () => {
  // Attach form submit events
  const uploadForm = document.getElementById('uploadForm');
  if (uploadForm) {
    uploadForm.addEventListener('submit', handleUploadSong);
  }

  const playlistForm = document.getElementById('createPlaylistForm');
  if (playlistForm) {
    playlistForm.addEventListener('submit', handleCreatePlaylist);
  }

  // Set initial volume
  audioElement.volume = appState.volume / 100;

  // Update player UI
  updatePlayerUI();

  // Set admin button visibility
  if (appState.currentUser?.role === 'admin') {
    document.getElementById('adminBtn').style.display = 'block';
  }
});

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlayPause();
  } else if (e.code === 'ArrowRight') {
    nextSong();
  } else if (e.code === 'ArrowLeft') {
    previousSong();
  }
});

// Service Worker for offline support (optional)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {
    // Service worker not available
  });
}

// Page Visibility API - Pause on tab switch
document.addEventListener('visibilitychange', () => {
  if (document.hidden && appState.isPlaying) {
    audioElement.pause();
  }
});
