import { readFile } from 'node:fs/promises';
import pool from '../config/db.js';

const imageAssets = {
  Sedan: new URL('../assets/default-vehicles/sedan.jpg', import.meta.url),
  SUV: new URL('../assets/default-vehicles/suv.jpg', import.meta.url),
  Luxury: new URL('../assets/default-vehicles/luxury.jpg', import.meta.url),
  Van: new URL('../assets/default-vehicles/van.jpg', import.meta.url),
  Electric: new URL('../assets/default-vehicles/electric.jpg', import.meta.url),
};

const starterVehicles = [
  ['Toyota', 'Corolla LE', 2024, 'Sedan'],
  ['Honda', 'Civic Sport', 2023, 'Sedan'],
  ['Hyundai', 'Elantra SEL', 2024, 'Sedan'],
  ['Mazda', 'Mazda3 Select', 2023, 'Sedan'],
  ['Toyota', 'RAV4 LE', 2024, 'SUV'],
  ['Honda', 'CR-V EX', 2023, 'SUV'],
  ['Subaru', 'Forester Premium', 2024, 'SUV'],
  ['Hyundai', 'Tucson SEL', 2023, 'SUV'],
  ['BMW', '3 Series 330i', 2024, 'Luxury'],
  ['Mercedes-Benz', 'C-Class C 300', 2023, 'Luxury'],
  ['Audi', 'A4 Premium', 2024, 'Luxury'],
  ['Lexus', 'ES 350', 2023, 'Luxury'],
  ['Chrysler', 'Pacifica Touring', 2024, 'Van'],
  ['Kia', 'Carnival LX', 2023, 'Van'],
  ['Toyota', 'Sienna LE', 2024, 'Van'],
  ['Honda', 'Odyssey EX-L', 2023, 'Van'],
  ['Tesla', 'Model 3 RWD', 2024, 'Electric'],
  ['Hyundai', 'IONIQ 5 SE', 2023, 'Electric'],
  ['Kia', 'EV6 Light', 2024, 'Electric'],
  ['Nissan', 'LEAF SV Plus', 2023, 'Electric'],
];

const matchedStarterPhotos = new Map([
  ['Honda|Civic Sport|2023|Sedan', 'Sedan'],
  ['Toyota|Sienna LE|2024|Van', 'Van'],
]);

const imagesByCategory = new Map(
  await Promise.all(
    Object.entries(imageAssets).map(async ([category, assetPath]) => [
      category,
      await readFile(assetPath),
    ])
  )
);

const client = await pool.connect();
try {
  await client.query('BEGIN');
  let removedCount = 0;
  let restoredCount = 0;
  for (const [make, model, year, category] of starterVehicles) {
    const imageData = imagesByCategory.get(category);
    const matchedImageCategory = matchedStarterPhotos.get(`${make}|${model}|${year}|${category}`);
    if (matchedImageCategory) {
      const result = await client.query(
        `UPDATE vehicles
         SET image_data = $5, image_mime_type = 'image/jpeg'
         WHERE make = $1 AND model = $2 AND year = $3 AND category = $4
           AND image_data IS NULL`,
        [make, model, year, category, imagesByCategory.get(matchedImageCategory)]
      );
      restoredCount += result.rowCount;
      continue;
    }

    const result = await client.query(
      `UPDATE vehicles
       SET image_data = NULL, image_mime_type = NULL
       WHERE make = $1 AND model = $2 AND year = $3 AND category = $4
         AND image_data = $5`,
      [make, model, year, category, imageData]
    );
    removedCount += result.rowCount;
  }
  await client.query('COMMIT');
  console.log(`Removed ${removedCount} mismatched photo(s); assigned ${restoredCount} model-matched photo(s).`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
