const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /menu - List all menu items
router.get('/', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM menu_items WHERE available = TRUE ORDER BY category, name');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching menu:', error);
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
});

const authMiddleware = require('../middleware/authMiddleware');

// POST /menu - Create new menu item (Admin only)
router.post('/', authMiddleware, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });

    const { name, category, price } = req.body;

    if (!name || !category || !price) {
        return res.status(400).json({ error: 'Name, category, and price are required' });
    }

    try {
        const result = await db.query(
            'INSERT INTO menu_items (name, category, price) VALUES ($1, $2, $3) RETURNING *',
            [name, category, price]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating menu item:', error);
        res.status(500).json({ error: 'Failed to create menu item' });
    }
});

// DELETE /menu/:id - Delete menu item (Admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });

    const { id } = req.params;

    try {
        await db.query('DELETE FROM menu_items WHERE id = $1', [id]);
        res.json({ message: 'Menu item deleted' });
    } catch (error) {
        console.error('Error deleting menu item:', error);
        res.status(500).json({ error: 'Failed to delete menu item' });
    }
});

module.exports = router;
