import { api } from './api.js';

export const dashboardService = {
  getStudentDashboard: () => api.get('/api/dashboard/student'),
  getHeadDashboard: () => api.get('/api/dashboard/head'),
};
