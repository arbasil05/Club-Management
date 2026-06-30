import { api } from './api.js';

export const attendanceService = {
  startAttendance: (eventId) => api.post(`/api/events/${eventId}/attendance/start`),
  closeAttendance: (eventId) => api.post(`/api/events/${eventId}/attendance/close`),
  submitOtp: (eventId, otp) => api.post(`/api/events/${eventId}/attendance`, { otp }),
  getPendingAttendance: (eventId, { page = 1, limit = 10 } = {}) => {
    const query = new URLSearchParams({ page, limit }).toString();
    return api.get(`/api/events/${eventId}/attendance/pending?${query}`);
  },
  approveAttendance: (id) => api.patch(`/api/attendance/${id}/approve`),
  rejectAttendance: (id) => api.patch(`/api/attendance/${id}/reject`),
  getMyAttendanceStatus: (eventId) => api.get(`/api/events/${eventId}/my-attendance`),
  getMyAttendanceRecords: ({ page = 1, limit = 50 } = {}) => {
    const query = new URLSearchParams({ page, limit }).toString();
    return api.get(`/api/attendance/my-records?${query}`);
  },
};
