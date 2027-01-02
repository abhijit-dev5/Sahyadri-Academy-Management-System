import axios from 'axios';

// Base URL of the backend API.
// - During development (npm run dev) it talks to the local Express server.
// - In production build mode it uses the same origin the app is served from.
export const API_BASE_URL = "https://sahyadri-academy-management-system-9a0w.onrender.com"
  // import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lda_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('lda_token');
      localStorage.removeItem('lda_admin');
      if (!window.location.hash.includes('#/login')) {
        window.location.hash = '#/login';
        window.location.reload();
      }
    }
    return Promise.reject(err);
  }
);

export default api;
