// Music Player Logic

// Create audio element
const audioElement = new Audio();
audioElement.crossOrigin = 'anonymous';

// Player Event Listeners
audioElement.addEventListener('timeupdate', updateProgress);
audioElement.addEventListener('ended', handleSongEnd);
audioElement.addEventListener('loadedmetadata', updateDuration);
audioElement.addEventListener('error', () => {
  showToast('Error loading audio file', 'error');
  nextSong();
});

// Volume slider
document.getElementById('volumeSlider').addEventListener('input', (e) => {
  appState.volume = e.target.value;
  audioElement.volume = appState.volume / 100;
});

// Progress slider
document.getElementById('progressSlider').addEventListener('input', (e) => {
  const percentage = e.target.value;
  audioElement.currentTime = (percentage / 100) * audioElement.duration;
});

// Play/Pause
function togglePlayPause() {
  if (!appState.currentSong) {
    showToast('No song selected', 'warning');
    return;
  }

  if (audioElement.paused) {
    audioElement.play().catch((error) => {
      showToast('Error playing song: ' + error.message, 'error');
    });
    appState.isPlaying = true;
  } else {
    audioElement.pause();
    appState.isPlaying = false;
  }

  updatePlayerUI();
}

// Next Song
function nextSong() {
  if (appState.currentPlaylist.length === 0) return;

  if (appState.isShuffle) {
    appState.currentIndex = Math.floor(Math.random() * appState.currentPlaylist.length);
  } else {
    appState.currentIndex = (appState.currentIndex + 1) % appState.currentPlaylist.length;
  }

  playSong(appState.currentPlaylist[appState.currentIndex]);
}

// Previous Song
function previousSong() {
  if (appState.currentPlaylist.length === 0) return;

  appState.currentIndex = appState.currentIndex === 0 ? appState.currentPlaylist.length - 1 : appState.currentIndex - 1;
  playSong(appState.currentPlaylist[appState.currentIndex]);
}

// Toggle Shuffle
function toggleShuffle() {
  appState.isShuffle = !appState.isShuffle;
  document.getElementById('shuffleBtn').style.opacity = appState.isShuffle ? '1' : '0.5';
  showToast(appState.isShuffle ? 'Shuffle ON' : 'Shuffle OFF', 'info');
}

// Toggle Repeat
function toggleRepeat() {
  appState.repeatMode = (appState.repeatMode + 1) % 3;
  const repeatBtn = document.getElementById('repeatBtn');

  if (appState.repeatMode === 0) {
    repeatBtn.style.opacity = '0.5';
    showToast('Repeat OFF', 'info');
  } else if (appState.repeatMode === 1) {
    repeatBtn.style.opacity = '1';
    showToast('Repeat ALL', 'info');
  } else {
    repeatBtn.style.opacity = '1';
    showToast('Repeat ONE', 'info');
  }
}

// Play Song
async function playSong(song) {
  if (!song || !song._id) {
    showToast('Invalid song', 'error');
    return;
  }

  appState.currentSong = song;

  // Update UI
  document.getElementById('playerTitle').textContent = song.title;
  document.getElementById('playerArtist').textContent = song.artist;
  document.getElementById('playerAlbumArt').src = song.coverArt;

  // Set audio source
  audioElement.src = `${API_BASE_URL}/songs/stream/${song._id}`;

  // Play
  try {
    await audioElement.play();
    appState.isPlaying = true;
  } catch (error) {
    showToast('Error playing song', 'error');
    return;
  }

  // Add to recently played
  await addToRecentlyPlayed(song._id);

  updatePlayerUI();
}

// Update Progress Bar
function updateProgress() {
  const percentage = (audioElement.currentTime / audioElement.duration) * 100;
  document.getElementById('progressBar').style.width = percentage + '%';
  document.getElementById('progressSlider').value = percentage;

  // Update current time
  document.getElementById('currentTime').textContent = formatTime(audioElement.currentTime);
}

// Update Duration
function updateDuration() {
  document.getElementById('duration').textContent = formatTime(audioElement.duration);
}

// Format Time
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';

  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs < 10 ? '0' : ''}${secs}`;
}

// Handle Song End
function handleSongEnd() {
  if (appState.repeatMode === 2) {
    // Repeat one
    audioElement.currentTime = 0;
    audioElement.play();
  } else if (appState.repeatMode === 1 || appState.currentIndex < appState.currentPlaylist.length - 1) {
    // Repeat all or next song
    nextSong();
  } else {
    appState.isPlaying = false;
    updatePlayerUI();
  }
}

// Update Player UI
function updatePlayerUI() {
  const playBtn = document.getElementById('playBtn');
  if (appState.isPlaying) {
    playBtn.innerHTML = '<i class="icon-pause"></i>';
  } else {
    playBtn.innerHTML = '<i class="icon-play"></i>';
  }
}

// Toggle Favorite Current Song
async function toggleFavoriteCurrent() {
  if (!appState.currentSong) return;

  const isFavorited = await isSongFavorited(appState.currentSong._id);

  if (isFavorited) {
    await removeFavorite(appState.currentSong._id);
  } else {
    await addFavorite(appState.currentSong._id);
  }

  updateFavoriteBtnUI();
}

async function updateFavoriteBtnUI() {
  if (!appState.currentSong) return;

  const isFavorited = await isSongFavorited(appState.currentSong._id);
  const favoriteBtn = document.getElementById('favoriteBtn');

  if (isFavorited) {
    favoriteBtn.style.color = '#e74c3c';
  } else {
    favoriteBtn.style.color = 'var(--text-secondary)';
  }
}

// Add to Queue
function addToQueue(song) {
  if (!appState.currentPlaylist.find((s) => s._id === song._id)) {
    appState.currentPlaylist.push(song);
    document.getElementById('queueCount').textContent = appState.currentPlaylist.length;
    showToast('Added to queue', 'info');
  } else {
    showToast('Already in queue', 'warning');
  }
}

// Load Playlist as Queue
function loadPlaylistAsQueue(songs) {
  appState.currentPlaylist = songs;
  appState.currentIndex = 0;
  document.getElementById('queueCount').textContent = songs.length;

  if (songs.length > 0) {
    playSong(songs[0]);
  }
}
