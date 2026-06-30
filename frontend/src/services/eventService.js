import { api } from './api.js';

export const eventService = {
  getEvents: ({ page = 1, limit = 10, search = '', status = '', type = '', sort = '' } = {}) => {
    const params = { page, limit, search };
    if (status) params.status = status;
    if (type) params.type = type;
    if (sort) params.sort = sort;
    const query = new URLSearchParams(params).toString();
    return api.get(`/api/events?${query}`);
  },
  getEventById: (id) => api.get(`/api/events/${id}`),
  getEventDashboard: (id) => api.get(`/api/events/${id}/dashboard`),
  createEvent: (eventData) => api.post('/api/events', eventData),
  updateEvent: (id, eventData) => api.patch(`/api/events/${id}`, eventData),
  deleteEvent: (id) => api.delete(`/api/events/${id}`),
  registerForEvent: (eventId) => api.post(`/api/events/${eventId}/register`),
  cancelRegistration: (eventId) => api.delete(`/api/events/${eventId}/register`),
  getMyRegistrations: ({ page = 1, limit = 10 } = {}) => {
    const query = new URLSearchParams({ page, limit }).toString();
    return api.get(`/api/events/my-registrations?${query}`);
  },
  getParticipants: (eventId, { page = 1, limit = 10 } = {}) => {
    const query = new URLSearchParams({ page, limit }).toString();
    return api.get(`/api/events/${eventId}/registrations?${query}`);
  },
};
