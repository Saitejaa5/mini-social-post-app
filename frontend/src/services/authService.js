import { api } from './api.js';

export const authService = {
  signup: (username, email, password) =>
    api.post('/auth/signup', { username, email, password }),

  login: (email, password) => api.post('/auth/login', { email, password }),

  me: () => api.get('/auth/me'),
};
