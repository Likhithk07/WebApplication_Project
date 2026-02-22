const db = require('../config/db');
const bcrypt = require('bcrypt');

async function seedUsers() {
    try {
        console.log('Seeding users...');

        // 1. Create Admin
        const adminPass = await bcrypt.hash('admin123', 10);
        const adminCheck = await db.query("SELECT * FROM users WHERE email = 'admin@dineflow.com'");
        if (adminCheck.rows.length === 0) {
            await db.query(
                "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)",
                ['Admin User', 'admin@dineflow.com', adminPass, 'ADMIN']
            );
            console.log('✅ Admin created: admin@dineflow.com / admin123');
        } else {
            console.log('ℹ️ Admin already exists');
        }

        // 2. Create Staff
        const staffPass = await bcrypt.hash('staff123', 10);
        const staffCheck = await db.query("SELECT * FROM users WHERE email = 'staff@dineflow.com'");
        if (staffCheck.rows.length === 0) {
            await db.query(
                "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)",
                ['Staff User', 'staff@dineflow.com', staffPass, 'STAFF']
            );
            console.log('✅ Staff created: staff@dineflow.com / staff123');
        } else {
            console.log('ℹ️ Staff already exists');
        }

        process.exit(0);
    } catch (err) {
        console.error('Failed to seed users:', err);
        process.exit(1);
    }
}

seedUsers();
