const db = require('../config/db');

async function addCancelledByColumn() {
    try {
        console.log('Adding cancelled_by column to reservations table...');

        await db.query(`
      ALTER TABLE reservations 
      ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(20);
    `);

        console.log('✅ cancelled_by column added successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error adding column:', error);
        process.exit(1);
    }
}

addCancelledByColumn();
