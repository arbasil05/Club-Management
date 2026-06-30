import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Club from '../../models/Club.js';
import Student from '../../models/Student.js';
import Event from '../../models/Event.js';
import EventRegistration from '../../models/EventRegistration.js';
import { connectTestDb, closeTestDb, clearTestDb } from '../setup.js';
import { mockStudents, mockClubs } from '../helpers/testData.js';
import { registerStudent, getAuthCookie, createClubInDb, createEvent } from '../helpers/authHelper.js';

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('Event Registration Integration Tests', () => {
  test('Successful registration, cancellation and re-registration', async () => {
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
      event_name: 'Testing Registration Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '10:00 AM',
      end_time: '05:00 PM'
    }, headCookie);

    const eventId = eventRes.body.data._id;

    const regRes = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Cookie', studentCookie);

    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.status).toBe('registered');

    const regInDb = await EventRegistration.findOne({ event: eventId, student: studentInDb._id });
    expect(regInDb).toBeTruthy();
    expect(regInDb.status).toBe('registered');

    const dupRes = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Cookie', studentCookie);

    expect(dupRes.status).toBe(400);

    const cancelRes = await request(app)
      .delete(`/api/events/${eventId}/register`)
      .set('Cookie', studentCookie);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('cancelled');

    const cancelledReg = await EventRegistration.findOne({ event: eventId, student: studentInDb._id });
    expect(cancelledReg.status).toBe('cancelled');

    const reRegRes = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Cookie', studentCookie);

    expect(reRegRes.status).toBe(201);
    expect(reRegRes.body.data.status).toBe('registered');
  });

  test('Slot-limited capacity validation', async () => {
    const club = await createClubInDb(mockClubs.coding);

    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 2);

    const eventRes = await createEvent(app, {
      event_name: 'Limited Seats Event',
      date: futureDate.toISOString(),
      capacity: 1,
      type: 'slot-limited',
      start_time: '10:00 AM',
      end_time: '05:00 PM'
    }, headCookie);

    const eventId = eventRes.body.data._id;

    await registerStudent(app, mockStudents.firstYear1);
    const s1Cookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    const s1InDb = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no });
    s1InDb.club = club._id;
    await s1InDb.save();

    const reg1Res = await request(app).post(`/api/events/${eventId}/register`).set('Cookie', s1Cookie);
    expect(reg1Res.status).toBe(201);

    await registerStudent(app, mockStudents.firstYear2);
    const s2Cookie = await getAuthCookie(app, mockStudents.firstYear2.reg_no, mockStudents.firstYear2.password);
    const s2InDb = await Student.findOne({ reg_no: mockStudents.firstYear2.reg_no });
    s2InDb.club = club._id;
    await s2InDb.save();

    const reg2Res = await request(app).post(`/api/events/${eventId}/register`).set('Cookie', s2Cookie);
    expect(reg2Res.status).toBe(400);
    expect(reg2Res.body.errors).toContain('Event registration is full.');
  });

  test('Time conflict overlap validation rules', async () => {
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

    const nextDayDate = new Date();
    nextDayDate.setDate(nextDayDate.getDate() + 3);

    // Event 1: Base event (10:00 AM - 12:00 PM)
    const event1Res = await createEvent(app, {
      event_name: 'Base Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '10:00 AM',
      end_time: '12:00 PM'
    }, headCookie);
    const event1Id = event1Res.body.data._id;

    // Event 2: Overlapping event (11:00 AM - 01:00 PM)
    const event2Res = await createEvent(app, {
      event_name: 'Overlapping Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '11:00 AM',
      end_time: '01:00 PM'
    }, headCookie);
    const event2Id = event2Res.body.data._id;

    // Event 3: Non-overlapping event (01:00 PM - 03:00 PM)
    const event3Res = await createEvent(app, {
      event_name: 'Non-Overlapping Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '01:00 PM',
      end_time: '03:00 PM'
    }, headCookie);
    const event3Id = event3Res.body.data._id;

    // Event 4: Boundary touching event (12:00 PM - 01:00 PM)
    const event4Res = await createEvent(app, {
      event_name: 'Boundary Event',
      date: futureDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '12:00 PM',
      end_time: '01:00 PM'
    }, headCookie);
    const event4Id = event4Res.body.data._id;

    // Event 5: Same time, different date event (10:00 AM - 12:00 PM, next day)
    const event5Res = await createEvent(app, {
      event_name: 'Different Date Event',
      date: nextDayDate.toISOString(),
      capacity: 10,
      type: 'everyone',
      start_time: '10:00 AM',
      end_time: '12:00 PM'
    }, headCookie);
    const event5Id = event5Res.body.data._id;

    // 1. Register for Event 1 -> Success
    const reg1Res = await request(app)
      .post(`/api/events/${event1Id}/register`)
      .set('Cookie', studentCookie);
    expect(reg1Res.status).toBe(201);

    // 2. Register for Event 2 (overlaps Event 1) -> Rejected (409 Conflict)
    const reg2Res = await request(app)
      .post(`/api/events/${event2Id}/register`)
      .set('Cookie', studentCookie);
    expect(reg2Res.status).toBe(409);
    expect(reg2Res.body.success).toBe(false);
    expect(reg2Res.body.message).toContain('already registered');
    expect(reg2Res.body.data.conflictingEvent.name).toBe('Base Event');

    // 3. Register for Event 3 (non-overlapping) -> Success
    const reg3Res = await request(app)
      .post(`/api/events/${event3Id}/register`)
      .set('Cookie', studentCookie);
    expect(reg3Res.status).toBe(201);

    // 4. Register for Event 4 (boundary touching) -> Success
    const reg4Res = await request(app)
      .post(`/api/events/${event4Id}/register`)
      .set('Cookie', studentCookie);
    expect(reg4Res.status).toBe(201);

    // 5. Register for Event 5 (different date) -> Success
    const reg5Res = await request(app)
      .post(`/api/events/${event5Id}/register`)
      .set('Cookie', studentCookie);
    expect(reg5Res.status).toBe(201);

    // 6. Cancel registration for Event 1 and Event 4 -> Success
    const cancel1Res = await request(app)
      .delete(`/api/events/${event1Id}/register`)
      .set('Cookie', studentCookie);
    expect(cancel1Res.status).toBe(200);

    const cancel4Res = await request(app)
      .delete(`/api/events/${event4Id}/register`)
      .set('Cookie', studentCookie);
    expect(cancel4Res.status).toBe(200);

    // 7. Register for Event 2 (overlapping Event 1 & Event 4, which are now cancelled) -> Success
    const reg2RetryRes = await request(app)
      .post(`/api/events/${event2Id}/register`)
      .set('Cookie', studentCookie);
    expect(reg2RetryRes.status).toBe(201);
  });
});
