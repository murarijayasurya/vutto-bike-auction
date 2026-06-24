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

describe('Bids API', () => {
  it('returns 401 when placing bid without auth', async () => {
    const res = await request(app)
      .post('/api/auctions/00000000-0000-0000-0000-000000000000/bids')
      .send({ amount: 10000 });
    expect(res.status).toBe(401);
  });

  it('returns bid history for any auction (public)', async () => {
    const auctionsRes = await request(app).get('/api/auctions');
    if (auctionsRes.body.auctions.length === 0) return;
    const id  = auctionsRes.body.auctions[0].id;
    const res = await request(app).get(`/api/auctions/${id}/bids`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.bids)).toBe(true);
  });

  it('rejects invalid bid amount', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'BidUser', email: `bid+${Date.now()}@e.com`, password: 'Password1',
    });
    const token = reg.body.token;
    const res = await request(app)
      .post('/api/auctions/00000000-0000-0000-0000-000000000000/bids')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: -500 });
    expect(res.status).toBe(400);
  });
});
