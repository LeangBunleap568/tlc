export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
export const USE_MOCK_API = !API_BASE_URL;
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
export async function apiRequest(path, { method = 'GET', body, headers } = {}) {
  if (USE_MOCK_API) {
    throw new Error('No backend configured yet. Set VITE_API_BASE_URL in .env to connect one.');
  }
  const res = await fetch(API_BASE_URL + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.status === 204 ? null : res.json();
}
