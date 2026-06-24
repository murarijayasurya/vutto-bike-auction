process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/bike_auction_test';
process.env.REDIS_URL     = process.env.REDIS_URL    || 'redis://localhost:6379';
process.env.JWT_SECRET    = 'test-secret-32-chars-minimum-abc';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');
const { app, server } = require('../src/app');

afterAll(async () => {
  server.close();
  const { pool } = require('../src/config/db');
  const redis     = require('../src/config/redis');
  await pool.end();
  redis.disconnect();
});

describe('POST /api/auth/register', () => {
  const email = () => `test+${Date.now()}@example.com`;

  it('registers a new user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User', email: email(), password: 'Password1',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('buyer');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('rejects weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A', email: email(), password: 'short',
    });
    expect(res.status).toBe(400);
  });

  it('rejects duplicate email', async () => {
    const e = email();
    await request(app).post('/api/auth/register').send({ name: 'A', email: e, password: 'Password1' });
    const res = await request(app).post('/api/auth/register').send({ name: 'B', email: e, password: 'Password1' });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  const makeUser = async () => {
    const e = `login+${Date.now()}@example.com`;
    await request(app).post('/api/auth/register').send({ name: 'L', email: e, password: 'Password1' });
    return e;
  };

  it('returns token on valid credentials', async () => {
    const e = await makeUser();
    const res = await request(app).post('/api/auth/login').send({ email: e, password: 'Password1' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('returns 401 on wrong password', async () => {
    const e = await makeUser();
    const res = await request(app).post('/api/auth/login').send({ email: e, password: 'WrongPass1' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns user with valid token', async () => {
    const e = `me+${Date.now()}@example.com`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'M', email: e, password: 'Password1' });
    const res = await request(app).get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(e);
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
