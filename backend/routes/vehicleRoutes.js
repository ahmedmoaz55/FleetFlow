import express from 'express';
import pool from '../config/db.js';

const router = express.Router();

// GET /api/vehicles - Fetch vehicles with category filtering, search, sorting, and pagination
router.get('/', async (req, res) => {
  try {
    const { category, search, sortBy = 'id', order = 'ASC', page = 1, limit = 6 } = req.query;
    
    let query = 'SELECT * FROM vehicles WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) FROM vehicles WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // 1. Category Filter
    if (category && category !== 'All') {
      query += ` AND category = $${paramIndex}`;
      countQuery += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    // 2. Search Query (matches make or model)
    if (search) {
      query += ` AND (make ILIKE $${paramIndex} OR model ILIKE $${paramIndex})`;
      countQuery += ` AND (make ILIKE $${paramIndex} OR model ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // 3. Sorting (whitelist safe column names)
    const validSortColumns = ['daily_rate', 'year', 'make', 'id'];
    const sortCol = validSortColumns.includes(sortBy) ? sortBy : 'id';
    const sortOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    query += ` ORDER BY ${sortCol} ${sortOrder}`;

    // 4. Pagination (Limit & Offset)
    const limitNum = parseInt(limit) || 6;
    const pageNum = parseInt(page) || 1;
    const offset = (pageNum - 1) * limitNum;

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limitNum, offset);

    // Execute queries
    const vehiclesResult = await pool.query(query, params);
    const countResult = await pool.query(countQuery, params.slice(0, paramIndex - 1));
    const totalVehicles = parseInt(countResult.rows[0].count);

    res.json({
      vehicles: vehiclesResult.rows,
      total: totalVehicles,
      currentPage: pageNum,
      totalPages: Math.ceil(totalVehicles / limitNum)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/vehicles/:id - Fetch single vehicle by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM vehicles WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;