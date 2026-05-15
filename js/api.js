console.log("API BASE URL:", API_BASE_URL);

const API_RETRY_CONFIG = {
  maxRetries: 2,
  retryDelayMs: 700,
};

function normalizeEndpoint(endpoint) {
  if (!endpoint) return '';
  return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiRequest(endpoint, method = 'GET', data = null, retryCount = API_RETRY_CONFIG.maxRetries) {
  const url = `${API_BASE_URL}${normalizeEndpoint(endpoint)}`;
  console.log('[apiRequest] URL:', url, 'method:', method, 'data:', data);

  const headers = {
    'Content-Type': 'application/json',
  };

  if (appState.isAuthenticated) {
    const token = localStorage.getItem(STORAGE_KEYS.token);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const options = {
    method,
    headers,
  };

  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    showLoadingSpinner(true);

    const response = await fetch(url, options);
    console.log('[apiRequest] status:', response.status, response.statusText);

    const rawText = await response.text();
    console.log('[apiRequest] raw response length:', rawText.length, 'body:', rawText);

    let result = {};
    if (rawText) {
      try {
        result = JSON.parse(rawText);
      } catch (jsonError) {
        console.warn('[apiRequest] Failed to parse JSON:', jsonError, 'rawText:', rawText);
        throw new Error(`Invalid JSON response from server (status ${response.status})`);
      }
    }

    if (!response.ok) {
      const errorMessage = result?.message || result?.error || response.statusText || `Request failed with status ${response.status}`;
      throw new Error(errorMessage);
    }

    return result;
  } catch (error) {
    const message = String(error.message || error);
    const isNetworkError = [
      'Failed to fetch',
      'NetworkError',
      'Network request failed',
      'The network connection was lost',
      'Failed to execute',
    ].some((fragment) => message.includes(fragment));

    console.error('[apiRequest] error:', message, error);

    if (isNetworkError && retryCount > 0) {
      const retryDelay = API_RETRY_CONFIG.retryDelayMs * (API_RETRY_CONFIG.maxRetries - retryCount + 1);
      console.warn(`[apiRequest] network error detected, retrying in ${retryDelay}ms (${retryCount} left)`);
      await delay(retryDelay);
      return apiRequest(endpoint, method, data, retryCount - 1);
    }

    const userMessage = isNetworkError
      ? 'Network error: unable to reach backend. Check your connection or wait for the server to wake up.'
      : message;

    showToast(userMessage, 'error');
    alert(userMessage);
    throw new Error(userMessage);
  } finally {
    showLoadingSpinner(false);
  }
}

// ================== AUTH APIs ==================
async function registerUser(name, email, password, confirmPassword) {
  try {
    const response = await apiRequest('/auth/register', 'POST', {
      name,
      email,
      password,
      confirmPassword,
    });

    if (response.success) {
      localStorage.setItem(STORAGE_KEYS.token, response.token);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(response.user));
      appState.isAuthenticated = true;
      appState.currentUser = response.user;
      showToast('Registered successfully!', 'success');
      return true;
    }
  } catch (error) {
    console.error('[registerUser] error:', error);
    return false;
  }
}

async function loginUser(email, password) {
  try {
    const response = await apiRequest('/auth/login', 'POST', {
      email,
      password,
    });

    if (response.success) {
      localStorage.setItem(STORAGE_KEYS.token, response.token);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(response.user));
      appState.isAuthenticated = true;
      appState.currentUser = response.user;
      showToast('Logged in successfully!', 'success');
      return true;
    }
  } catch (error) {
    console.error('[loginUser] error:', error);
    return false;
  }
}

// ================== SONG APIs ==================
async function getAllSongs(page = 1, search = '', genre = '') {
  try {
    let endpoint = `/songs/all?page=${page}&limit=20`;
    if (search) endpoint += `&search=${encodeURIComponent(search)}`;
    if (genre) endpoint += `&genre=${encodeURIComponent(genre)}`;

    const response = await apiRequest(endpoint);
    return response || { songs: [], totalPages: 0, currentPage: page };
  } catch (error) {
    console.error('[getAllSongs] error:', error);
    return { songs: [], totalPages: 0, currentPage: page };
  }
}

async function getTrendingSongs() {
  try {
    const response = await apiRequest('/songs/trending');
    return response.songs || response.data || [];
  } catch (error) {
    console.error('[getTrendingSongs] error:', error);
    return [];
  }
}

async function getRecommendedSongs() {
  try {
    const response = await apiRequest('/songs/recommended');
    return response.songs || response.data || [];
  } catch (error) {
    console.error('[getRecommendedSongs] error:', error);
    return [];
  }
}

