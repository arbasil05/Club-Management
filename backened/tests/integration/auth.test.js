import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Student from '../../models/Student.js';
import { connectTestDb, closeTestDb, clearTestDb } from '../setup.js';
import { mockStudents } from '../helpers/testData.js';
import { registerStudent, loginStudent } from '../helpers/authHelper.js';

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('Authentication Integration Tests', () => {
  test('Successful Student Registration', async () => {
    const res = await registerStudent(app, mockStudents.firstYear1);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('_id');
    expect(res.body.data.reg_no).toBe(mockStudents.firstYear1.reg_no);
    expect(res.body.data).not.toHaveProperty('password');
    expect(res.headers['set-cookie']).toBeDefined();

    // Verify database state
    const student = await Student.findOne({ reg_no: mockStudents.firstYear1.reg_no }).select('+password');
    expect(student).toBeTruthy();
    expect(student.password).not.toBe(mockStudents.firstYear1.password); // hashed
  });

  test('Duplicate Registration fails', async () => {
    await registerStudent(app, mockStudents.firstYear1);
    const res = await registerStudent(app, mockStudents.firstYear1);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toContain('Student with this registration number already exists');
  });

  test('Successful Login', async () => {
    await registerStudent(app, mockStudents.firstYear1);
    const res = await loginStudent(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('_id');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('Login fails with Wrong Password', async () => {
    await registerStudent(app, mockStudents.firstYear1);
    const res = await loginStudent(app, mockStudents.firstYear1.reg_no, 'wrongpassword');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Login fails with Unknown Register Number', async () => {
    const res = await loginStudent(app, 'UNKNOWN01', 'password123');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Get Current User Profile', async () => {
    await registerStudent(app, mockStudents.firstYear1);
    const loginRes = await loginStudent(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    const cookie = loginRes.headers['set-cookie'];

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reg_no).toBe(mockStudents.firstYear1.reg_no);
  });

  test('Logout student clears cookie', async () => {
    await registerStudent(app, mockStudents.firstYear1);
    const loginRes = await loginStudent(app, mockStudents.firstYear1.reg_no, mockStudents.firstYear1.password);
    const cookie = loginRes.headers['set-cookie'];

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['set-cookie'][0]).toMatch(/expires=Thu, 01 Jan 1970 00:00:00 GMT/i);
  });

  test('Profile request fails without cookie', async () => {
    const res = await request(app)
      .get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
