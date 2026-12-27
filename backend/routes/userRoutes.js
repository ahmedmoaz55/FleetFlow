import express from 'express';
import pool from '../config/db.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, adminOnly, async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, license_number, created_at
       FROM users
       ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load users', error: err.message });
  }
});

export default router;
