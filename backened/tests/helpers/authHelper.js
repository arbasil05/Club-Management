import request from 'supertest';
import Club from '../../models/Club.js';
import Student from '../../models/Student.js';

export const registerStudent = async (app, studentData) => {
  return request(app)
    .post('/api/auth/register')
    .send(studentData);
};

export const loginStudent = async (app, reg_no, password) => {
  return request(app)
    .post('/api/auth/login')
    .send({ reg_no, password });
};

export const getAuthCookie = async (app, reg_no, password) => {
  const res = await loginStudent(app, reg_no, password);
  return res.headers['set-cookie'];
};

export const createClubInDb = async (clubData) => {
  return Club.create(clubData);
};

export const createEvent = async (app, eventData, cookie) => {
  return request(app)
    .post('/api/events')
    .set('Cookie', cookie)
    .send(eventData);
};

export const registerForEvent = async (app, eventId, cookie) => {
  return request(app)
    .post(`/api/events/${eventId}/register`)
    .set('Cookie', cookie);
};

export const submitOtp = async (app, eventId, otp, cookie) => {
  return request(app)
    .post(`/api/events/${eventId}/attendance`)
    .set('Cookie', cookie)
    .send({ otp });
};
