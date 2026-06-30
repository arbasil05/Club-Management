import { api } from './api.js';

export const clubService = {
  getClubs: ({ page = 1, limit = 10, search = '', sort = '' } = {}) => {
    const query = new URLSearchParams({ page, limit, search, sort }).toString();
    return api.get(`/api/clubs?${query}`);
  },
  submitJoinRequest: (clubId) => api.post(`/api/clubs/${clubId}/request`),
  getMyJoinRequests: ({ page = 1, limit = 10 } = {}) => {
    const query = new URLSearchParams({ page, limit }).toString();
    return api.get(`/api/join-requests/me?${query}`);
  },
  cancelJoinRequest: (id) => api.delete(`/api/join-requests/${id}`),
  getClubJoinRequests: (clubId, { page = 1, limit = 10, status = 'pending' } = {}) => {
    const query = new URLSearchParams({ page, limit, status }).toString();
    return api.get(`/api/join-requests/club/${clubId}?${query}`);
  },
  approveJoinRequest: (id) => api.patch(`/api/join-requests/${id}/approve`),
  approveAllJoinRequests: (clubId) => api.patch(`/api/join-requests/club/${clubId}/approve-all`),
  rejectJoinRequest: (id) => api.patch(`/api/join-requests/${id}/reject`),
  getClubMembers: (clubId, { page = 1, limit = 10 } = {}) => {
    const query = new URLSearchParams({ page, limit }).toString();
    return api.get(`/api/clubs/${clubId}/members?${query}`);
  },
};
