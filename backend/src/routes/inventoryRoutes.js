const express = require('express');
const router = express.Router();
const db = require('../config/db');

/**
 * GET /inventory
 * List all ingredients with low stock alert
 */
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM ingredients ORDER BY name');

    // Add low_stock flag
    const inventory = result.rows.map(item => ({
      ...item,
      low_stock: item.quantity < item.threshold
    }));

    res.json(inventory);
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

/**
 * POST /inventory
 * Add new ingredient
 */
router.post('/', async (req, res) => {
  const { name, quantity, threshold, unit } = req.body;

  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    const result = await db.query(
      'INSERT INTO ingredients (name, quantity, threshold, unit) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, quantity || 0, threshold || 10, unit || 'units']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add ingredient' });
  }
});

/**
 * PUT /inventory/:id
 * Update ingredient
 */
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, quantity, threshold, unit } = req.body;

  try {
    const result = await db.query(
      'UPDATE ingredients SET name = COALESCE($1, name), quantity = COALESCE($2, quantity), threshold = COALESCE($3, threshold), unit = COALESCE($4, unit) WHERE id = $5 RETURNING *',
      [name, quantity, threshold, unit, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Ingredient not found' });

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update ingredient' });
  }
});

/**
 * DELETE /inventory/:id
 * Delete ingredient
 */
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query('DELETE FROM ingredients WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Ingredient not found' });

    res.json({ message: 'Ingredient deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete ingredient' });
  }
});

module.exports = router;
