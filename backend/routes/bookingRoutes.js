import express from 'express';
import pool from '../config/db.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();
const activeStatuses = ['pending', 'approved'];

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function rentalDays(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
  const end = new Date(`${endDate}T00:00:00.000Z`).getTime();
  return Math.floor((end - start) / 86400000) + 1;
}

router.post('/', protect, async (req, res) => {
  const { start_date, end_date } = req.body;
  const requestedItems = Array.isArray(req.body.items)
    ? req.body.items
    : req.body.vehicle_id
      ? [{ vehicle_id: req.body.vehicle_id, quantity: req.body.quantity ?? 1 }]
      : [];

  if (!isValidDate(start_date) || !isValidDate(end_date) || end_date < start_date) {
    return res.status(400).json({ message: 'Choose a valid rental start and end date' });
  }

  const quantities = new Map();
  for (const item of requestedItems) {
    const vehicleId = Number(item.vehicle_id);
    const quantity = Number(item.quantity ?? 1);
    if (!Number.isInteger(vehicleId) || vehicleId < 1 || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Each cart item must have a valid vehicle and quantity' });
    }
    quantities.set(vehicleId, (quantities.get(vehicleId) ?? 0) + quantity);
  }

  if (!quantities.size) {
    return res.status(400).json({ message: 'Your cart is empty' });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const currentDate = await client.query('SELECT CURRENT_DATE::text AS today');
    if (start_date < currentDate.rows[0].today) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(400).json({ message: 'Rental dates cannot start before today' });
    }

    const vehicleIds = [...quantities.keys()].sort((a, b) => a - b);
    const vehiclesResult = await client.query(
      `SELECT * FROM vehicles
       WHERE id = ANY($1::int[])
       ORDER BY id
       FOR UPDATE`,
      [vehicleIds]
    );
    if (vehiclesResult.rows.length !== vehicleIds.length) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(404).json({ message: 'One or more vehicles are no longer available' });
    }

    const days = rentalDays(start_date, end_date);
    const createdBookings = [];
    for (const vehicle of vehiclesResult.rows) {
      const requestedQuantity = quantities.get(vehicle.id);
      if (!vehicle.is_active || vehicle.status === 'maintenance') {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return res.status(409).json({ message: `${vehicle.make} ${vehicle.model} is not available for booking` });
      }

      const reservedResult = await client.query(
        `SELECT COALESCE(SUM(quantity), 0)::int AS reserved
         FROM bookings
         WHERE vehicle_id = $1
           AND status = ANY($2::text[])
           AND NOT (end_date < $3::date OR start_date > $4::date)`,
        [vehicle.id, activeStatuses, start_date, end_date]
      );
      const available = Number(vehicle.quantity) - reservedResult.rows[0].reserved;
      if (requestedQuantity > available) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return res.status(409).json({
          message: `Only ${Math.max(0, available)} ${vehicle.make} ${vehicle.model} unit(s) remain for those dates`,
        });
      }

      const totalCost = (Number(vehicle.daily_rate) * days * requestedQuantity).toFixed(2);
      const bookingResult = await client.query(
        `INSERT INTO bookings
          (user_id, vehicle_id, start_date, end_date, quantity, total_cost, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')
         RETURNING *`,
        [req.user.id, vehicle.id, start_date, end_date, requestedQuantity, totalCost]
      );
      createdBookings.push(bookingResult.rows[0]);
    }

    await client.query('COMMIT');
    transactionStarted = false;
    res.status(201).json({ bookings: createdBookings });
  } catch (err) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }
    res.status(500).json({ message: 'Booking failed', error: err.message });
  } finally {
    client.release();
  }
});

router.get('/my', protect, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, v.make, v.model, v.plate_number, v.daily_rate,
              v.image_data IS NOT NULL AS has_image
       FROM bookings b
       JOIN vehicles v ON b.vehicle_id = v.id
       WHERE b.user_id = $1
         AND b.history_hidden_at IS NULL
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load bookings', error: err.message });
  }
});

router.post('/my/clear-closed', protect, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE bookings
       SET history_hidden_at = CURRENT_TIMESTAMP
       WHERE user_id = $1
         AND status IN ('cancelled', 'completed')
         AND history_hidden_at IS NULL`,
      [req.user.id]
    );
    res.json({ clearedCount: result.rowCount });
  } catch (err) {
    res.status(500).json({ message: 'Failed to clear closed bookings from history', error: err.message });
  }
});

router.get('/', protect, adminOnly, async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, u.name AS customer_name, u.email AS customer_email,
              v.make, v.model, v.plate_number, v.daily_rate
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
  const { status } = req.body;
  const allowedStatuses = new Set(['approved', 'cancelled', 'completed']);
  if (!allowedStatuses.has(status)) {
    return res.status(400).json({ message: 'Invalid booking status' });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;
    const bookingResult = await client.query(
      'SELECT * FROM bookings WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );
    if (!bookingResult.rows.length) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = bookingResult.rows[0];
    const isAdmin = req.user.role === 'admin';
    const customerCanCancel = !isAdmin
      && booking.user_id === req.user.id
      && booking.status === 'pending'
      && status === 'cancelled';
    const adminCanTransition = isAdmin && (
      (booking.status === 'pending' && ['approved', 'cancelled'].includes(status))
      || (booking.status === 'approved' && ['cancelled', 'completed'].includes(status))
    );
    if (!customerCanCancel && !adminCanTransition) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(403).json({ message: 'You are not allowed to change this booking' });
    }

    const updated = await client.query(
      'UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    await client.query('COMMIT');
    transactionStarted = false;
    res.json(updated.rows[0]);
  } catch (err) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }
    res.status(500).json({ message: 'Failed to update booking status', error: err.message });
  } finally {
    client.release();
  }
});

router.get('/analytics/summary', protect, adminOnly, async (_req, res) => {
  try {
    const fleetStats = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE is_active = TRUE) AS total_vehicles,
        COALESCE(SUM(quantity) FILTER (WHERE is_active = TRUE), 0) AS fleet_units,
        COUNT(*) FILTER (WHERE is_active = TRUE AND status = 'available' AND quantity > 0) AS available_vehicles,
        COUNT(*) FILTER (WHERE is_active = TRUE AND status = 'maintenance') AS maintenance_vehicles
      FROM vehicles
    `);
    const bookingStats = await pool.query(`
      SELECT
        COALESCE(SUM(total_cost) FILTER (WHERE status IN ('approved', 'completed')), 0) AS total_revenue,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending_bookings,
        COUNT(*) AS total_bookings
      FROM bookings
    `);
    const maintenanceCost = await pool.query(
      'SELECT COALESCE(SUM(cost), 0) AS total_maintenance_cost FROM maintenance_logs'
    );

    res.json({
      fleet: fleetStats.rows[0],
      bookings: bookingStats.rows[0],
      maintenanceCost: maintenanceCost.rows[0].total_maintenance_cost,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load analytics', error: err.message });
  }
});

export default router;