async function uploadSong(formData) {
  try {
    showLoadingSpinner(true);
    const url = `${API_BASE_URL}/songs/upload`;
    const token = localStorage.getItem(STORAGE_KEYS.token);

    const options = {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    };

    const response = await fetch(url, options);
    const data = await response.json();

    if (response.ok) {
      showToast('Song uploaded successfully!', 'success');
      return data.song;
    } else {
      throw new Error(data.message || 'Upload failed');
    }
  } catch (error) {
    console.error('[uploadSong] error:', error);
    showToast('Failed to upload song', 'error');
    return null;
  } finally {
    showLoadingSpinner(false);
  }
}

async function deleteSong(id) {
  try {
    const response = await apiRequest(`/songs/${id}`, 'DELETE');
    if (response.success) {
      showToast('Song deleted successfully', 'success');
      return true;
    }
  } catch (error) {
    console.error('[deleteSong] error:', error);
    return false;
  }
}

// ================== FAVORITE APIs ==================
async function addFavorite(songId) {
  try {
    const response = await apiRequest('/favorites/add', 'POST', { songId });
    if (response.success) {
      showToast('Added to favorites', 'success');
      return true;
    }
  } catch (error) {
    console.error('[addFavorite] error:', error);
    return false;
  }
}

async function removeFavorite(songId) {
  try {
    const response = await apiRequest('/favorites/remove', 'POST', { songId });
    if (response.success) {
      showToast('Removed from favorites', 'success');
      return true;
    }
  } catch (error) {
    console.error('[removeFavorite] error:', error);
    return false;
  }
}

async function getUserFavorites() {
  try {
    const response = await apiRequest('/favorites/all');
    return response.favorites || response.data || [];
  } catch (error) {
    console.error('[getUserFavorites] error:', error);
    return [];
  }
}

async function isSongFavorited(songId) {
  try {
    const response = await apiRequest(`/favorites/check/${songId}`);
    return response.isFavorited || false;
  } catch (error) {
    console.error('[isSongFavorited] error:', error);
    return false;
  }
}

// ================== PLAYLIST APIs ==================
async function createPlaylistAPI(name, description = '') {
  try {
    const response = await apiRequest('/playlists/create', 'POST', {
      name,
      description,
    });

    if (response.success) {
      showToast('Playlist created successfully', 'success');
      return response.playlist;
    }
  } catch (error) {
    console.error('[createPlaylistAPI] error:', error);
    return null;
  }
}

async function getUserPlaylists() {
  try {
    const response = await apiRequest('/playlists/user');
    return response.playlists || response.data || [];
  } catch (error) {
    console.error('[getUserPlaylists] error:', error);
    return [];
  }
}

async function getPlaylistDetails(id) {
  try {
    const response = await apiRequest(`/playlists/${id}`);
    return response.playlist || response.data || null;
  } catch (error) {
    console.error('[getPlaylistDetails] error:', error);
    return null;
  }
}

async function deletePlaylist(id) {
  try {
    const response = await apiRequest(`/playlists/${id}`, 'DELETE');
    if (response.success) {
      showToast('Playlist deleted', 'success');
      return true;
    }
  } catch (error) {
    console.error('[deletePlaylist] error:', error);
    return false;
  }
}

// ================== RECENTLY PLAYED APIs ==================
async function addToRecentlyPlayed(songId) {
  try {
    await apiRequest('/recently-played/add', 'POST', { songId });
    return true;
  } catch (error) {
    console.error('[addToRecentlyPlayed] error:', error);
    return false;
  }
}

async function getRecentlyPlayed() {
  try {
    const response = await apiRequest('/recently-played/all');
    return response.recentlyPlayed || response.data || [];
  } catch (error) {
    console.error('[getRecentlyPlayed] error:', error);
    return [];
  }
}

async function clearRecentlyPlayedAPI() {
  try {
    const response = await apiRequest('/recently-played/clear', 'DELETE');
    if (response.success) {
      showToast('History cleared', 'success');
      return true;
    }
  } catch (error) {
    console.error('[clearRecentlyPlayedAPI] error:', error);
    return false;
  }
}

// ================== ADMIN APIs ==================
async function getAdminStats() {
  try {
    const response = await apiRequest('/admin/dashboard');
    return response.data || response;
  } catch (error) {
    console.error('[getAdminStats] error:', error);
    return {};
  }
}

async function getAllUsers() {
  try {
    const response = await apiRequest('/admin/users');
    return response.data || response.users || [];
  } catch (error) {
    console.error('[getAllUsers] error:', error);
    return [];
  }
}

async function deleteUser(id) {
  try {
    const response = await apiRequest(`/admin/users/${id}`, 'DELETE');
    if (response.success) {
      showToast('User deleted', 'success');
      return true;
    }
  } catch (error) {
    console.error('[deleteUser] error:', error);
    return false;
  }
}
