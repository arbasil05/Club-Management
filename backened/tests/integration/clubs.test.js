import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../server.js';
import Club from '../../models/Club.js';
import { connectTestDb, closeTestDb, clearTestDb } from '../setup.js';
import { mockClubs } from '../helpers/testData.js';
import { createClubInDb } from '../helpers/authHelper.js';

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearTestDb();
});

describe('Clubs Integration Tests', () => {
  test('Get Available Clubs (Public)', async () => {
    const club = await createClubInDb(mockClubs.coding);

    const res = await request(app)
      .get('/api/clubs');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe(mockClubs.coding.name);
    expect(res.body.pagination).toBeDefined();
  });

  test('Clubs list supports search', async () => {
    await createClubInDb(mockClubs.coding);
    await createClubInDb(mockClubs.physics);

    const res = await request(app)
      .get('/api/clubs?search=physics');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe(mockClubs.physics.name);
  });
});
