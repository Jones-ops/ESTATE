import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

function clearStaleAuth() {
  accessToken = null;
  localStorage.removeItem('admin_user');
  localStorage.removeItem('admin_token');
  localStorage.removeItem('tenant_user');
  localStorage.removeItem('tenant_token');
}

function updateStoredToken(newToken) {
  if (localStorage.getItem('tenant_token')) {
    localStorage.setItem('tenant_token', newToken);
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      try {
        const { data } = await axios.post('/api/auth/refresh', {}, { withCredentials: true });
        accessToken = data.accessToken;
        updateStoredToken(data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch {
        clearStaleAuth();
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }
    if (error.response?.status === 401 && error.response?.data?.error === 'Account deactivated') {
      clearStaleAuth();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
