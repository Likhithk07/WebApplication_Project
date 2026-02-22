const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET / - Get all recipe links (Overview)
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT 
                m.id as menu_item_id, m.name as menu_item_name, m.category,
                i.name as ingredient_name, r.quantity_needed, i.unit
            FROM menu_items m
            LEFT JOIN recipes r ON m.id = r.menu_item_id
            LEFT JOIN ingredients i ON r.ingredient_id = i.id
            ORDER BY m.name, i.name`
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch recipe overview' });
    }
});

// GET /menu/:id/ingredients - Get ingredients for a menu item
router.get('/menu/:id/ingredients', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await db.query(
            `SELECT r.id, r.quantity_needed, i.id as ingredient_id, i.name, i.unit 
       FROM recipes r 
       JOIN ingredients i ON r.ingredient_id = i.id 
       WHERE r.menu_item_id = $1`,
            [id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch recipe' });
    }
});

// POST /menu/:id/ingredients - Add ingredient to recipe
router.post('/menu/:id/ingredients', async (req, res) => {
    const { id } = req.params;
    const { ingredient_id, quantity_needed } = req.body;

    if (!ingredient_id || !quantity_needed) {
        return res.status(400).json({ error: 'Ingredient and quantity are required' });
    }

    try {
        const result = await db.query(
            `INSERT INTO recipes (menu_item_id, ingredient_id, quantity_needed) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
            [id, ingredient_id, quantity_needed]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add ingredient to recipe' });
    }
});

// DELETE /menu/:id/ingredients/:recipeId - Remove ingredient from recipe
router.delete('/menu/:id/ingredients/:recipeId', async (req, res) => {
    const { recipeId } = req.params;
    try {
        await db.query('DELETE FROM recipes WHERE id = $1', [recipeId]);
        res.json({ message: 'Ingredient removed from recipe' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to remove ingredient' });
    }
});

module.exports = router;
