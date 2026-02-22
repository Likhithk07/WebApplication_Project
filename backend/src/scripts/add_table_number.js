const db = require('../config/db');

async function migrate() {
    try {
        console.log('Migrating database...');
        await db.query(`
      ALTER TABLE reservations 
      ADD COLUMN IF NOT EXISTS table_number INTEGER;
    `);
        console.log('✅ Added table_number column to reservations table');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
