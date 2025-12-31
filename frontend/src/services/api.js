import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  search: (query) => api.get(`/auth/search?q=${query}`)
};

// Contacts endpoints
export const contactsAPI = {
  getAll: () => api.get('/contacts'),
  add: (contactUserId, nickname) => api.post('/contacts', { contactUserId, nickname }),
  update: (id, data) => api.patch(`/contacts/${id}`, data),
  remove: (id) => api.delete(`/contacts/${id}`)
};

// Calls endpoints
export const callsAPI = {
  getHistory: (limit = 50, offset = 0) => api.get(`/calls?limit=${limit}&offset=${offset}`),
  log: (data) => api.post('/calls', data),
  update: (id, data) => api.patch(`/calls/${id}`, data)
};

// ICE servers endpoint
export const iceAPI = {
  getServers: () => api.get('/ice-servers')
};

export default api;

