BEGIN;


-- ==========================================
-- EventHive Database Schema
-- PostgreSQL
-- ==========================================


-- ==========================================
-- Table 01: Users
-- ==========================================

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    email VARCHAR(150) UNIQUE NOT NULL,

    password TEXT NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- Table 02: Events
-- ==========================================

CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,

    title VARCHAR(255) NOT NULL,

    description TEXT NOT NULL,

    category VARCHAR(100) NOT NULL,

    date TIMESTAMPTZ NOT NULL,

    location TEXT NOT NULL,

    total_seats INTEGER NOT NULL
        CHECK (total_seats > 0),

    available_seats INTEGER NOT NULL,

    price NUMERIC(12, 2) NOT NULL
        CHECK (price >= 0),

    organizer_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_available_seats
        CHECK (
            available_seats >= 0
            AND available_seats <= total_seats
        )
);


-- ==========================================
-- Table 03: Bookings
-- ==========================================

CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,

    event_id INTEGER NOT NULL
        REFERENCES events(id)
        ON DELETE CASCADE,

    attendee_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    tickets_booked INTEGER NOT NULL
        CHECK (tickets_booked > 0),

    total_price NUMERIC(20, 2) NOT NULL
        CHECK (total_price >= 0),

    status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- Database Indexes
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_events_organizer_id
    ON events(organizer_id);

CREATE INDEX IF NOT EXISTS idx_events_created_at
    ON events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_event_status
    ON bookings(event_id, status);

CREATE INDEX IF NOT EXISTS idx_bookings_attendee_created_at
    ON bookings(attendee_id, created_at DESC);


-- ==========================================
-- Automatic Updated Timestamp
-- ==========================================

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


DROP TRIGGER IF EXISTS users_updated_at ON users;

CREATE TRIGGER users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();


DROP TRIGGER IF EXISTS events_updated_at ON events;

CREATE TRIGGER events_updated_at
BEFORE UPDATE ON events
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();


DROP TRIGGER IF EXISTS bookings_updated_at ON bookings;

CREATE TRIGGER bookings_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- Guard direct SQL deletes too, not only API deletes.
CREATE OR REPLACE FUNCTION prevent_confirmed_event_delete()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM bookings WHERE event_id = OLD.id AND status = 'confirmed') THEN
        RAISE EXCEPTION 'Event has confirmed bookings' USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS events_confirmed_delete_guard ON events;
CREATE TRIGGER events_confirmed_delete_guard
BEFORE DELETE ON events
FOR EACH ROW EXECUTE FUNCTION prevent_confirmed_event_delete();

COMMIT;
