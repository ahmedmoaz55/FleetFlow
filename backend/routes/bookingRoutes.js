import express from 'express';
import pool from '../config/db.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, async (req, res) => {
  const { vehicle_id, start_date, end_date } = req.body;
  const user_id = req.user.id;

  try {
    const start = new Date(start_date);
    const end = new Date(end_date);
    const diffTime = end - start;
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (days <= 0) {
      return res.status(400).json({ message: 'End date must be on or after start date' });
    }

    const vehicleRes = await pool.query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    const vehicle = vehicleRes.rows[0];

    if (vehicle.status === 'maintenance') {
      return res.status(400).json({ message: 'Vehicle is currently under maintenance' });
    }

    const conflictCheck = await pool.query(
      `SELECT id FROM bookings 
       WHERE vehicle_id = $1 
       AND status IN ('pending', 'approved')
       AND NOT (end_date < $2 OR start_date > $3)`,
      [vehicle_id, start_date, end_date]
    );

    if (conflictCheck.rows.length > 0) {
      return res.status(409).json({ message: 'Vehicle is already booked for the selected dates' });
    }

    const total_cost = (days * parseFloat(vehicle.daily_rate)).toFixed(2);

    const newBooking = await pool.query(
      `INSERT INTO bookings (user_id, vehicle_id, start_date, end_date, total_cost, status)
       VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING *`,
      [user_id, vehicle_id, start_date, end_date, total_cost]
    );

    res.status(201).json(newBooking.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Booking failed', error: err.message });
  }
});

router.get('/my', protect, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, v.make, v.model, v.plate_number, v.image_url, v.daily_rate
       FROM bookings b
       JOIN vehicles v ON b.vehicle_id = v.id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load bookings', error: err.message });
  }
});

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, u.name AS customer_name, u.email AS customer_email, v.make, v.model, v.plate_number
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN vehicles v ON b.vehicle_id = v.id
       ORDER BY b.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load all bookings', error: err.message });
  }
});

router.patch('/:id/status', protect, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const bookingRes = await client.query('SELECT * FROM bookings WHERE id = $1', [id]);
    if (bookingRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = bookingRes.rows[0];

    if (req.user.role !== 'admin') {
      if (booking.user_id !== req.user.id || status !== 'cancelled' || booking.status !== 'pending') {
        await client.query('ROLLBACK');
        return res.status(403).json({ message: 'Unauthorized booking action' });
      }
    }

    const updatedBooking = await client.query(
      'UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (status === 'approved') {
      await client.query("UPDATE vehicles SET status = 'rented' WHERE id = $1", [booking.vehicle_id]);
    } else if (status === 'completed' || status === 'cancelled') {
      await client.query("UPDATE vehicles SET status = 'available' WHERE id = $1", [booking.vehicle_id]);
    }

    await client.query('COMMIT');
    res.json(updatedBooking.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Failed to update booking status', error: err.message });
  } finally {
    client.release();
  }
});

router.get('/analytics/summary', protect, adminOnly, async (req, res) => {
  try {
    const fleetStats = await pool.query(`
      SELECT 
        COUNT(*) AS total_vehicles,
        COUNT(*) FILTER (WHERE status = 'available') AS available_vehicles,
        COUNT(*) FILTER (WHERE status = 'rented') AS rented_vehicles,
        COUNT(*) FILTER (WHERE status = 'maintenance') AS maintenance_vehicles
      FROM vehicles
    `);

    const revenueStats = await pool.query(`
      SELECT 
        COALESCE(SUM(total_cost) FILTER (WHERE status IN ('approved', 'completed')), 0) AS total_revenue,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending_bookings,
        COUNT(*) AS total_bookings
      FROM bookings
    `);

    const maintenanceCost = await pool.query(`
      SELECT COALESCE(SUM(cost), 0) AS total_maintenance_cost FROM maintenance_logs
    `);

    res.json({
      fleet: fleetStats.rows[0],
      bookings: revenueStats.rows[0],
      maintenanceCost: maintenanceCost.rows[0].total_maintenance_cost,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load analytics', error: err.message });
  }
});

export default router;
