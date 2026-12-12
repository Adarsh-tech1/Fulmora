import axios from 'axios';

let accessToken = null;
let refreshPromise;
export const setAccessToken = (token) => { accessToken = token; };
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});
export function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = api.post('/auth/refresh')
      .then(({ data }) => {
        accessToken = data.data.accessToken;
        return accessToken;
      })
      .finally(() => { refreshPromise = undefined; });
  }
  return refreshPromise;
}
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});
api.interceptors.response.use((response) => response, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && original && !original._retried && !original.url?.includes('/auth/')) {
    original._retried = true;
    try {
      original.headers.Authorization = `Bearer ${await refreshAccessToken()}`;
      return api(original);
    } catch { accessToken = null; }
  }
  return Promise.reject(error);
});
export function getApiError(error) {
  if (!error.response) return 'Cannot reach the FULMORA server. Check that the backend is running.';
  return error.response.data?.error?.message || 'Something went wrong.';
}
