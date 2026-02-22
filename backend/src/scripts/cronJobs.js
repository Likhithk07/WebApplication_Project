const db = require('../config/db');

function startReservationCleanup() {
    console.log('Starting reservation cleanup job...');

    // Run immediately on start
    checkAndCancelReservations();

    // Then run every minute
    setInterval(checkAndCancelReservations, 60 * 1000);
}

async function checkAndCancelReservations() {
    try {
        // Cancel reservations that are:
        // 1. Status is 'BOOKED'
        // 2. Date is in the past OR (Date is today AND Time is more than 20 mins ago)
        // 3. No associated order exists

        const query = `
            UPDATE reservations
            SET status = 'CANCELLED', cancelled_by = 'SYSTEM'
            WHERE status = 'BOOKED'
            AND (
                reservation_date < CURRENT_DATE
                OR (
                    reservation_date = CURRENT_DATE
                    AND reservation_time <= (LOCALTIME - INTERVAL '20 minutes')
                )
            )
            AND id NOT IN (SELECT reservation_id FROM orders WHERE reservation_id IS NOT NULL)
            RETURNING id, customer_id, reservation_time;
        `;

        const result = await db.query(query);

        if (result.rowCount > 0) {
            console.log(`Auto-cancelled ${result.rowCount} no-show reservations.`);
        }
    } catch (error) {
        console.error('Error in reservation cleanup job:', error);
    }
}

module.exports = { startReservationCleanup };
