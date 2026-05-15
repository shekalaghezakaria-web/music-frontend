// UI Functions

// Show Section
function showSection(sectionId) {
  // Hide all sections
  document.querySelectorAll('.section').forEach((section) => {
    section.classList.remove('active');
  });

  // Show selected section
  const sectionElement = document.getElementById(`${sectionId}-section`);
  if (sectionElement) {
    sectionElement.classList.add('active');
  }

  // Update sidebar active link
  document.querySelectorAll('.sidebar-menu a').forEach((link) => {
    link.classList.remove('active');
  });

  // Load section data
  switch (sectionId) {
    case 'home':
      loadHome();
      break;
    case 'songs':
      loadSongs();
      break;
    case 'playlists':
      loadPlaylists();
      break;
    case 'favorites':
      loadFavorites();
      break;
    case 'recently-played':
      loadRecentlyPlayed();
      break;
    case 'trending':
      loadTrending();
      break;
    case 'recommended':
      loadRecommended();
      break;
    case 'profile':
      loadProfile();
      break;
    case 'admin':
      loadAdminDashboard();
      break;
  }
}

// Show/Hide Auth Section
function showAuthSection() {
  document.getElementById('auth-section').classList.add('active');
  document.querySelectorAll('.section').forEach((s) => {
    if (s.id !== 'auth-section') s.classList.remove('active');
  });
  document.querySelector('.navbar').style.display = 'none';
  document.querySelector('.sidebar').style.display = 'none';
  document.querySelector('.music-player').style.display = 'none';
}

function showMainApp() {
  document.getElementById('auth-section').classList.remove('active');
  document.querySelector('.navbar').style.display = 'flex';
  document.querySelector('.sidebar').style.display = 'block';
  document.querySelector('.music-player').style.display = 'block';
  updateUserUI();
  loadHome();
}

// Toggle Auth Form
function toggleAuthForm() {
  document.getElementById('login-form').classList.toggle('active');
  document.getElementById('register-form').classList.toggle('active');
}

// Load Home
async function loadHome() {
  const trendingGrid = document.getElementById('trendingGrid');
  const recommendedGrid = document.getElementById('recommendedGrid');

  trendingGrid.innerHTML = '<p>Loading...</p>';
  recommendedGrid.innerHTML = '<p>Loading...</p>';

  const trending = await getTrendingSongs();
  const recommended = await getRecommendedSongs();

  trendingGrid.innerHTML = '';
  recommendedGrid.innerHTML = '';

  trending.forEach((song) => {
    trendingGrid.appendChild(createSongCard(song));
  });

  recommended.forEach((song) => {
    recommendedGrid.appendChild(createSongCard(song));
  });
}

// Load Songs
async function loadSongs(page = 1) {
  const songsGrid = document.getElementById('songsGrid');
  const pagination = document.getElementById('songsPagination');

  songsGrid.innerHTML = '<p>Loading...</p>';

  const search = document.getElementById('songSearch')?.value || '';
  const genre = document.getElementById('genreFilter')?.value || '';

  const data = await getAllSongs(page, search, genre);

  songsGrid.innerHTML = '';

  if (data && data.songs) {
    data.songs.forEach((song) => {
      songsGrid.appendChild(createSongCard(song));
    });
  }

  // Pagination
  pagination.innerHTML = '';
  if (data && data.totalPages) {
    for (let i = 1; i <= data.totalPages; i++) {
      const btn = document.createElement('button');
      btn.textContent = i;
      if (i === parseInt(data.currentPage)) btn.classList.add('active');
      btn.onclick = () => loadSongs(i);
      pagination.appendChild(btn);
    }
  }
}

// Load Playlists
async function loadPlaylists() {
  const playlistsGrid = document.getElementById('playlistsGrid');

  playlistsGrid.innerHTML = '<p>Loading...</p>';

  const playlists = await getUserPlaylists();

  playlistsGrid.innerHTML = '';

  playlists.forEach((playlist) => {
    playlistsGrid.appendChild(createPlaylistCard(playlist));
  });
}

// Load Favorites
async function loadFavorites() {
  const favoritesList = document.getElementById('favoritesList');

  favoritesList.innerHTML = '<p>Loading...</p>';

  const favorites = await getUserFavorites();

  favoritesList.innerHTML = '';

  if (favorites.length === 0) {
    favoritesList.innerHTML = '<p>No favorites yet</p>';
    return;
  }

  favorites.forEach((fav) => {
    if (fav.song) {
      favoritesList.appendChild(createSongItem(fav.song));
    }
  });
}

// Load Recently Played
async function loadRecentlyPlayed() {
  const recentlyPlayedList = document.getElementById('recentlyPlayedList');

  recentlyPlayedList.innerHTML = '<p>Loading...</p>';

  const recently = await getRecentlyPlayed();

  recentlyPlayedList.innerHTML = '';

  if (recently.length === 0) {
    recentlyPlayedList.innerHTML = '<p>No recently played songs</p>';
    return;
  }

  recently.forEach((item) => {
    if (item.song) {
      recentlyPlayedList.appendChild(createSongItem(item.song));
    }
  });
}

// Load Trending
async function loadTrending() {
  const trendingList = document.getElementById('trendingList');

  trendingList.innerHTML = '<p>Loading...</p>';

  const trending = await getTrendingSongs();

  trendingList.innerHTML = '';

  trending.forEach((song) => {
    trendingList.appendChild(createSongItem(song));
  });
}

// Load Recommended
async function loadRecommended() {
  const recommendedList = document.getElementById('recommendedList');

  recommendedList.innerHTML = '<p>Loading...</p>';

  const recommended = await getRecommendedSongs();

  recommendedList.innerHTML = '';

  recommended.forEach((song) => {
    recommendedList.appendChild(createSongItem(song));
  });
}

