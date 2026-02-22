const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware'); // Import Auth

/**
 * POST /orders
 * Create a new order for a reservation
 * Implements FR-03
 */
// Middleware to check if user is the assigned staff for the reservation (or Admin)
const checkStaffAssignment = async (req, res, next) => {
  const userId = req.user.id;
  const userRole = req.user.role;
  const { reservation_id } = req.body;
  const orderId = req.params.id; // For routes with :id

  if (userRole === 'ADMIN') return next(); // Admin can override

  try {
    let resId = reservation_id;

    // If we have orderId but not reservation_id, fetch it
    if (!resId && orderId) {
      const orderRes = await db.query('SELECT reservation_id FROM orders WHERE id = $1', [orderId]);
      if (orderRes.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
      resId = orderRes.rows[0].reservation_id;
    }

    if (!resId) return next(); // Should be handled by route validation

    const resCheck = await db.query('SELECT staff_id FROM reservations WHERE id = $1', [resId]);
    if (resCheck.rows.length === 0) return res.status(404).json({ error: 'Reservation not found' });

    if (resCheck.rows[0].staff_id !== userId) {
      return res.status(403).json({ error: 'Access denied: You are not assigned to this table.' });
    }

    next();
  } catch (err) {
    console.error("Staff check error:", err);
    res.status(500).json({ error: 'Server error during staff verification' });
  }
};

/**
 * POST /orders
 * Create a new order for a reservation
 * Enforces Exclusivity
 */
router.post('/', authMiddleware, checkStaffAssignment, async (req, res) => {
  const { reservation_id, staff_id } = req.body; // staff_id from body is redundant now if we use req.user, but let's keep it sync

  if (!reservation_id) {
    return res.status(400).json({ error: 'reservation_id is required' });
  }

  try {
    // Fetch reservation details to validate time
    const reservationCheck = await db.query(
      `SELECT reservation_date, reservation_time FROM reservations WHERE id = $1`,
      [reservation_id]
    );

    if (reservationCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Reservation not found' });
    }

    const { reservation_date, reservation_time } = reservationCheck.rows[0];

    // Combine date and time to create reservation datetime
    const reservationDateTime = new Date(`${reservation_date}T${reservation_time}`);
    const now = new Date();

    if (now < reservationDateTime) {
      return res.status(400).json({
        error: `Cannot start order before reservation time. Please wait until ${reservation_time} on ${new Date(reservation_date).toLocaleDateString()}`
      });
    }

    // Check if there is already an active order (not paid/cancelled)
    // Actually, maybe we allow multiple orders? But requirement says "maintain order list till close". 
    // Usually one active order per booking.
    const activeCheck = await db.query(
      `SELECT id FROM orders WHERE reservation_id = $1 AND status NOT IN ('PAID', 'CANCELLED')`,
      [reservation_id]
    );

    if (activeCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Active order already exists for this reservation' });
    }

    const result = await db.query(
      `INSERT INTO orders (reservation_id, staff_id, status)
       VALUES ($1, $2, 'PLACED')
       RETURNING *`,
      [reservation_id, req.user.id] // Force use of authenticated user
    );

    res.status(201).json({
      message: 'Order created successfully',
      order: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// GET all orders (Role-based access)
router.get('/', authMiddleware, async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let query;
    let params = [];

    if (role === 'STAFF' || role === 'ADMIN') {
      // Staff sees ALL orders
      query = `
        SELECT 
          o.id,
          o.status,
          o.total_amount,
          o.payment_status,
          o.created_at,
          o.reservation_id, -- Needed for frontend matching
          r.reservation_date,
          r.reservation_time,
          r.table_number,
          u.name AS customer_name,
          s.name AS staff_name
        FROM orders o
        JOIN reservations r ON o.reservation_id = r.id
        LEFT JOIN users u ON r.customer_id = u.id -- Use LEFT JOIN in case guest (no user id)
        LEFT JOIN users s ON o.staff_id = s.id
        ORDER BY o.created_at DESC
      `;
    } else {
      // Customer sees ONLY their orders
      query = `
        SELECT 
          o.id,
          o.status,
          o.total_amount,
          o.payment_status,
          o.created_at,
          o.reservation_id,
          r.reservation_date,
          r.reservation_time,
          r.table_number,
          u.name AS customer_name
        FROM orders o
        JOIN reservations r ON o.reservation_id = r.id
        JOIN users u ON r.customer_id = u.id
        WHERE u.id = $1
        ORDER BY o.created_at DESC
      `;
      params = [userId];
    }

    const result = await db.query(query, params);
    res.json({ orders: result.rows });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Failed to fetch orders',
    });
  }
});

/**
 * POST /orders/:id/items
 * Add items to order
 * Enforces Exclusivity AND Locking (Not BILLED/PAID)
 */
router.post('/:id/items', authMiddleware, checkStaffAssignment, async (req, res) => {
  const { id } = req.params;
  const { menu_item_id, quantity } = req.body;

  if (!menu_item_id || !quantity) {
    return res.status(400).json({ error: 'menu_item_id and quantity are required' });
  }

  try {
    // 0. Check Order Status (Locking)
    const orderCheck = await db.query('SELECT status FROM orders WHERE id = $1', [id]);
    if (orderCheck.rows.length === 0) return res.status(404).json({ error: 'Order not found' });

    const status = orderCheck.rows[0].status;
    if (status === 'BILLED' || status === 'PAID' || status === 'CANCELLED') {
      return res.status(400).json({ error: `Cannot add items. Order is ${status}.` });
    }

    // 1. Get item price
    const itemResult = await db.query('SELECT price FROM menu_items WHERE id = $1', [menu_item_id]);
    if (itemResult.rows.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }
    const price = itemResult.rows[0].price;
    const subtotal = price * quantity;

    // 1.5. CHECK STOCK AVAILABILITY
    const recipeCheck = await db.query(
      `SELECT r.quantity_needed, i.quantity as stock, i.name as ingredient_name
         FROM recipes r
         JOIN ingredients i ON r.ingredient_id = i.id
         WHERE r.menu_item_id = $1`,
      [menu_item_id]
    );

    for (const row of recipeCheck.rows) {
      const required = row.quantity_needed * quantity;
      if (row.stock < required) {
        return res.status(400).json({
          error: `Insufficient stock for ${row.ingredient_name}. Required: ${required}, Available: ${row.stock}`
        });
      }
    }

    // 2. Add to order_details
    await db.query(
      'INSERT INTO order_details (order_id, menu_item_id, quantity, subtotal) VALUES ($1, $2, $3, $4)',
      [id, menu_item_id, quantity, subtotal]
    );

    // 3. Update total_amount in orders
    await db.query(
      'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_details WHERE order_id = $1) WHERE id = $1',
      [id]
    );

    // 4. TRIGGER INVENTORY DEDUCTION (Recipes)
    const recipeResult = await db.query(
      'SELECT ingredient_id, quantity_needed FROM recipes WHERE menu_item_id = $1',
      [menu_item_id]
    );

    for (const row of recipeResult.rows) {
      const deduction = row.quantity_needed * quantity;
      await db.query(
        'UPDATE ingredients SET quantity = quantity - $1 WHERE id = $2',
        [deduction, row.ingredient_id]
      );
    }

    res.status(201).json({ message: 'Item added to order and inventory updated' });
  } catch (error) {
    console.error('Error adding item:', error);
    res.status(500).json({ error: 'Failed to add item' });
  }
});


// POST /orders/:id/bill - Generate Bill (Lock Order)
router.post('/:id/bill', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { role } = req.user;

  // Only staff or admin can generate bill
  if (role !== 'STAFF' && role !== 'ADMIN') {
    return res.status(403).json({ error: 'Only staff or admin can generate bills' });
  }

  try {
    // First check if order exists and has items
    const orderCheck = await db.query(
      `SELECT o.*, COUNT(od.id) as item_count 
       FROM orders o 
       LEFT JOIN order_details od ON o.id = od.order_id 
       WHERE o.id = $1 
       GROUP BY o.id`,
      [id]
    );

    if (orderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderCheck.rows[0];

    if (order.status === 'BILLED' || order.status === 'PAID') {
      return res.status(400).json({ error: `Order is already ${order.status}` });
    }

    if (order.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot bill a cancelled order' });
    }

    if (parseInt(order.item_count) === 0) {
      return res.status(400).json({ error: 'Cannot generate bill for order with no items' });
    }

    // Update status to BILLED
    const result = await db.query(
      `UPDATE orders 
       SET status = 'BILLED' 
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    res.json({ message: 'Bill generated. Order locked.', order: result.rows[0] });
  } catch (err) {
    console.error('Bill generation error:', err);
    res.status(500).json({ error: 'Failed to generate bill: ' + err.message });
  }
});

// Update order status (STAFF / ADMIN only) - General status (PREPARING, SERVED)
router.patch('/:id/status', authMiddleware, checkStaffAssignment, async (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;

  const allowedStatuses = ['PLACED', 'PREPARING', 'SERVED', 'BILLED', 'CANCELLED']; // Added BILLED just in case

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  try {
    // Check if order is billed/paid
    const orderCheck = await db.query('SELECT status FROM orders WHERE id = $1', [orderId]);
    if (orderCheck.rows.length === 0) return res.status(404).json({ error: 'Order not found' });

    const currentStatus = orderCheck.rows[0].status;
    if (currentStatus === 'BILLED' || currentStatus === 'PAID') {
      return res.status(400).json({ error: `Cannot change status. Order is ${currentStatus}.` });
    }
    const result = await db.query(
      `UPDATE orders
         SET status = $1
         WHERE id = $2
         RETURNING *`,
      [status, orderId]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    res.json({ message: 'Order status updated', order: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});


// PATCH /orders/:id/payment - Mark as Paid (Staff Only)
router.patch('/:id/payment', authMiddleware, checkStaffAssignment, async (req, res) => {
  const { status } = req.body; // 'PAID' or 'PENDING'
  const orderId = req.params.id;

  if (!['PAID', 'PENDING'].includes(status)) {
    return res.status(400).json({ error: 'Invalid payment status' });
  }

  try {
    // If paying, verify it was billed (optional but good workflow)
    // Also update main status to PAID for consistency if payment is PAID

    let query = `UPDATE orders SET payment_status = $1 WHERE id = $2 RETURNING *`;
    let params = [status, orderId];

    if (status === 'PAID') {
      query = `UPDATE orders SET payment_status = $1, status = 'PAID' WHERE id = $2 RETURNING *`;
    }

    const result = await db.query(query, params);

    if (result.rows.length === 0) return res.status(404).json({ error: 'Order not found' });

    // If paid, also mark reservation as COMPLETED
    if (status === 'PAID') {
      try {
        await db.query(
          'UPDATE reservations SET status = \'COMPLETED\' WHERE id = $1',
          [result.rows[0].reservation_id]
        );
      } catch (err) {
        console.error("Failed to update reservation status:", err);
        // Non-fatal for the order completion itself, but log it
      }
    }

    res.json({ message: 'Payment status updated', order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update payment status' });
  }
});


// PUT /orders/:id/items/:itemId - Update item quantity
router.put('/:id/items/:itemId', async (req, res) => {
  const { id, itemId } = req.params; // itemId is order_details.id NOT menu_item_id
  const { quantity } = req.body;

  if (quantity < 1) return res.status(400).json({ error: 'Quantity must be at least 1' });

  try {
    // Check if order is billed/paid
    const orderCheck = await db.query('SELECT status FROM orders WHERE id = $1', [id]);
    if (orderCheck.rows.length === 0) return res.status(404).json({ error: 'Order not found' });

    const currentStatus = orderCheck.rows[0].status;
    if (currentStatus === 'BILLED' || currentStatus === 'PAID') {
      return res.status(400).json({ error: `Cannot update items. Order is ${currentStatus}.` });
    }

    // 1. Get current details to calculate diff
    const currentRes = await db.query('SELECT menu_item_id, quantity FROM order_details WHERE id = $1', [itemId]);
    if (currentRes.rows.length === 0) return res.status(404).json({ error: 'Item not found' });

    const { menu_item_id, quantity: oldQty } = currentRes.rows[0];
    const diff = quantity - oldQty;

    if (diff === 0) return res.json({ message: 'No change' });

    // 2. Get price
    const priceRes = await db.query('SELECT price FROM menu_items WHERE id = $1', [menu_item_id]);
    const price = priceRes.rows[0].price;
    const newSubtotal = price * quantity;

    // 2.5 CHECK STOCK if adding more
    if (diff > 0) {
      const recipeCheck = await db.query(
        `SELECT r.quantity_needed, i.quantity as stock, i.name as ingredient_name
             FROM recipes r
             JOIN ingredients i ON r.ingredient_id = i.id
             WHERE r.menu_item_id = $1`,
        [menu_item_id]
      );

      for (const row of recipeCheck.rows) {
        const required = row.quantity_needed * diff;
        if (row.stock < required) {
          return res.status(400).json({
            error: `Insufficient stock for ${row.ingredient_name}. Required: ${required}, Available: ${row.stock}`
          });
        }
      }
    }

    // 3. Update order_details
    await db.query('UPDATE order_details SET quantity = $1, subtotal = $2 WHERE id = $3', [quantity, newSubtotal, itemId]);

    // 4. Update Order Total
    await db.query(
      'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_details WHERE order_id = $1) WHERE id = $1',
      [id]
    );

    // 5. Update Inventory (Diff)
    const recipeResult = await db.query(
      'SELECT ingredient_id, quantity_needed FROM recipes WHERE menu_item_id = $1',
      [menu_item_id]
    );

    for (const row of recipeResult.rows) {
      const adjustment = row.quantity_needed * diff;
      await db.query(
        'UPDATE ingredients SET quantity = quantity - $1 WHERE id = $2',
        [adjustment, row.ingredient_id]
      );
    }

    res.json({ message: 'Quantity updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update item' });
  }
});

// DELETE /orders/:id/items/:itemId - Remove item
router.delete('/:id/items/:itemId', async (req, res) => {
  const { id, itemId } = req.params;

  try {
    // Check if order is billed/paid
    const orderCheck = await db.query('SELECT status FROM orders WHERE id = $1', [id]);
    if (orderCheck.rows.length === 0) return res.status(404).json({ error: 'Order not found' });

    const currentStatus = orderCheck.rows[0].status;
    if (currentStatus === 'BILLED' || currentStatus === 'PAID') {
      return res.status(400).json({ error: `Cannot remove items. Order is ${currentStatus}.` });
    }

    // 1. Get details to restore inventory
    const currentRes = await db.query('SELECT menu_item_id, quantity FROM order_details WHERE id = $1', [itemId]);
    if (currentRes.rows.length === 0) return res.status(404).json({ error: 'Item not found' });

    const { menu_item_id, quantity } = currentRes.rows[0];

    // 2. Delete from order_details
    await db.query('DELETE FROM order_details WHERE id = $1', [itemId]);

    // 3. Update Order Total
    await db.query(
      'UPDATE orders SET total_amount = (SELECT COALESCE(SUM(subtotal), 0) FROM order_details WHERE order_id = $1) WHERE id = $1',
      [id]
    );

    // 4. Restore Inventory
    const recipeResult = await db.query(
      'SELECT ingredient_id, quantity_needed FROM recipes WHERE menu_item_id = $1',
      [menu_item_id]
    );

    for (const row of recipeResult.rows) {
      const restoreAmount = row.quantity_needed * quantity;
      await db.query(
        'UPDATE ingredients SET quantity = quantity + $1 WHERE id = $2',
        [restoreAmount, row.ingredient_id]
      );
    }

    res.json({ message: 'Item removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// DELETE /orders/:id - Delete an order (ADMIN only)
router.delete('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { role } = req.user;

  // Only admins can delete orders
  if (role !== 'ADMIN') {
    return res.status(403).json({ error: 'Only admins can delete orders' });
  }

  try {
    // First delete order_details
    await db.query('DELETE FROM order_details WHERE order_id = $1', [id]);

    // Then delete the order
    const result = await db.query('DELETE FROM orders WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ message: 'Order deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete order' });
  }
});

// GET /orders/:id - Get Order Details (Items + Info)
router.get('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const orderResult = await db.query(
      `SELECT o.id, o.status, o.total_amount, o.payment_status, o.created_at, o.reservation_id, u.name as customer_name, s.name as staff_name
       FROM orders o
       JOIN reservations r ON o.reservation_id = r.id
       LEFT JOIN users u ON r.customer_id = u.id
       LEFT JOIN users s ON o.staff_id = s.id
       WHERE o.id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemsResult = await db.query(
      `SELECT od.id, od.quantity, od.subtotal, od.status, m.name, m.price
       FROM order_details od
       JOIN menu_items m ON od.menu_item_id = m.id
       WHERE od.order_id = $1`,
      [id]
    );

    res.json({
      order: orderResult.rows[0],
      items: itemsResult.rows,
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ error: 'Failed to fetch order details' });
  }
});

// GET /orders/:id/bill - Generate Bill (View)
router.get('/:id/bill', async (req, res) => {
  const { id } = req.params;

  try {
    const orderResult = await db.query(
      `SELECT o.id, o.status, o.total_amount, o.payment_status, o.created_at, u.name as customer_name
       FROM orders o
       JOIN reservations r ON o.reservation_id = r.id
       JOIN users u ON r.customer_id = u.id
       WHERE o.id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemsResult = await db.query(
      `SELECT od.id, od.quantity, od.subtotal, od.status, m.name, m.price
       FROM order_details od
       JOIN menu_items m ON od.menu_item_id = m.id
       WHERE od.order_id = $1`,
      [id]
    );

    res.json({
      order: orderResult.rows[0],
      items: itemsResult.rows,
    });
  } catch (error) {
    console.error('Error generating bill:', error);
    res.status(500).json({ error: 'Failed to generate bill' });
  }
});

// PATCH /orders/:orderId/items/:itemId/status - Update item status
router.patch('/:orderId/items/:itemId/status', authMiddleware, async (req, res) => {
  const { orderId, itemId } = req.params;
  const { status } = req.body;

  const allowedStatuses = ['PENDING', 'PREPARING', 'READY', 'SERVED'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid item status. Allowed: PENDING, PREPARING, READY, SERVED' });
  }

  try {
    // Update the item status
    const result = await db.query(
      `UPDATE order_details SET status = $1 WHERE id = $2 AND order_id = $3 RETURNING *`,
      [status, itemId, orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order item not found' });
    }

    // Auto-compute order status based on all item statuses
    const itemsResult = await db.query(
      `SELECT status FROM order_details WHERE order_id = $1`,
      [orderId]
    );

    const items = itemsResult.rows;
    let newOrderStatus = null;

    // Compute order status logic:
    // - If any item is PENDING or PREPARING -> PREPARING
    // - If all items are READY -> READY
    // - If all items are SERVED -> SERVED
    const allServed = items.every(i => i.status === 'SERVED');
    const allReady = items.every(i => i.status === 'READY' || i.status === 'SERVED');
    const anyPreparing = items.some(i => i.status === 'PENDING' || i.status === 'PREPARING');

    if (allServed) {
      newOrderStatus = 'SERVED';
    } else if (allReady) {
      newOrderStatus = 'READY';
    } else if (anyPreparing) {
      newOrderStatus = 'PREPARING';
    }

    // Update order status if computed
    if (newOrderStatus) {
      await db.query(
        `UPDATE orders SET status = $1 WHERE id = $2 AND status NOT IN ('BILLED', 'PAID', 'CANCELLED')`,
        [newOrderStatus, orderId]
      );
    }

    // Return updated item and order status
    const orderResult = await db.query(`SELECT * FROM orders WHERE id = $1`, [orderId]);

    res.json({
      message: 'Item status updated',
      item: result.rows[0],
      order: orderResult.rows[0]
    });
  } catch (error) {
    console.error('Error updating item status:', error);
    res.status(500).json({ error: 'Failed to update item status' });
  }
});

module.exports = router;

