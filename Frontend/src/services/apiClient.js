export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export const USE_MOCK_API = !API_BASE_URL;

const TOKEN_KEY = 'tlc-token';

export const storage = {
  read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  write(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      return false;
    }

    return true;
  },
  readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  },
  writeJson(key, value) {
    return storage.write(key, JSON.stringify(value));
  },
};

export const getToken = () => storage.read(TOKEN_KEY) || '';

export const setToken = (token) => storage.write(TOKEN_KEY, token);

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch (e) {
    return false;
  }

  return true;
}

export async function apiRequest(path, { method = 'GET', body, headers } = {}) {
  if (USE_MOCK_API) {
    throw new Error('No backend configured yet. Set VITE_API_BASE_URL in .env to connect one.');
  }

  const token = getToken();
  const res = await fetch(API_BASE_URL + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const error = new Error((data && data.message) || `Request failed: ${res.status}`);
    error.status = res.status;
    throw error;
  }

  return data;
}

// Sends files (FormData). The browser sets the Content-Type with its boundary itself.
export async function apiUpload(path, formData) {
  if (USE_MOCK_API) {
    throw new Error('No backend configured yet. Set VITE_API_BASE_URL in .env to connect one.');
  }

  const token = getToken();
  const res = await fetch(API_BASE_URL + path, {
    method: 'POST',
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    body: formData,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const error = new Error((data && data.message) || `Upload failed: ${res.status}`);
    error.status = res.status;
    throw error;
  }

  return data;
}
