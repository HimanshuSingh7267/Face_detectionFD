import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'facevision_token';
export const REFRESH_TOKEN_STORAGE_KEY = 'facevision_refresh_token';

const backendBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api';

export const api = axios.create({
  baseURL: backendBaseUrl,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let activeRefreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const originalRequest = error?.config;
    const url = originalRequest?.url || '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/face-login') ||
      url.includes('/auth/refresh');

    if (status === 401 && !isAuthEndpoint && !originalRequest?._retry) {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      if (refreshToken) {
        originalRequest._retry = true;
        try {
          if (!activeRefreshPromise) {
            activeRefreshPromise = axios
              .post(`${backendBaseUrl}/v1/auth/refresh`, { refreshToken })
              .finally(() => {
                activeRefreshPromise = null;
              });
          }
          const { data } = await activeRefreshPromise;
          const nextAccess = data?.data?.token;
          const nextRefresh = data?.data?.refreshToken;
          if (nextAccess) {
            localStorage.setItem(TOKEN_STORAGE_KEY, nextAccess);
            if (nextRefresh) {
              localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, nextRefresh);
            }
            originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
            return api(originalRequest);
          }
        } catch {
          // Fall through to unauthorized cleanup
        }
      }

      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('facevision:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export async function checkBackendHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function checkAiServiceHealth() {
  const { data } = await api.get('/health/ai');
  return data;
}

export default api;
