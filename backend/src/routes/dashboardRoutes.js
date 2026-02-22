const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /dashboard/stats - Get dashboard statistics for admin
router.get('/stats', async (req, res) => {
    try {
        // Get today's date in local format
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        // 1. Low Stock Alerts (ingredients below threshold)
        const lowStockResult = await db.query(`
      SELECT name, quantity, threshold 
      FROM ingredients 
      WHERE quantity <= threshold
      ORDER BY quantity ASC
    `);

        // 2. Today's Reservations Count
        const reservationsResult = await db.query(`
      SELECT 
        COUNT(*) FILTER (WHERE status != 'CANCELLED') as total,
        COUNT(*) FILTER (WHERE status = 'BOOKED') as booked,
        COUNT(*) FILTER (WHERE status = 'CANCELLED') as cancelled
      FROM reservations 
      WHERE reservation_date = $1
    `, [today]);

        // 3. Today's Sales (total from PAID orders)
        const salesResult = await db.query(`
      SELECT 
        COALESCE(SUM(o.total_amount), 0) as total_sales,
        COUNT(*) as paid_orders
      FROM orders o
      JOIN reservations r ON o.reservation_id = r.id
      WHERE r.reservation_date = $1 AND o.status = 'PAID'
    `, [today]);

        // 4. Active Orders (not PAID/CANCELLED)
        const activeOrdersResult = await db.query(`
      SELECT COUNT(*) as count
      FROM orders o
      JOIN reservations r ON o.reservation_id = r.id
      WHERE r.reservation_date = $1 AND o.status NOT IN ('PAID', 'CANCELLED')
    `, [today]);

        // 5. Total Guests Today
        const guestsResult = await db.query(`
      SELECT COALESCE(SUM(number_of_guests), 0) as total_guests
      FROM reservations 
      WHERE reservation_date = $1 AND status != 'CANCELLED'
    `, [today]);

        // 6. Popular Menu Items (top 5 ordered today)
        const popularItemsResult = await db.query(`
      SELECT m.name, SUM(od.quantity) as total_ordered
      FROM order_details od
      JOIN menu_items m ON od.menu_item_id = m.id
      JOIN orders o ON od.order_id = o.id
      JOIN reservations r ON o.reservation_id = r.id
      WHERE r.reservation_date = $1
      GROUP BY m.id, m.name
      ORDER BY total_ordered DESC
      LIMIT 5
    `, [today]);

        // 7. Revenue by Category
        const categoryRevenueResult = await db.query(`
      SELECT m.category, COALESCE(SUM(od.subtotal), 0) as revenue
      FROM order_details od
      JOIN menu_items m ON od.menu_item_id = m.id
      JOIN orders o ON od.order_id = o.id
      JOIN reservations r ON o.reservation_id = r.id
      WHERE r.reservation_date = $1 AND o.status = 'PAID'
      GROUP BY m.category
      ORDER BY revenue DESC
    `, [today]);

        res.json({
            lowStock: lowStockResult.rows,
            reservations: reservationsResult.rows[0],
            sales: salesResult.rows[0],
            activeOrders: parseInt(activeOrdersResult.rows[0].count),
            totalGuests: parseInt(guestsResult.rows[0].total_guests),
            popularItems: popularItemsResult.rows,
            categoryRevenue: categoryRevenueResult.rows,
            date: today
        });

    } catch (err) {
        console.error('Dashboard stats error:', err);
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
});

module.exports = router;
