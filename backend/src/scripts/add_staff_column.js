const db = require('../config/db');

async function addStaffColumn() {
    try {
        // Check if column exists
        const checkQuery = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='reservations' AND column_name='staff_id';
    `;
        const checkRes = await db.query(checkQuery);

        if (checkRes.rows.length === 0) {
            console.log('Adding staff_id column to reservations table...');
            await db.query(`
        ALTER TABLE reservations 
        ADD COLUMN staff_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
      `);
            console.log('Successfully added staff_id column.');
        } else {
            console.log('staff_id column already exists.');
        }

        process.exit(0);
    } catch (err) {
        console.error('Error adding column:', err);
        process.exit(1);
    }
}

addStaffColumn();
