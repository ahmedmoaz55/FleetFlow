import express from 'express';
import multer from 'multer';
import pool from '../config/db.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();
const validStatuses = new Set(['available', 'maintenance']);
const vehicleColumns = `
  id, make, model, year, plate_number, category, daily_rate, mileage,
  transmission, fuel_type, quantity, is_active, status, created_at,
  image_data IS NOT NULL AS has_image
`;
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedImageTypes.has(file.mimetype)) {
      callback(new Error('Choose a JPEG, PNG, or WebP image.'));
      return;
    }
    callback(null, true);
  },
});

function handleImageUpload(req, res, next) {
  uploadImage.single('image')(req, res, (error) => {
    if (!error) {
      next();
      return;
    }
    const tooLarge = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE';
    res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? 'Image must be 5 MB or smaller.' : error.message,
    });
  });
}

function detectImageType(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

router.get('/', async (req, res) => {
  try {
    const { category, search, sortBy = 'id', order = 'ASC' } = req.query;
    const pageNum = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
    const params = [];
    let query = `SELECT ${vehicleColumns} FROM vehicles WHERE is_active = TRUE`;
    let countQuery = 'SELECT COUNT(*) FROM vehicles WHERE is_active = TRUE';
    let paramIndex = 1;

    if (category && category !== 'All') {
      query += ` AND category = $${paramIndex}`;
      countQuery += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex += 1;
    }

    if (search) {
      query += ` AND (make ILIKE $${paramIndex} OR model ILIKE $${paramIndex})`;
      countQuery += ` AND (make ILIKE $${paramIndex} OR model ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex += 1;
    }

    const validSortColumns = ['daily_rate', 'year', 'make', 'id'];
    const sortCol = validSortColumns.includes(sortBy) ? sortBy : 'id';
    const sortOrder = String(order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    query += ` ORDER BY ${sortCol} ${sortOrder} LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;

    const result = await pool.query(query, [...params, limitNum, (pageNum - 1) * limitNum]);
    const countResult = await pool.query(countQuery, params);
    const total = Number.parseInt(countResult.rows[0].count, 10);

    res.json({
      vehicles: result.rows,
      total,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/admin', protect, adminOnly, async (_req, res) => {
  try {
    const result = await pool.query(`SELECT ${vehicleColumns} FROM vehicles ORDER BY id DESC`);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load fleet inventory', error: err.message });
  }
});

router.post('/', protect, adminOnly, handleImageUpload, async (req, res) => {
  const {
    make, model, year, plate_number, category, daily_rate, mileage,
    transmission, fuel_type, quantity,
  } = req.body;
  const imageMimeType = req.file ? detectImageType(req.file.buffer) : null;
  const parsedYear = Number(year);
  const parsedRate = Number(daily_rate);
  const parsedMileage = Number(mileage ?? 0);
  const parsedQuantity = Number(quantity ?? 1);

  if (!String(make ?? '').trim() || !String(model ?? '').trim()
    || !Number.isInteger(parsedYear) || parsedYear < 1886 || parsedYear > 2200
    || !Number.isFinite(parsedRate) || parsedRate < 0
    || !Number.isInteger(parsedMileage) || parsedMileage < 0
    || !Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
    return res.status(400).json({ message: 'Enter valid vehicle details and a stock quantity of zero or more' });
  }
  if (req.file && imageMimeType !== req.file.mimetype) {
    return res.status(400).json({ message: 'The uploaded file is not a valid JPEG, PNG, or WebP image.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO vehicles
        (make, model, year, plate_number, category, daily_rate, mileage,
         transmission, fuel_type, image_data, image_mime_type, quantity)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING ${vehicleColumns}`,
      [
        String(make).trim(), String(model).trim(), parsedYear,
        String(plate_number ?? '').trim() || null, String(category ?? 'Sedan').trim(),
        parsedRate, parsedMileage, String(transmission ?? 'Automatic').trim(),
        String(fuel_type ?? 'Petrol').trim(), req.file?.buffer ?? null,
        imageMimeType, parsedQuantity,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'That plate number is already in the fleet' });
    }
    res.status(500).json({ message: 'Failed to add vehicle', error: err.message });
  }
});

router.get('/:id/image', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT image_data, image_mime_type FROM vehicles WHERE id = $1',
      [req.params.id]
    );
    if (!result.rows.length || !result.rows[0].image_data) {
      return res.status(404).json({ message: 'Vehicle image not found' });
    }
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'public, max-age=300');
    res.type(result.rows[0].image_mime_type).send(result.rows[0].image_data);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load vehicle image', error: err.message });
  }
});

router.put('/:id/image', protect, adminOnly, handleImageUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Choose a vehicle photo to upload.' });
  }

  const imageMimeType = detectImageType(req.file.buffer);
  if (imageMimeType !== req.file.mimetype) {
    return res.status(400).json({ message: 'The uploaded file is not a valid JPEG, PNG, or WebP image.' });
  }

  try {
    const result = await pool.query(
      `UPDATE vehicles
       SET image_data = $2, image_mime_type = $3
       WHERE id = $1
       RETURNING ${vehicleColumns}`,
      [req.params.id, req.file.buffer, imageMimeType]
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update vehicle photo', error: err.message });
  }
});

router.patch('/:id/restore', protect, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE vehicles SET is_active = TRUE WHERE id = $1 RETURNING ${vehicleColumns}`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Failed to restore vehicle', error: err.message });
  }
});

router.patch('/:id', protect, adminOnly, async (req, res) => {
  const { quantity, daily_rate, status } = req.body;
  const parsedQuantity = quantity === undefined ? undefined : Number(quantity);
  const parsedRate = daily_rate === undefined ? undefined : Number(daily_rate);

  if ((parsedQuantity !== undefined && (!Number.isInteger(parsedQuantity) || parsedQuantity < 0))
    || (parsedRate !== undefined && (!Number.isFinite(parsedRate) || parsedRate < 0))
    || (status !== undefined && !validStatuses.has(status))) {
    return res.status(400).json({ message: 'Enter a valid quantity, daily rate, or vehicle status' });
  }

  try {
    const result = await pool.query(
      `UPDATE vehicles
       SET quantity = COALESCE($2, quantity),
           daily_rate = COALESCE($3, daily_rate),
           status = COALESCE($4, status)
       WHERE id = $1
       RETURNING ${vehicleColumns}`,
      [req.params.id, parsedQuantity ?? null, parsedRate ?? null, status ?? null]
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update vehicle', error: err.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE vehicles SET is_active = FALSE WHERE id = $1 AND is_active = TRUE RETURNING ${vehicleColumns}`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: 'Active vehicle not found' });
    }
    res.json({ message: 'Vehicle removed from the public fleet', vehicle: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove vehicle', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${vehicleColumns} FROM vehicles WHERE id = $1 AND is_active = TRUE`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
