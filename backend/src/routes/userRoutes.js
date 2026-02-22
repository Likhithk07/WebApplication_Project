const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcrypt');

// Create user (Admin / Staff / Customer)
const authMiddleware = require('../middleware/authMiddleware');

// Public: Register Customer
router.post('/', async (req, res) => {
  const { name, email, password } = req.body;
  // Force role to CUSTOMER for public signup
  const role = 'CUSTOMER';

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Password Validation
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number.'
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email, hashedPassword, role]
    );
    res.status(201).json({ message: 'User created successfully', user: result.rows[0] });
  } catch (error) {
    console.error(error);
    if (error.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Protected: Admin Create User (Staff/Admin)
router.post('/create-staff', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied: Admins only' });
  }

  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Password Validation
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number.'
    });
  }

  // Ensure only valid roles
  if (!['STAFF', 'ADMIN'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role for staff creation' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email, hashedPassword, role]
    );
    res.status(201).json({ message: 'Staff user created successfully', user: result.rows[0] });
  } catch (error) {
    console.error(error);
    if (error.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Protected: Admin List Users
router.get('/', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied' });
  }

  try {
    const result = await db.query('SELECT id, name, email, role FROM users ORDER BY role, name');
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Protected: Admin Update User
router.patch('/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { id } = req.params;
  const { name, email, password, role } = req.body;

  try {
    // 1. Check if user exists
    const checkUser = await db.query('SELECT * FROM users WHERE id = $1', [id]);
    if (checkUser.rows.length === 0) return res.status(404).json({ error: 'User not found' });

    let query = 'UPDATE users SET name = $1, email = $2, role = $3';
    let params = [name, email, role];

    // 2. Handle Password update if provided
    if (password && password.trim() !== '') {
      // Password Validation
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
      if (!passwordRegex.test(password)) {
        return res.status(400).json({
          error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number.'
        });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      query += ', password = $4 WHERE id = $5';
      params.push(hashedPassword, id);
    } else {
      query += ' WHERE id = $4';
      params.push(id);
    }

    const result = await db.query(query + ' RETURNING id, name, email, role', params);
    res.json({ message: 'User updated successfully', user: result.rows[0] });

  } catch (error) {
    console.error(error);
    if (error.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Protected: Admin Delete User
router.delete('/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { id } = req.params;

  // Prevent deleting self (optional safety)
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete yourself' });
  }

  try {
    await db.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

module.exports = router;
