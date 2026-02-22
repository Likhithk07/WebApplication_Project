const db = require('../config/db');

async function migrate() {
    try {
        console.log('Migrating database for guest reservations...');

        // Make customer_id nullable
        await db.query(`
            ALTER TABLE reservations 
            ALTER COLUMN customer_id DROP NOT NULL;
        `);
        console.log('✅ Made customer_id nullable');

        // Add guest_name column
        await db.query(`
            ALTER TABLE reservations 
            ADD COLUMN IF NOT EXISTS guest_name VARCHAR(255);
        `);
        console.log('✅ Added guest_name column');

        // Add guest_contact column
        await db.query(`
            ALTER TABLE reservations 
            ADD COLUMN IF NOT EXISTS guest_contact VARCHAR(255);
        `);
        console.log('✅ Added guest_contact column');

        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
