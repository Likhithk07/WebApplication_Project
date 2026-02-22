const db = require('../config/db');

async function initDb() {
  try {
    console.log('Initializing database tables...');

    // 0. Create Users Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ users table created');

    // 0.5 Create Reservations Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS reservations (
        id SERIAL PRIMARY KEY,
        customer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        guest_name VARCHAR(100),
        guest_contact VARCHAR(100),
        reservation_date DATE NOT NULL,
        reservation_time TIME NOT NULL,
        number_of_guests INTEGER NOT NULL,
        table_number INTEGER NOT NULL,
        status VARCHAR(20) DEFAULT 'BOOKED',
        cancelled_by VARCHAR(20),
        staff_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ reservations table created');

    // 0.8 Create Orders Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        reservation_id INTEGER REFERENCES reservations(id) ON DELETE CASCADE,
        staff_id INTEGER REFERENCES users(id),
        status VARCHAR(20) DEFAULT 'PLACED',
        total_amount DECIMAL(10, 2) DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ orders table created');

    // 1. Create Menu Items Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS menu_items (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        available BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ menu_items table created');

    // 2. Create Order Details Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS order_details (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        menu_item_id INTEGER REFERENCES menu_items(id),
        quantity INTEGER NOT NULL DEFAULT 1,
        subtotal DECIMAL(10, 2) NOT NULL,
        status VARCHAR(20) DEFAULT 'PENDING'
      );
    `);
    console.log('✅ order_details table created');

    // 3. Create Ingredients Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS ingredients (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
        threshold INTEGER NOT NULL DEFAULT 10,
        unit VARCHAR(20) DEFAULT 'units'
      );
    `);
    console.log('✅ ingredients table created');

    // 4. Create Recipes Table
    await db.query(`
      CREATE TABLE IF NOT EXISTS recipes (
        id SERIAL PRIMARY KEY,
        menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE CASCADE,
        ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE CASCADE,
        quantity_needed INTEGER NOT NULL
      );
    `);
    console.log('✅ recipes table created');

    // --- SEEDING DATA ---

    // 5. Seed Users
    const userCheck = await db.query('SELECT COUNT(*) FROM users');
    if (parseInt(userCheck.rows[0].count) === 0) {
      console.log('Seeding users...');
      await db.query(`
        INSERT INTO users (id, name, email, password, role) VALUES
        (1, 'Admin User', 'admin@dineflow.com', '$2b$10$WC5YXw28lB4uFxQ4nk1Ggu9FERQQF0SmJzHKvW9C5OVkHVLBLRZeq', 'ADMIN'),
        (2, 'Staff-1', 'staff@dineflow.com', '$2b$10$urUBeDzh1EpbijWyA8v5HuYAI.JHNVgRnOoaW4Q5Cpfr6nZbz2CLK', 'STAFF'),
        (10, 'Customer-1', 'deb@dineflow.com', '$2b$10$7ndGpK91o2R4VoZ93avW4.vweEb2AF/0tj4bUaAYRzTCoK71pTihq', 'CUSTOMER');
        SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
      `);
    }

    // 6. Seed Menu Items
    const menuCheck = await db.query('SELECT COUNT(*) FROM menu_items');
    if (parseInt(menuCheck.rows[0].count) === 0) {
      console.log('Seeding menu items...');
      await db.query(`
        INSERT INTO menu_items (id, name, category, price, available) VALUES
        (1, 'Margherita Pizza', 'Main Course', 12.00, true),
        (2, 'Pepperoni Pizza', 'Main Course', 14.50, true),
        (3, 'Caesar Salad', 'Appetizer', 8.00, true),
        (4, 'Garlic Bread', 'Appetizer', 5.50, true),
        (5, 'Coke', 'Beverage', 2.50, true),
        (6, 'Orange Juice', 'Beverage', 4.00, true),
        (7, 'Chocolate Cake', 'Dessert', 6.00, true),
        (8, 'Tiramisu', 'Dessert', 7.50, true);
        SELECT setval('menu_items_id_seq', (SELECT MAX(id) FROM menu_items));
      `);
    }

    // 7. Seed Ingredients
    const ingCheck = await db.query('SELECT COUNT(*) FROM ingredients');
    if (parseInt(ingCheck.rows[0].count) === 0) {
      console.log('Seeding ingredients...');
      await db.query(`
        INSERT INTO ingredients (id, name, quantity, threshold, unit) VALUES
        (1, 'Pizza Dough', 47, 5, 'units'),
        (2, 'Mozzarella Cheese', 49, 5, 'units'),
        (3, 'Tomato Sauce', 49, 5, 'units'),
        (4, 'Pepperoni', 20, 5, 'units'),
        (5, 'Lettuce', 23, 5, 'units'),
        (6, 'Croutons', 33, 5, 'units'),
        (7, 'Coke Can', 97, 10, 'units'),
        (8, 'Orange', 40, 5, 'units'),
        (9, 'Flour', 30, 5, 'units'),
        (10, 'Chocolate', 20, 5, 'units');
        SELECT setval('ingredients_id_seq', (SELECT MAX(id) FROM ingredients));
      `);
    }

    // 8. Seed Recipes
    const recipeCheck = await db.query('SELECT COUNT(*) FROM recipes');
    if (parseInt(recipeCheck.rows[0].count) === 0) {
      console.log('Seeding recipes...');
      await db.query(`
        INSERT INTO recipes (menu_item_id, ingredient_id, quantity_needed) VALUES
        (1, 1, 1), (1, 2, 1), (1, 3, 1),
        (2, 1, 1), (2, 2, 1), (2, 3, 1), (2, 4, 1),
        (3, 5, 1), (3, 6, 1),
        (4, 1, 1),
        (5, 7, 1),
        (6, 8, 2),
        (7, 9, 1), (7, 10, 1),
        (8, 9, 1), (8, 10, 1), (8, 2, 1);
      `);
    }

    // 9. Seed Reservations
    const resCheck = await db.query('SELECT COUNT(*) FROM reservations');
    if (parseInt(resCheck.rows[0].count) === 0) {
      console.log('Seeding reservations...');
      await db.query(`
        INSERT INTO reservations (id, customer_id, guest_name, guest_contact, reservation_date, reservation_time, number_of_guests, status, table_number, staff_id) VALUES
        (9, 10, NULL, NULL, '2026-02-07', '17:25:00', 3, 'BOOKED', 3, 2),
        (10, NULL, 'Ra', '7897897897', '2026-02-07', '17:22:00', 2, 'CANCELLED', 2, NULL);
        SELECT setval('reservations_id_seq', (SELECT MAX(id) FROM reservations));
      `);
    }

    // 10. Seed Orders
    const orderCheck = await db.query('SELECT COUNT(*) FROM orders');
    if (parseInt(orderCheck.rows[0].count) === 0) {
      console.log('Seeding orders...');
      await db.query(`
        INSERT INTO orders (id, reservation_id, staff_id, status, total_amount) VALUES
        (9, 9, 2, 'PAID', 13.00);
        SELECT setval('orders_id_seq', (SELECT MAX(id) FROM orders));
      `);
    }

    // 11. Seed Order Details
    const detailCheck = await db.query('SELECT COUNT(*) FROM order_details');
    if (parseInt(detailCheck.rows[0].count) === 0) {
      console.log('Seeding order details...');
      await db.query(`
        INSERT INTO order_details (id, order_id, menu_item_id, quantity, subtotal, status) VALUES
        (10, 9, 3, 1, 8.00, 'SERVED'),
        (11, 9, 5, 1, 2.50, 'SERVED'),
        (12, 9, 5, 1, 2.50, 'SERVED');
        SELECT setval('order_details_id_seq', (SELECT MAX(id) FROM order_details));
      `);
    }

    console.log('Database initialization complete');
    process.exit(0);
  } catch (error) {
    console.error('Initialization failed:', error);
    process.exit(1);
  }
}

initDb();
