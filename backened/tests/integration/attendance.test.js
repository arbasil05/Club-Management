import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Club from '../../models/Club.js';
import Student from '../../models/Student.js';
import Event from '../../models/Event.js';
import EventRegistration from '../../models/EventRegistration.js';
import EventAttendance from '../../models/EventAttendance.js';
import { connectTestDb, closeTestDb, clearTestDb } from '../setup.js';
import { mockStudents, mockClubs } from '../helpers/testData.js';
import { registerStudent, getAuthCookie, createClubInDb, createEvent, registerForEvent } from '../helpers/authHelper.js';

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('OTP Attendance Integration Tests', () => {
  test('Complete Flow: Start attendance, submit OTP, approve request, award credits', async () => {
    const club = await createClubInDb(mockClubs.coding);

    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    await registerStudent(app, mockStudents.firstYear1);
    const studentCookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    const studentInDb = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no });
    studentInDb.club = club._id;
    await studentInDb.save();

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const eventRes = await createEvent(app, {
      event_name: 'Attendance Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      credits: 15,
      start_time: '10:00 AM',
      end_time: '11:59 PM'
    }, headCookie);

    const eventId = eventRes.body.data._id;

    await registerForEvent(app, eventId, studentCookie);

    const startRes = await request(app)
      .post(`/api/events/${eventId}/attendance/start`)
      .set('Cookie', headCookie);

    expect(startRes.status).toBe(200);
    expect(startRes.body.data).toHaveProperty('otp');

    const otp = startRes.body.data.otp;

    const submitRes = await request(app)
      .post(`/api/events/${eventId}/attendance`)
      .set('Cookie', studentCookie)
      .send({ otp });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.success).toBe(true);

    const attendanceInDb = await EventAttendance.findOne({ event: eventId, student: studentInDb._id });
    expect(attendanceInDb).toBeTruthy();
    expect(attendanceInDb.status).toBe('pending');

    const pendingRes = await request(app)
      .get(`/api/events/${eventId}/attendance/pending`)
      .set('Cookie', headCookie);

    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data).toHaveLength(1);

    const approveRes = await request(app)
      .patch(`/api/attendance/${attendanceInDb._id}/approve`)
      .set('Cookie', headCookie);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('approved');
    expect(approveRes.body.data.creditsEarned).toBe(15);

    const approvedRecord = await EventAttendance.findById(attendanceInDb._id);
    expect(approvedRecord.status).toBe('approved');
    expect(approvedRecord.creditsEarned).toBe(15);
  });

  test('Validations: wrong OTP, student not registered', async () => {
    const club = await createClubInDb(mockClubs.coding);

    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    await registerStudent(app, mockStudents.firstYear1);
    const studentCookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    const studentInDb = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no });
    studentInDb.club = club._id;
    await studentInDb.save();

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const eventRes = await createEvent(app, {
      event_name: 'Gated Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '10:00 AM',
      end_time: '11:59 PM'
    }, headCookie);

    const eventId = eventRes.body.data._id;

    const startRes = await request(app).post(`/api/events/${eventId}/attendance/start`).set('Cookie', headCookie);
    const otp = startRes.body.data.otp;

    const nonRegRes = await request(app)
      .post(`/api/events/${eventId}/attendance`)
      .set('Cookie', studentCookie)
      .send({ otp });

    expect(nonRegRes.status).toBe(400);

    await registerForEvent(app, eventId, studentCookie);

    const wrongRes = await request(app)
      .post(`/api/events/${eventId}/attendance`)
      .set('Cookie', studentCookie)
      .send({ otp: '000000' });

    expect(wrongRes.status).toBe(400);
  });
});
