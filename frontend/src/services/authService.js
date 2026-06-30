import { api } from './api.js';

export const authService = {
  register: (studentData) => api.post('/api/auth/register', studentData),
  login: (reg_no, password) => api.post('/api/auth/login', { reg_no, password }),
  logout: () => api.post('/api/auth/logout'),
  me: () => api.get('/api/auth/me'),
};
