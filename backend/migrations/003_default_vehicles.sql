BEGIN;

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
