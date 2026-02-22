const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const userRoutes = require('./routes/userRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const orderRoutes = require('./routes/orderRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const authRoutes = require('./routes/authRoutes');





const authMiddleware = require('./middleware/authMiddleware');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Public Routes
app.use('/auth', authRoutes);
app.use('/menu', require('./routes/menuRoutes')); // Public access to view menu
app.use('/users', userRoutes); // Public for signup (POST /), protected for others inside the router or we handle it there

// Protected Routes
app.use('/reservations', authMiddleware, reservationRoutes);
app.use('/orders', authMiddleware, orderRoutes);
app.use('/inventory', authMiddleware, inventoryRoutes);
app.use('/recipes', authMiddleware, require('./routes/recipeRoutes'));
app.use('/dashboard', authMiddleware, require('./routes/dashboardRoutes'));






// Root test route
app.get('/', (req, res) => {
  res.send('DineFlow backend is running');
});

// Database connection test route
app.get('/db-test', async (req, res) => {
  try {
    const result = await db.query('SELECT NOW()');
    res.status(200).json({
      message: 'Database connected successfully',
      timestamp: result.rows[0],
    });
  } catch (error) {
    console.error('Database connection error:', error);
    res.status(500).json({
      error: 'Database connection failed',
    });
  }
});

module.exports = app;
