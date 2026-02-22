const dotenv = require('dotenv');
dotenv.config(); // defaults to .env in cwd (backend/)
const db = require('./src/config/db');

async function test() {
    try {
        const res = await db.query('SELECT * FROM orders ORDER BY id DESC LIMIT 1');
        if (res.rows.length === 0) {
            console.log("No orders found");
            return;
        }
        const orderId = res.rows[0].id;
        console.log(`Testing Order ID: ${orderId}, Total: ${res.rows[0].total_amount}`);

        const items = await db.query(`
       SELECT od.id, od.quantity, od.subtotal, m.name, m.price
       FROM order_details od
       JOIN menu_items m ON od.menu_item_id = m.id
       WHERE od.order_id = $1
    `, [orderId]);

        console.log("Items found:", items.rows.length);
        console.log(items.rows);

        // Check if order_details exist raw
        const rawDetails = await db.query('SELECT * FROM order_details WHERE order_id = $1', [orderId]);
        console.log("Raw order_details count:", rawDetails.rows.length);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

test();
