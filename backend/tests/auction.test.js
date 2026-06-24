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

describe('GET /api/auctions', () => {
  it('returns array without auth', async () => {
    const res = await request(app).get('/api/auctions');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.auctions)).toBe(true);
  });

  it('filters by status', async () => {
    const res = await request(app).get('/api/auctions?status=live');
    expect(res.status).toBe(200);
    res.body.auctions.forEach((a) => expect(a.status).toBe('live'));
  });
});

describe('POST /api/auctions', () => {
  let buyerToken;

  beforeAll(async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Buyer', email: `b+${Date.now()}@e.com`, password: 'Password1',
    });
    buyerToken = reg.body.token;
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/auctions').send({});
    expect(res.status).toBe(401);
  });

  it('requires admin role', async () => {
    const res = await request(app).post('/api/auctions')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(res.status).toBe(403);
  });
});

describe('GET /health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
