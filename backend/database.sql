-- FleetFlow PostgreSQL schema.
-- Run this script in the PostgreSQL database selected by backend/.env (DB_NAME).
-- This creates missing tables; it does not delete or alter existing data.
-- Starter vehicles have no shared category photo; upload a model-accurate image per vehicle in the admin panel.

BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer', 'admin')),
    license_number VARCHAR(80) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicles (
    id SERIAL PRIMARY KEY,
    make VARCHAR(80) NOT NULL,
    model VARCHAR(100) NOT NULL,
    year SMALLINT NOT NULL CHECK (year BETWEEN 1886 AND 2200),
    plate_number VARCHAR(32) UNIQUE,
    category VARCHAR(40) NOT NULL DEFAULT 'Sedan',
    daily_rate NUMERIC(10, 2) NOT NULL CHECK (daily_rate >= 0),
    mileage INTEGER NOT NULL DEFAULT 0 CHECK (mileage >= 0),
    transmission VARCHAR(40) NOT NULL DEFAULT 'Automatic',
    fuel_type VARCHAR(40) NOT NULL DEFAULT 'Petrol',
    image_data BYTEA,
    image_mime_type VARCHAR(32),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(20) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'rented', 'maintenance')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ((image_data IS NULL) = (image_mime_type IS NULL))
);

CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    total_cost NUMERIC(10, 2) NOT NULL CHECK (total_cost >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'cancelled', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    history_hidden_at TIMESTAMPTZ,
    CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    description TEXT NOT NULL,
    cost NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
    service_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vehicles_category
    ON vehicles(category);

CREATE INDEX IF NOT EXISTS idx_vehicles_active_category
    ON vehicles(is_active, category);

CREATE INDEX IF NOT EXISTS idx_bookings_user_created
    ON bookings(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_vehicle_dates_active
    ON bookings(vehicle_id, start_date, end_date)
    WHERE status IN ('pending', 'approved');

CREATE INDEX IF NOT EXISTS idx_maintenance_logs_vehicle
    ON maintenance_logs(vehicle_id, service_date DESC);

INSERT INTO vehicles (make, model, year, category, daily_rate)
SELECT seed.make, seed.model, seed.year, seed.category, seed.daily_rate
FROM (VALUES
    ('Toyota', 'Corolla LE', 2024, 'Sedan', 48.00),
    ('Honda', 'Civic Sport', 2023, 'Sedan', 52.00),
    ('Hyundai', 'Elantra SEL', 2024, 'Sedan', 46.00),
    ('Mazda', 'Mazda3 Select', 2023, 'Sedan', 50.00),
    ('Toyota', 'RAV4 LE', 2024, 'SUV', 68.00),
    ('Honda', 'CR-V EX', 2023, 'SUV', 66.00),
    ('Subaru', 'Forester Premium', 2024, 'SUV', 64.00),
    ('Hyundai', 'Tucson SEL', 2023, 'SUV', 62.00),
    ('BMW', '3 Series 330i', 2024, 'Luxury', 120.00),
    ('Mercedes-Benz', 'C-Class C 300', 2023, 'Luxury', 128.00),
    ('Audi', 'A4 Premium', 2024, 'Luxury', 115.00),
    ('Lexus', 'ES 350', 2023, 'Luxury', 112.00),
    ('Chrysler', 'Pacifica Touring', 2024, 'Van', 82.00),
    ('Kia', 'Carnival LX', 2023, 'Van', 78.00),
    ('Toyota', 'Sienna LE', 2024, 'Van', 88.00),
    ('Honda', 'Odyssey EX-L', 2023, 'Van', 84.00),
    ('Tesla', 'Model 3 RWD', 2024, 'Electric', 85.00),
    ('Hyundai', 'IONIQ 5 SE', 2023, 'Electric', 90.00),
    ('Kia', 'EV6 Light', 2024, 'Electric', 88.00),
    ('Nissan', 'LEAF SV Plus', 2023, 'Electric', 66.00)
) AS seed(make, model, year, category, daily_rate)
WHERE NOT EXISTS (
    SELECT 1
    FROM vehicles existing
    WHERE existing.make = seed.make
      AND existing.model = seed.model
      AND existing.year = seed.year
);

COMMIT;