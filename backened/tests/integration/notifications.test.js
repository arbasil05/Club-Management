import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Club from '../../models/Club.js';
import Student from '../../models/Student.js';
import Notification from '../../models/Notification.js';
import NotificationRead from '../../models/NotificationRead.js';
import { connectTestDb, closeTestDb, clearTestDb } from '../setup.js';
import { mockStudents, mockClubs } from '../helpers/testData.js';
import { registerStudent, getAuthCookie, createClubInDb } from '../helpers/authHelper.js';

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('Notifications Integration Tests', () => {
  test('Flow: Head creates notification, Student checks unread count, marks read, unread count decreases', async () => {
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

    let countRes = await request(app).get('/api/notifications/unread-count').set('Cookie', studentCookie);
    expect(countRes.body.data.count).toBe(0);

    const notifRes = await request(app)
      .post('/api/notifications')
      .set('Cookie', headCookie)
      .send({
        title: 'Meeting today',
        message: 'Attend the coding meet.'
      });

    expect(notifRes.status).toBe(201);

    const notifInDb = await Notification.findById(notifRes.body.data._id);
    expect(notifInDb).toBeTruthy();

    countRes = await request(app).get('/api/notifications/unread-count').set('Cookie', studentCookie);
    expect(countRes.body.data.count).toBe(1);

    const readRes = await request(app)
      .post(`/api/notifications/${notifInDb._id}/read`)
      .set('Cookie', studentCookie);

    expect(readRes.status).toBe(200);

    const readRecord = await NotificationRead.findOne({
      notification: notifInDb._id,
      student: studentInDb._id
    });
    expect(readRecord).toBeTruthy();

    countRes = await request(app).get('/api/notifications/unread-count').set('Cookie', studentCookie);
    expect(countRes.body.data.count).toBe(0);
  });

  test('Validations: regular student cannot create notification', async () => {
    const club1 = await createClubInDb(mockClubs.coding);

    await registerStudent(app, mockStudents.firstYear1);
    const studentCookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);

    const res1 = await request(app)
      .post('/api/notifications')
      .set('Cookie', studentCookie)
      .send({ title: 'Title', message: 'Message' });
    expect(res1.status).toBe(403);
  });
});
