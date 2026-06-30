import { api } from './api.js';

export const notificationService = {
  createNotification: (notificationData) => api.post('/api/notifications', notificationData),
  getNotifications: ({ page = 1, limit = 10, search = '', read = '', sort = '' } = {}) => {
    const params = { page, limit, search };
    if (read !== '') params.read = read;
    if (sort) params.sort = sort;
    const query = new URLSearchParams(params).toString();
    return api.get(`/api/notifications?${query}`);
  },
  readNotification: (id) => api.post(`/api/notifications/${id}/read`),
  getUnreadCount: () => api.get('/api/notifications/unread-count'),
};
