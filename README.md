# 🏍️ Vutto Bike Auction Platform

A production-grade real-time motorcycle auction platform built for the Vutto Software Engineering Internship Assignment.

**Stack:** Node.js · Express · Socket.io · PostgreSQL · Redis · React · Vite · Tailwind CSS · Docker

---

## ✅ Features Implemented

- 🔐 JWT authentication (register / login / role-based access)
- 🏍️ Motorcycle listings with image support
- ⚡ Real-time bidding via Socket.io (rooms per auction)
- 🔒 Redis distributed lock — prevents race conditions on bids
- ⏱️ Auction lifecycle (draft → scheduled → live → ended) with auto-scheduler
- 📊 Admin dashboard — create auctions, manage users, view audit logs
- 🛡️ Security — Helmet, CORS, rate limiting (auth / bid / general), parameterised SQL
- 📝 Structured logging with Pino (JSON in prod, pretty in dev)
- 🧪 Automated tests (Jest + Supertest)
- 🐳 Docker Compose (one-command local stack)
- 🚀 GitHub Actions CI pipeline
- 📄 Architecture & trade-off documentation

---

## 🚀 Quick Start (Recommended — Docker)

### Prerequisites
- Docker Desktop installed and running
- Git

### Steps

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd bike-auction

# 2. Copy env files (defaults work with Docker Compose)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Start everything (DB + Redis + API + UI)
docker compose up --build

# 4. (First time) Seed demo data in a new terminal
docker compose exec backend node scripts/seed.js
```

Open **http://localhost:3000** in your browser.

**Demo accounts:**
| Role  | Email              | Password     |
|-------|--------------------|--------------|
| Admin | admin@vutto.com    | Admin@1234   |
| Buyer | buyer@vutto.com    | Buyer@1234   |

---

## 🛠️ Manual Local Setup (Without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 14+ (running locally)
- Redis 7+ (running locally)

---

### Step 1 — Clone & navigate

```bash
git clone <your-repo-url>
cd bike-auction
```

---

### Step 2 — Setup the database

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE bike_auction;"

# Run migration
psql -U postgres -d bike_auction -f backend/migrations/001_init.sql
```

---

### Step 3 — Backend setup

```bash
cd backend

# Install dependencies
npm install

# Copy and fill in environment variables
cp .env.example .env
```

Edit `backend/.env`:
```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/bike_auction
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-key-minimum-32-characters
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
LOG_LEVEL=info
```

```bash
# Start backend in dev mode (hot reload)
npm run dev
```

Backend runs at **http://localhost:4000**

---

### Step 4 — Frontend setup

Open a **new terminal**:

```bash
cd frontend

# Install dependencies
npm install

# Copy env
cp .env.example .env
```

Edit `frontend/.env`:
```env
VITE_API_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
```

```bash
# Start frontend dev server
npm run dev
```

Frontend runs at **http://localhost:5173**

---

### Step 5 — Seed demo data

```bash
cd backend
npm run seed
```

This creates 2 users and 4 sample auctions (2 live, 1 scheduled, 1 ended).

---

## 🧪 Running Tests

```bash
cd backend

# Run all tests
npm test

# With coverage report
npm run test:coverage
```

Tests require a running PostgreSQL and Redis. The test suite uses a separate test database.
Set `DATABASE_URL` to point at a `bike_auction_test` database.

```bash
# Create test database
psql -U postgres -c "CREATE DATABASE bike_auction_test;"
psql -U postgres -d bike_auction_test -f migrations/001_init.sql

# Run tests
npm test
```

---

## 📡 API Reference

### Auth
```
POST /api/auth/register   Body: { name, email, password }
POST /api/auth/login      Body: { email, password }
GET  /api/auth/me         Header: Authorization: Bearer <token>
```

### Auctions
```
GET  /api/auctions                Query: ?status=live&page=1&limit=12
GET  /api/auctions/:id
POST /api/auctions                [Admin] Body: { auction: {...}, motorcycle: {...} }
PATCH /api/auctions/:id/status   [Admin] Body: { status: "live" }
```

