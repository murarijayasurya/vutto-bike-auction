-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE user_role AS ENUM ('buyer', 'admin');
CREATE TYPE auction_status AS ENUM ('draft', 'scheduled', 'live', 'ended', 'cancelled');

-- Users
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  UNIQUE NOT NULL,
  password_hash TEXT          NOT NULL,
  role          user_role     DEFAULT 'buyer',
  is_active     BOOLEAN       DEFAULT true,
  created_at    TIMESTAMPTZ   DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   DEFAULT NOW()
);

-- Motorcycles
CREATE TABLE IF NOT EXISTS motorcycles (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  make        VARCHAR(100) NOT NULL,
  model       VARCHAR(100) NOT NULL,
  year        INTEGER      NOT NULL CHECK (year >= 1900 AND year <= 2100),
  mileage     INTEGER      NOT NULL CHECK (mileage >= 0),
  condition   VARCHAR(50)  NOT NULL,
  description TEXT,
  image_urls  TEXT[]       DEFAULT '{}',
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  DEFAULT NOW()
);

-- Auctions
CREATE TABLE IF NOT EXISTS auctions (
  id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  motorcycle_id     UUID          NOT NULL REFERENCES motorcycles(id) ON DELETE RESTRICT,
  title             VARCHAR(255)  NOT NULL,
  starting_price    NUMERIC(12,2) NOT NULL CHECK (starting_price > 0),
  reserve_price     NUMERIC(12,2) CHECK (reserve_price IS NULL OR reserve_price >= starting_price),
  current_price     NUMERIC(12,2) NOT NULL,
  min_bid_increment NUMERIC(12,2) DEFAULT 500 CHECK (min_bid_increment > 0),
  status            auction_status DEFAULT 'draft',
  starts_at         TIMESTAMPTZ   NOT NULL,
  ends_at           TIMESTAMPTZ   NOT NULL CHECK (ends_at > starts_at),
  winner_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  created_by        UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ   DEFAULT NOW(),
  updated_at        TIMESTAMPTZ   DEFAULT NOW()
);

-- Bids
CREATE TABLE IF NOT EXISTS bids (
  id         UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  auction_id UUID          NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  user_id    UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount     NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  is_winning BOOLEAN       DEFAULT false,
  created_at TIMESTAMPTZ   DEFAULT NOW()
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID        REFERENCES users(id) ON DELETE SET NULL,
  action      VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id   UUID,
  metadata    JSONB        DEFAULT '{}',
  ip_address  INET,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_auctions_status    ON auctions(status);
CREATE INDEX IF NOT EXISTS idx_auctions_ends_at   ON auctions(ends_at);
CREATE INDEX IF NOT EXISTS idx_auctions_starts_at ON auctions(starts_at);
CREATE INDEX IF NOT EXISTS idx_bids_auction_id    ON bids(auction_id);
CREATE INDEX IF NOT EXISTS idx_bids_user_id       ON bids(user_id);
CREATE INDEX IF NOT EXISTS idx_bids_created_at    ON bids(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user    ON audit_logs(user_id);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auctions_updated
  BEFORE UPDATE ON auctions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_users_updated
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
