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

describe('Dashboard Integration Tests', () => {
  test('Verify Student and Head Dashboard response structures and stats logic', async () => {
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
    futureDate.setDate(futureDate.getDate() + 2);

    const eventRes = await createEvent(app, {
      event_name: 'Upcoming Seminar',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      credits: 20,
      start_time: '10:00 AM',
      end_time: '11:59 PM'
    }, headCookie);

    const eventId = eventRes.body.data._id;

    await registerForEvent(app, eventId, studentCookie);

    const sDashRes = await request(app)
      .get('/api/dashboard/student')
      .set('Cookie', studentCookie);

    expect(sDashRes.status).toBe(200);
    expect(sDashRes.body.success).toBe(true);
    expect(sDashRes.body.data.profile.name).toBe(mockStudents.firstYear1.name);
    expect(sDashRes.body.data.club.name).toBe(mockClubs.coding.name);
    expect(sDashRes.body.data.statistics.registeredEvents).toBe(1);
    expect(sDashRes.body.data.upcomingEvents).toHaveLength(1);

    const hDashRes = await request(app)
      .get('/api/dashboard/head')
      .set('Cookie', headCookie);

    expect(hDashRes.status).toBe(200);
    expect(hDashRes.body.success).toBe(true);
    expect(hDashRes.body.data.club.name).toBe(mockClubs.coding.name);
    expect(hDashRes.body.data.statistics.members).toBe(2);
  });
});
