require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Admin user
    const adminHash = await bcrypt.hash('Admin@1234', 12);
    const { rows: [admin] } = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Admin User', 'admin@vutto.com', $1, 'admin')
       ON CONFLICT (email) DO UPDATE SET password_hash = $1
       RETURNING id`,
      [adminHash]
    );

    // Buyer user
    const buyerHash = await bcrypt.hash('Buyer@1234', 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Test Buyer', 'buyer@vutto.com', $1, 'buyer')
       ON CONFLICT (email) DO NOTHING`,
      [buyerHash]
    );

    // Sample motorcycles + auctions
    const bikes = [
      {
        make: 'Royal Enfield', model: 'Classic 350', year: 2021,
        mileage: 18000, condition: 'Good',
        description: 'Well maintained, single owner, all documents clear.',
        image_urls: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        title: 'Royal Enfield Classic 350 — 2021',
        starting_price: 95000, reserve_price: 110000, min_bid_increment: 1000,
        offset_start: 0, offset_end: 48,
      },
      {
        make: 'Bajaj', model: 'Pulsar NS200', year: 2022,
        mileage: 12000, condition: 'Excellent',
        description: 'Near new condition. Accident free. Full service history.',
        image_urls: ['https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800'],
        title: 'Bajaj Pulsar NS200 — 2022 Excellent Condition',
        starting_price: 75000, reserve_price: 90000, min_bid_increment: 500,
        offset_start: 1, offset_end: 24,
      },
      {
        make: 'Honda', model: 'CB300R', year: 2020,
        mileage: 28000, condition: 'Good',
        description: 'Honda reliability. Minor scratches. Price negotiable.',
        image_urls: ['https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800'],
        title: 'Honda CB300R — Low Mileage',
        starting_price: 130000, reserve_price: 150000, min_bid_increment: 2000,
        offset_start: -1, offset_end: 2,
      },
      {
        make: 'KTM', model: 'Duke 390', year: 2023,
        mileage: 5000, condition: 'Like New',
        description: 'Barely used. Under warranty. All accessories included.',
        image_urls: ['https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800'],
        title: 'KTM Duke 390 2023 — Like New',
        starting_price: 220000, reserve_price: 240000, min_bid_increment: 2500,
        offset_start: 2, offset_end: 72,
      },
    ];

    const statuses = ['live', 'live', 'ended', 'scheduled'];

    for (let i = 0; i < bikes.length; i++) {
      const b = bikes[i];
      const { rows: [moto] } = await client.query(
        `INSERT INTO motorcycles (make, model, year, mileage, condition, description, image_urls, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [b.make, b.model, b.year, b.mileage, b.condition, b.description, b.image_urls, admin.id]
      );

      const startsAt = new Date(Date.now() + b.offset_start * 60 * 60 * 1000);
      const endsAt = new Date(Date.now() + b.offset_end * 60 * 60 * 1000);

      await client.query(
        `INSERT INTO auctions
           (motorcycle_id, title, starting_price, reserve_price, current_price,
            min_bid_increment, status, starts_at, ends_at, created_by)
         VALUES ($1,$2,$3,$4,$3,$5,$6,$7,$8,$9)`,
        [moto.id, b.title, b.starting_price, b.reserve_price,
         b.min_bid_increment, statuses[i], startsAt, endsAt, admin.id]
      );
    }

    await client.query('COMMIT');
    console.log('✅ Seed complete');
    console.log('   Admin:  admin@vutto.com  / Admin@1234');
    console.log('   Buyer:  buyer@vutto.com  / Buyer@1234');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
