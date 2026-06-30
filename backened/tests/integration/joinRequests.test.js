import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Club from '../../models/Club.js';
import Student from '../../models/Student.js';
import ClubJoinRequest from '../../models/ClubJoinRequest.js';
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

describe('Club Join Requests Integration Tests', () => {
  test('Flow: Student submits join request, Head approves, Student gets club assigned', async () => {
    const club = await createClubInDb(mockClubs.coding);
    
    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);
    
    club.overall_head = headInDb._id;
    await club.save();

    await registerStudent(app, mockStudents.firstYear1);
    const studentCookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);

    const requestRes = await request(app)
      .post(`/api/clubs/${club._id}/request`)
      .set('Cookie', studentCookie);

    expect(requestRes.status).toBe(201);
    expect(requestRes.body.success).toBe(true);
    expect(requestRes.body.data.status).toBe('pending');

    const requestInDb = await ClubJoinRequest.findById(requestRes.body.data._id);
    expect(requestInDb).toBeTruthy();

    const listRes = await request(app)
      .get(`/api/join-requests/club/${club._id}`)
      .set('Cookie', headCookie);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const approveRes = await request(app)
      .patch(`/api/join-requests/${requestInDb._id}/approve`)
      .set('Cookie', headCookie);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.success).toBe(true);
    expect(approveRes.body.data.status).toBe('approved');

    const applicant = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no });
    expect(applicant.club.toString()).toBe(club._id.toString());
  });

  test('Validations: duplicate, not first-year, already in club', async () => {
    const club = await createClubInDb(mockClubs.coding);
    
    await registerStudent(app, mockStudents.firstYear1);
    const studentCookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);

    await request(app).post(`/api/clubs/${club._id}/request`).set('Cookie', studentCookie);

    const duplicateRes = await request(app)
      .post(`/api/clubs/${club._id}/request`)
      .set('Cookie', studentCookie);

    expect(duplicateRes.status).toBe(400);

    await registerStudent(app, mockStudents.anotherHead);
    const seniorCookie = await getAuthCookie(app, mockStudents.anotherHead.reg_no, mockStudents.anotherHead.password);

    const seniorRes = await request(app)
      .post(`/api/clubs/${club._id}/request`)
      .set('Cookie', seniorCookie);

    expect(seniorRes.status).toBe(400);
  });

  test('Capacity validations: club full and request queue full', async () => {
    const club = await createClubInDb({
      name: 'Tiny Club',
      capacity: 2
    });

    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    club.overall_head = headInDb._id;
    await club.save();

    await registerStudent(app, mockStudents.firstYear1);
    const s1Cookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);

    const req1Res = await request(app)
      .post(`/api/clubs/${club._id}/request`)
      .set('Cookie', s1Cookie);
    expect(req1Res.status).toBe(201);

    await registerStudent(app, mockStudents.firstYear2);
    const s2Cookie = await getAuthCookie(app, mockStudents.firstYear2.reg_no, mockStudents.firstYear2.password);

    const req2Res = await request(app)
      .post(`/api/clubs/${club._id}/request`)
      .set('Cookie', s2Cookie);
    expect(req2Res.status).toBe(400);
    expect(req2Res.body.errors).toContain('Maximum request capacity reached');

    const approveRes = await request(app)
      .patch(`/api/join-requests/${req1Res.body.data._id}/approve`)
      .set('Cookie', headCookie);
    expect(approveRes.status).toBe(200);

    const req2RetryRes = await request(app)
      .post(`/api/clubs/${club._id}/request`)
      .set('Cookie', s2Cookie);
    expect(req2RetryRes.status).toBe(400);
    expect(req2RetryRes.body.errors).toContain('Club is full');
  });

  test('Approve all pending requests within capacity limits', async () => {
    const club = await createClubInDb({
      name: 'Approve All Club',
      capacity: 3
    });

    await registerStudent(app, mockStudents.seniorHead);
    const headInDb = await Student.findOne({ reg_no: mockStudents.seniorHead.reg_no });
    headInDb.club = club._id;
    headInDb.role = 'head';
    await headInDb.save();
    const headCookie = await getAuthCookie(app, mockStudents.seniorHead.reg_no, mockStudents.seniorHead.password);

    club.overall_head = headInDb._id;
    await club.save();

    await registerStudent(app, mockStudents.firstYear1);
    const s1Cookie = await getAuthCookie(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    await request(app).post(`/api/clubs/${club._id}/request`).set('Cookie', s1Cookie);

    await registerStudent(app, mockStudents.firstYear2);
    const s2Cookie = await getAuthCookie(app, mockStudents.firstYear2.reg_no, mockStudents.firstYear2.password);
    await request(app).post(`/api/clubs/${club._id}/request`).set('Cookie', s2Cookie);

    const approveAllRes = await request(app)
      .patch(`/api/join-requests/club/${club._id}/approve-all`)
      .set('Cookie', headCookie);

    expect(approveAllRes.status).toBe(200);
    expect(approveAllRes.body.success).toBe(true);
    expect(approveAllRes.body.data.approvedRequestsCount).toBe(2);

    const s1 = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no });
    const s2 = await Student.findOne({ reg_no: mockStudents.firstYear2.reg_no });
    expect(s1.club.toString()).toBe(club._id.toString());
    expect(s2.club.toString()).toBe(club._id.toString());
  });
});
