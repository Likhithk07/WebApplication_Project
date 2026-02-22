const db = require('../config/db');

async function migrate() {
    try {
        console.log('Adding status column to order_details...');

        await db.query(`
            ALTER TABLE order_details 
            ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'PENDING'
        `);

        console.log('✅ Status column added');

        // Update existing rows
        const result = await db.query(`
            UPDATE order_details SET status = 'PENDING' WHERE status IS NULL
        `);

        console.log(`✅ Updated ${result.rowCount} existing rows to PENDING status`);
        console.log('Migration complete!');

        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err.message);
        process.exit(1);
    }
}

migrate();