// Load Profile
async function loadProfile() {
  const user = await getCurrentUser();

  if (user) {
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profileAvatar').src = user.avatar;
  }
}

// Load Admin Dashboard
async function loadAdminDashboard() {
  if (appState.currentUser?.role !== 'admin') {
    showToast('Admin access required', 'error');
    showSection('home');
    return;
  }

  const stats = await getDashboardStats();

  if (stats) {
    document.getElementById('totalUsers').textContent = stats.totalUsers;
    document.getElementById('totalSongs').textContent = stats.totalSongs;
    document.getElementById('adminUsers').textContent = stats.adminUsers;

    // Recent songs
    const songsList = document.getElementById('adminSongsList');
    songsList.innerHTML = '';
    stats.recentSongs?.forEach((song) => {
      songsList.appendChild(createSongItem(song));
    });
  }

  // Load users
  const usersData = await getAllUsers();
  const usersList = document.getElementById('adminUsersList');
  usersList.innerHTML = '';

  if (usersData?.users) {
    usersData.users.forEach((user) => {
      const userItem = document.createElement('div');
      userItem.className = 'song-item';
      userItem.innerHTML = `
        <div class="song-item-info">
          <div class="song-item-title">${user.name}</div>
          <div class="song-item-artist">${user.email}</div>
        </div>
        <div class="song-item-actions">
          <button onclick="deleteUser('${user._id}')" class="card-btn">Delete</button>
        </div>
      `;
      usersList.appendChild(userItem);
    });
  }
}

// Create Song Card
function createSongCard(song) {
  const card = document.createElement('div');
  card.className = 'song-card';
  card.innerHTML = `
    <img src="${song.coverArt}" alt="${song.title}" class="card-image">
    <div class="card-title">${song.title}</div>
    <div class="card-subtitle">${song.artist}</div>
    <div class="card-actions">
      <button onclick="playSong(${JSON.stringify(song).replace(/"/g, '&quot;')})" class="card-btn">Play</button>
      <button onclick="addToQueue(${JSON.stringify(song).replace(/"/g, '&quot;')})" class="card-btn">Queue</button>
    </div>
  `;
  return card;
}

// Create Song Item
function createSongItem(song) {
  const item = document.createElement('div');
  item.className = 'song-item';
  item.innerHTML = `
    <img src="${song.coverArt}" alt="${song.title}" class="song-item-image">
    <div class="song-item-info">
      <div class="song-item-title">${song.title}</div>
      <div class="song-item-artist">${song.artist}</div>
    </div>
    <div class="song-item-duration">${formatTime(song.duration)}</div>
    <div class="song-item-actions">
      <button onclick="playSong(${JSON.stringify(song).replace(/"/g, '&quot;')})" class="card-btn">Play</button>
      <button onclick="addFavorite('${song._id}')" class="card-btn">♥</button>
    </div>
  `;
  return item;
}

// Create Playlist Card
function createPlaylistCard(playlist) {
  const card = document.createElement('div');
  card.className = 'playlist-card';
  card.innerHTML = `
    <img src="${playlist.coverArt}" alt="${playlist.name}" class="card-image">
    <div class="card-title">${playlist.name}</div>
    <div class="card-subtitle">${playlist.songs.length} songs</div>
    <div class="card-actions">
      <button onclick="openPlaylist('${playlist._id}')" class="card-btn">Open</button>
      <button onclick="deletePlaylist('${playlist._id}')" class="card-btn">Delete</button>
    </div>
  `;
  return card;
}

// Update User UI
function updateUserUI() {
  if (appState.currentUser) {
    document.getElementById('userAvatar').src = appState.currentUser.avatar;
    document.getElementById('profileAvatar').src = appState.currentUser.avatar;
    document.getElementById('profileName').textContent = appState.currentUser.name;
    document.getElementById('profileEmail').textContent = appState.currentUser.email;

    // Show admin button if user is admin
    if (appState.currentUser.role === 'admin') {
      document.getElementById('adminBtn').style.display = 'block';
    }
  }
}

// Toast Notifications
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-message">${message}</div>
    <button class="toast-close" onclick="this.parentElement.remove()">×</button>
  `;

  document.getElementById('toastContainer').appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 5000);
}

// Loading Spinner
function showLoadingSpinner(show) {
  const spinner = document.getElementById('loadingSpinner');
  if (show) {
    spinner.classList.add('active');
  } else {
    spinner.classList.remove('active');
  }
}

// Modal Functions
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.add('active');
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.remove('active');
}

function openCreatePlaylistModal() {
  openModal('createPlaylistModal');
}

async function openPlaylist(playlistId) {
  const playlist = await getPlaylist(playlistId);

  if (playlist) {
    document.getElementById('playlistModalTitle').textContent = playlist.name;
    const songsList = document.getElementById('playlistModalSongs');
    songsList.innerHTML = '';

    playlist.songs.forEach((song) => {
      songsList.appendChild(createSongItem(song));
    });

    openModal('playlistModal');
  }
}

// Close modal on background click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('active');
  }
});

// Search
document.getElementById('songSearch')?.addEventListener('input', () => {
  loadSongs(1);
});

document.getElementById('genreFilter')?.addEventListener('change', () => {
  loadSongs(1);
});

document.getElementById('searchInput')?.addEventListener('input', async (e) => {
  const search = e.target.value;
  if (search.length > 2) {
    const data = await getAllSongs(1, search);
    // Show dropdown with results
  }
});
