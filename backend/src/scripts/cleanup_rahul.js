const db = require('../config/db');

async function cleanup() {
    try {
        console.log('Searching for debeee reservation...');

        const resResult = await db.query(`
      SELECT r.id, COALESCE(u.name, r.guest_name) as customer_name 
      FROM reservations r
      LEFT JOIN users u ON r.customer_id = u.id
      WHERE (r.guest_name ILIKE '%debeee%' OR u.name ILIKE '%debeee%')
    `);

        if (resResult.rows.length === 0) {
            console.log('No reservation found for debeee');
            process.exit(0);
        }

        const reservationId = resResult.rows[0].id;
        console.log(`Found reservation ID: ${reservationId} for ${resResult.rows[0].customer_name}`);

        const orderResult = await db.query('SELECT id FROM orders WHERE reservation_id = $1', [reservationId]);

        if (orderResult.rows.length === 0) {
            console.log('No orders found for this reservation.');
        } else {
            for (const order of orderResult.rows) {
                console.log(`Deleting order_details for order ${order.id}...`);
                await db.query('DELETE FROM order_details WHERE order_id = $1', [order.id]);

                console.log(`Deleting order ${order.id}...`);
                await db.query('DELETE FROM orders WHERE id = $1', [order.id]);
            }
            console.log(`Deleted ${orderResult.rows.length} order(s) and their details.`);
        }

        // Delete the reservation itself
        console.log(`Deleting reservation ${reservationId}...`);
        await db.query('DELETE FROM reservations WHERE id = $1', [reservationId]);

        console.log('Cleanup complete!');
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

cleanup();
