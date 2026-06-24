# Architecture & Design Document
## Vutto Bike Auction Platform

---

## 1. System Overview

A production-grade real-time motorcycle auction platform built with a clean separation between
the frontend React SPA, the Node.js/Express REST API, and supporting infrastructure
(PostgreSQL, Redis, Socket.io).

```
Browser (React + Socket.io-client)
        │  HTTP/REST + WebSocket
        ▼
Express API (Node.js)
  ├── Auth module       (JWT, bcrypt)
  ├── Auction module    (CRUD, lifecycle)
  ├── Bid module        (real-time, Redis lock)
  ├── Admin module      (dashboard, audit)
  └── Socket.io server  (rooms per auction)
        │
        ├── PostgreSQL  (primary data store)
        └── Redis       (sessions, bid lock, cache)

node-cron scheduler (same process, upgradeable to BullMQ)
```

---

## 2. Key Design Decisions

### 2.1 Real-time Bidding with Redis Distributed Lock

**Problem:** Multiple users submitting bids simultaneously can cause a race condition where
two bids pass the "minimum bid" check before either is committed.

**Solution:** Before touching the database, we acquire a Redis lock (`SET NX PX 3000`) scoped
to the auction ID. Only one bid process runs at a time per auction. The lock is always released
in a `finally` block.

**Trade-off:** Simple and effective for single-node deployments. For horizontal scaling,
switch to Redlock (multi-instance Redis lock algorithm). Lock TTL of 3 s covers worst-case
DB latency while preventing indefinite blocking.

### 2.2 PostgreSQL `FOR UPDATE` Row Lock

Within the bid transaction we also issue `SELECT … FOR UPDATE` on the auction row.
This double-lock (Redis + PG) prevents phantom reads even if the Redis lock is misconfigured
and gives us ACID guarantees.

### 2.3 Auction Cache in Redis (30 s TTL)

The auction detail endpoint is the hottest read path (every connected browser polls on
bid events). We cache the full auction object for 30 seconds and invalidate on every bid
and status change. This reduces DB reads by ~80 % under load while keeping staleness
bounded to 30 s.

### 2.4 Socket.io Rooms Per Auction

Each auction has its own room (`auction:<uuid>`). Bids and status changes are emitted only
to that room, avoiding unnecessary fan-out. The scheduler emits `auction:started` and
`auction:ended` events to the relevant room.

**Scaling path:** Add the `@socket.io/redis-adapter` package and connect to a Redis pub/sub
channel. No code changes needed in business logic.

### 2.5 Scheduler on Same Process

A `node-cron` job runs every minute to auto-start and auto-end auctions. This is simple
and sufficient for low to medium scale.

**Upgrade path:** Move to BullMQ with a dedicated worker process. Use delayed jobs scheduled
at auction creation time for precision timing without polling.

---

## 3. Database Schema

### Core tables

| Table        | Purpose |
|--------------|---------|
| users        | Authentication, roles (buyer / admin) |
| motorcycles  | Vehicle metadata, image URLs |
| auctions     | Lifecycle state machine, pricing |
| bids         | Immutable bid history, is_winning flag |
| audit_logs   | Security audit trail (all writes) |

### Auction state machine

```
draft ──► scheduled ──► live ──► ended
  │                       │
  └──► cancelled ◄────────┘
```

Transitions: `draft → scheduled` (admin), `scheduled → live` (scheduler / admin),
`live → ended` (scheduler / admin), any → `cancelled` (admin).

---

## 4. API Design

RESTful with consistent envelope format:

```
GET  /api/auctions          → { auctions: [...] }
GET  /api/auctions/:id      → { auction: {...} }
POST /api/auctions          → { auction: {...} }   [admin]
POST /api/auctions/:id/bids → { bid: {...} }       [auth]
GET  /api/auctions/:id/bids → { bids: [...] }
GET  /api/admin/dashboard   → { stats: {...} }     [admin]
```

Errors always return `{ error: "message" }` with an appropriate HTTP status code.

---

## 5. Security Measures

| Area | Measure |
|------|---------|
| Auth | JWT (HS256, 7 d expiry), verified against DB on every request |
| Passwords | bcrypt cost factor 12 |
| Input | express-validator on all write endpoints |
| SQL | Parameterised queries only (no string interpolation) |
| Rate limiting | Auth: 10/15 min · Bids: 3/s · General: 300/15 min |
| Headers | Helmet (CSP, HSTS, X-Frame, etc.) |
| CORS | Strict origin whitelist |
| Audit | All auth and bid events written to audit_logs |
| Self-bid | Server rejects bids on own auctions |
| Admin | Separate `role` check middleware, not just route placement |

---

## 6. Assumptions Made

1. **Currency:** INR throughout; no multi-currency needed.
2. **Images:** URLs only (no file uploads). S3/Cloudinary integration is noted as future work.
3. **Notifications:** Real-time via Socket.io only; no email/SMS in MVP.
4. **Single region:** No geo-distribution required for MVP.
5. **Admin creation:** The first admin account is seeded via the seed script; self-promotion not allowed.
6. **Reserve price:** Stored but not enforced in bid logic (winner assigned regardless). Can be toggled.
7. **Pagination:** Auction list is paginated (page/limit query params). Bid history capped at 50.

---

## 7. Trade-offs

| Decision | Trade-off |
|----------|-----------|
| Redis lock (single instance) | Simple but not safe across multiple Redis nodes → use Redlock for HA |
| 30 s auction cache | Slight staleness on price display → acceptable for listing; detail page always re-fetches on `bid:new` |
| node-cron in main process | Simple; crashed process = missed tick → use BullMQ worker for production SLA |
| Socket.io polling fallback | Enables NAT/proxy environments but uses more connections → disable in k8s with sticky sessions |
| JWT without refresh tokens | Simpler flow; token compromise lasts up to 7 d → add refresh token rotation for production |

---

## 8. Scalability Path

```
Current (single node)            → Scale-out
─────────────────────────────────────────────
Express single process           → PM2 cluster / k8s pods
Socket.io in-memory              → @socket.io/redis-adapter
node-cron in main process        → BullMQ + separate worker pod
PostgreSQL single instance       → Read replicas for list queries
Redis single instance            → Redis Cluster / Sentinel
Image URLs                       → S3 + CloudFront CDN
Auth                             → Refresh token rotation
```