### Bids
```
GET  /api/auctions/:id/bids
POST /api/auctions/:id/bids      [Auth] Body: { amount: 50000 }
```

### Admin
```
GET  /api/admin/dashboard
GET  /api/admin/users
PATCH /api/admin/users/:id/toggle
GET  /api/admin/audit-logs
```

### Health
```
GET  /health   → { status: "ok", uptime: 123, timestamp: "..." }
```

---

## 🔌 WebSocket Events

Connect to: `ws://localhost:4000` with optional `auth: { token }`.

| Client emits       | Description |
|--------------------|-------------|
| `auction:join`     | Join a room to receive auction events |
| `auction:leave`    | Leave a room |

| Server emits       | Payload |
|--------------------|---------|
| `bid:new`          | `{ auctionId, bidId, amount, bidderName, timestamp }` |
| `auction:started`  | `{ auctionId }` |
| `auction:ended`    | `{ auctionId }` |

---

## 🐳 Docker Commands

```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f backend

# Rebuild after code changes
docker compose up --build

# Seed data
docker compose exec backend node scripts/seed.js

# Run tests inside container
docker compose exec backend npm test

# Stop everything
docker compose down

# Stop and remove volumes (clean slate)
docker compose down -v
```

---

## ☁️ Deployment

### Railway (Backend + DB + Redis)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Create project
railway init

# Add PostgreSQL plugin (from Railway dashboard or CLI)
# Add Redis plugin

# Deploy
railway up

# Set environment variables in Railway dashboard:
# JWT_SECRET, CORS_ORIGIN, LOG_LEVEL=info, NODE_ENV=production
```

### Vercel (Frontend)

```bash
cd frontend

# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# VITE_API_URL=https://your-backend.railway.app/api
# VITE_SOCKET_URL=https://your-backend.railway.app
```

### Environment Variables for Production

**Backend (Railway):**
```
NODE_ENV=production
JWT_SECRET=<generate with: openssl rand -hex 32>
CORS_ORIGIN=https://your-frontend.vercel.app
LOG_LEVEL=info
DATABASE_URL=<auto-set by Railway PostgreSQL plugin>
REDIS_URL=<auto-set by Railway Redis plugin>
```

**Frontend (Vercel):**
```
VITE_API_URL=https://your-backend.railway.app/api
VITE_SOCKET_URL=https://your-backend.railway.app
```

---

## 📁 Project Structure

```
bike-auction/
├── backend/
│   ├── migrations/         # SQL schema
│   ├── scripts/            # migrate.js, seed.js
│   ├── src/
│   │   ├── config/         # db, redis, logger
│   │   ├── middleware/     # auth, rateLimiter, errorHandler, audit
│   │   ├── modules/
│   │   │   ├── auth/       # register, login, JWT
│   │   │   ├── auctions/   # CRUD, cache
│   │   │   ├── bids/       # Redis lock, real-time
│   │   │   └── admin/      # dashboard, users, audit logs
│   │   ├── realtime/       # Socket.io setup
│   │   ├── scheduler/      # node-cron lifecycle
│   │   └── app.js          # entry point
│   ├── tests/              # Jest + Supertest
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/            # axios client
│   │   ├── components/     # Navbar, AuctionCard, BidPanel, etc.
│   │   ├── hooks/          # useAuth, useSocket
│   │   ├── pages/          # Home, AuctionDetail, Login, Register, Admin
│   │   └── store/          # Zustand auth store
│   └── Dockerfile
├── .github/workflows/ci.yml
├── docker-compose.yml
├── ARCHITECTURE.md
└── README.md
```

---

## 🏗️ Architecture Summary

See **[ARCHITECTURE.md](./ARCHITECTURE.md)** for full design decisions, trade-offs, and scalability path.

Key highlights:
- **Redis distributed lock** prevents race conditions on concurrent bids
- **PostgreSQL `FOR UPDATE`** provides ACID guarantees within bid transactions
- **Socket.io rooms** per auction for targeted real-time fan-out
- **30 s Redis cache** on auction detail with targeted invalidation
- **Pino structured logging** with request tracing in every log line
- **Audit trail** — every auth and bid event recorded with IP and metadata
