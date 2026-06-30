import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Club from '../../models/Club.js';
import Student from '../../models/Student.js';
import Event from '../../models/Event.js';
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

describe('Events Integration Tests', () => {
  test('Flow: Head creates, updates, retrieves and deletes event', async () => {
    const club = await createClubInDb(mockClubs.coding);
    
    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Cookie', headCookie)
      .send({
        event_name: 'Hackathon',
        description: 'Code all night',
        venue: 'Lab 1',
        date: futureDate.toISOString(),
        start_time: '10:00 AM',
        end_time: '04:00 PM',
        capacity: 20,
        type: 'slot-limited',
        credits: 5
      });

    expect(eventRes.status).toBe(201);
    expect(eventRes.body.success).toBe(true);

    const eventId = eventRes.body.data._id;
    
    const eventInDb = await Event.findById(eventId);
    expect(eventInDb).toBeTruthy();
    expect(eventInDb.event_name).toBe('Hackathon');

    const singleRes = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Cookie', headCookie);

    expect(singleRes.status).toBe(200);

    const updateRes = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Cookie', headCookie)
      .send({ venue: 'Lab 2' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.venue).toBe('Lab 2');

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Cookie', headCookie);

    expect(deleteRes.status).toBe(200);

    const deletedEvent = await Event.findById(eventId);
    expect(deletedEvent).toBeNull();
  });

  test('Validations: past date, unauthorized roles', async () => {
    const club = await createClubInDb(mockClubs.coding);
    
    await registerStudent(app, mockStudents.firstYear1);
    const studentCookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    const studentInDb = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no });
    studentInDb.club = club._id;
    await studentInDb.save();

    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);

    const pastRes = await request(app)
      .post('/api/events')
      .set('Cookie', headCookie)
      .send({
        event_name: 'Past Hackathon',
        date: pastDate.toISOString()
      });

    expect(pastRes.status).toBe(422);

    const studentRes = await request(app)
      .post('/api/events')
      .set('Cookie', studentCookie)
      .send({
        event_name: 'Hackathon',
        date: new Date(Date.now() + 86400000).toISOString()
      });

    expect(studentRes.status).toBe(403);
  });
});
