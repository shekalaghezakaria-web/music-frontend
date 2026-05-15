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
