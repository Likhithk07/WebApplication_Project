const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Create reservation (CUSTOMER only)
// Create reservation (CUSTOMER or ADMIN)
// Create reservation (CUSTOMER or ADMIN)
router.post('/', async (req, res) => {
  const { customer_id, guest_name, guest_contact, reservation_date, reservation_time, number_of_guests, table_number } = req.body;

  // 1. Field Validation
  const missingFields = [];
  if (!customer_id && !guest_name) missingFields.push('Guest Name / Customer ID');
  if (!reservation_date) missingFields.push('Date');
  if (!reservation_time) missingFields.push('Time');
  if (!number_of_guests) missingFields.push('Number of Guests');
  if (!table_number) missingFields.push('Table Selection');

  if (missingFields.length > 0) {
    return res.status(400).json({
      error: `Missing required fields: ${missingFields.join(', ')}`,
    });
  }

  // 2. Table & Capacity Validation
  const TABLE_CAPACITIES = {
    1: 2, 2: 2,
    3: 4, 4: 4, 5: 4, 6: 6,
    7: 6, 8: 8
  };

  if (table_number < 1 || table_number > 8) {
    return res.status(400).json({ error: 'Invalid table number. Must be between 1 and 8.' });
  }

  if (number_of_guests > TABLE_CAPACITIES[table_number]) {
    return res.status(400).json({
      error: `Table ${table_number} capacity (${TABLE_CAPACITIES[table_number]}) exceeded. Cannot seat ${number_of_guests} guests.`
    });
  }

  try {
    // 3. Past Time Validation
    // Combine date and time to check against now
    const bookingDateTime = new Date(`${reservation_date}T${reservation_time}`);
    const now = new Date();
    // Add a small buffer or just strict check? Strict check.
    if (bookingDateTime < now) {
      return res.status(400).json({ error: 'Cannot book reservations in the past.' });
    }

    // 4. Availability Check (1 Hour Overlap)
    // Overlap logic: (StartA < EndB) and (EndA > StartB)
    // existing_start < new_end AND existing_end > new_start
    // Assuming 1 hour duration

    const conflictQuery = `
      SELECT * FROM reservations 
      WHERE table_number = $1 
      AND reservation_date = $2
      AND status != 'CANCELLED'
      AND (
        (reservation_time::time, reservation_time::time + interval '1 hour') 
        OVERLAPS 
        ($3::time, $3::time + interval '1 hour')
      )
    `;

    const existing = await db.query(conflictQuery, [table_number, reservation_date, reservation_time]);

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Table is already booked during this time slot (1 hour duration).' });
    }

    const result = await db.query(
      `INSERT INTO reservations 
        (customer_id, guest_name, guest_contact, reservation_date, reservation_time, number_of_guests, table_number, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'BOOKED')
       RETURNING *`,
      [customer_id || null, guest_name || null, guest_contact || null, reservation_date, reservation_time, number_of_guests, table_number]
    );

    res.status(201).json({
      message: 'Reservation created successfully',
      reservation: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Failed to create reservation',
    });
  }
});

// Get reservations (role-based)
// Get reservations (role-based)
router.get('/', async (req, res) => {
  const { role, user_id, date, time } = req.query;

  try {
    let result;

    if (date && time) {
      // Fetch available tables check (public/customer)
      result = await db.query(
        `SELECT table_number FROM reservations 
         WHERE reservation_date = $1 
         AND reservation_time = $2 
         AND status != 'CANCELLED'`,
        [date, time]
      );
      // Return list of booked tables
      return res.json(result.rows.map(r => r.table_number));
    }

    if (role === 'CUSTOMER') {
      result = await db.query(
        `SELECT r.*, u.name as customer_name 
         FROM reservations r
         JOIN users u ON r.customer_id = u.id
         WHERE customer_id = $1
         ORDER BY reservation_date, reservation_time`,
        [user_id]
      );
    } else {
      // STAFF / ADMIN - Show all details
      // If customer_id is null, use guest_name. If customer_id exists, use u.name.
      // Use COALESCE for name. 
      // For email/contact: guest_contact or u.email.
      let query = `
        SELECT r.*, 
          COALESCE(u.name, r.guest_name) as customer_name, 
          COALESCE(u.email, r.guest_contact) as customer_email,
          s.name as staff_name 
        FROM reservations r
        LEFT JOIN users u ON r.customer_id = u.id
        LEFT JOIN users s ON r.staff_id = s.id
      `;

      query += ' ORDER BY r.reservation_date, r.reservation_time';

      result = await db.query(query);
    }

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch reservations' });
  }
});

// Assign staff to reservation
router.patch('/:id/assign', async (req, res) => {
  const { id } = req.params;
  const { staff_id } = req.body;

  try {
    const result = await db.query(
      'UPDATE reservations SET staff_id = $1 WHERE id = $2 RETURNING *',
      [staff_id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reservation not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to assign staff' });
  }
});

// Update reservation
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { reservation_date, reservation_time, number_of_guests } = req.body;

  try {
    const result = await db.query(
      `UPDATE reservations 
           SET reservation_date = $1, reservation_time = $2, number_of_guests = $3
           WHERE id = $4
           RETURNING *`,
      [reservation_date, reservation_time, number_of_guests, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Reservation not found' });
    res.json({ message: 'Reservation updated', reservation: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update reservation' });
  }
});

// Cancel reservation (update status instead of delete)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Check current status
    const statusCheck = await db.query('SELECT status FROM reservations WHERE id = $1', [id]);
    if (statusCheck.rows.length === 0) return res.status(404).json({ error: 'Reservation not found' });

    const currentStatus = statusCheck.rows[0].status;

    // If already CANCELLED, perform a permanent/hard delete
    if (currentStatus === 'CANCELLED') {
      await db.query('DELETE FROM reservations WHERE id = $1', [id]);
      return res.json({ message: 'Reservation permanently deleted' });
    }

    // Check if there's a BILLED or PAID order for this reservation
    const orderCheck = await db.query(
      `SELECT id, status FROM orders WHERE reservation_id = $1 AND status IN ('BILLED', 'PAID')`,
      [id]
    );

    if (orderCheck.rows.length > 0) {
      return res.status(400).json({
        error: `Cannot cancel reservation. Order #${orderCheck.rows[0].id} is ${orderCheck.rows[0].status}. Complete payment first.`
      });
    }

    // Cancel any associated orders that are not paid
    await db.query(
      `UPDATE orders SET status = 'CANCELLED' WHERE reservation_id = $1 AND status NOT IN ('PAID')`,
      [id]
    );

    // Update reservation status to CANCELLED instead of deleting
    const result = await db.query(
      `UPDATE reservations SET status = 'CANCELLED', cancelled_by = 'USER' WHERE id = $1 RETURNING *`,
      [id]
    );

    res.json({ message: 'Reservation cancelled', reservation: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to cancel reservation' });
  }
});

module.exports = router;
