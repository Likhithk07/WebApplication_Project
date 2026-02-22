import React, { useState, useEffect } from 'react';
import api from '../services/api';
import './AdminReservationDashboard.css'; // Reuse existing styles
import MenuSelect from './MenuSelect';
import EditOrderModal from './EditOrderModal';

const StaffDashboard = ({ user }) => {
    const [reservations, setReservations] = useState([]);
    const [activeTableIds, setActiveTableIds] = useState(new Set());
    const [completedTableIds, setCompletedTableIds] = useState(new Set());
    const [selectedTable, setSelectedTable] = useState(null);
    const [showMenu, setShowMenu] = useState(false);
    const [activeOrder, setActiveOrder] = useState(null); // The order ID for the active table
    const [orderItems, setOrderItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const TABLE_CONFIG = {
        1: 2, 2: 2,
        3: 4, 4: 4, 5: 4, 6: 6,
        7: 6, 8: 8
    };
    const TOTAL_TABLES = 8;
    const tables = Array.from({ length: TOTAL_TABLES }, (_, i) => i + 1);

    useEffect(() => {
        if (user) {
            fetchReservations();
        }
        const interval = setInterval(fetchReservations, 15000); // Poll for updates
        return () => clearInterval(interval);
    }, [user]);

    const fetchOrderDetails = async (orderId) => {
        console.log("Fetching details for Order:", orderId);
        if (!orderId) return;
        setLoading(true);
        setError(null);
        try {
            const res = await api.get(`/orders/${orderId}`);
            console.log("Order details received:", res.data);
            setOrderItems(res.data.items || []);
            // setActiveOrder(res.data.order);
        } catch (err) {
            console.error("Failed to fetch order details", err);
            setError("Failed to load order items. Please try refreshing.");
        } finally {
            setLoading(false);
        }
    };

    // Trigger fetch details when activeOrder changes
    useEffect(() => {
        if (activeOrder) {
            fetchOrderDetails(activeOrder.id);
        } else {
            setOrderItems([]);
        }
    }, [activeOrder?.id, activeOrder?.status]);

    const fetchReservations = async () => {
        try {
            const [resResponse, ordResponse] = await Promise.all([
                api.get('/reservations'),
                api.get('/orders')
            ]);

            // Filter for today's reservations (using local date, not UTC)
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            const activeRes = resResponse.data.filter(r => {
                // Parse the reservation date - handles both "YYYY-MM-DD" and ISO strings
                const rDateObj = new Date(r.reservation_date);
                const rDate = `${rDateObj.getFullYear()}-${String(rDateObj.getMonth() + 1).padStart(2, '0')}-${String(rDateObj.getDate()).padStart(2, '0')}`;
                return rDate === today && r.status !== 'CANCELLED';
            });
            setReservations(activeRes);

            // Identify active orders (not PAID/CANCELLED) to mark tables as Occupied vs Reserved
            const activeOrders = ordResponse.data.orders.filter(o => o.status !== 'PAID' && o.status !== 'CANCELLED');
            const activeResIds = new Set(activeOrders.map(o => o.reservation_id));
            const completedOrders = ordResponse.data.orders.filter(o => o.status === 'PAID');
            const completedResIds = new Set(completedOrders.map(o => o.reservation_id));

            setActiveTableIds(activeResIds);
            setCompletedTableIds(completedResIds);

        } catch (err) {
            console.error("Failed to fetch data", err);
        }
    };

    const handleAssign = async (reservationId) => {
        try {
            setLoading(true);
            await api.patch(`/reservations/${reservationId}/assign`, { staff_id: user.id });
            await fetchReservations();
            alert("Table assigned to you!");
        } catch (err) {
            console.error(err);
            alert("Failed to assign table");
        } finally {
            setLoading(false);
        }
    };

    const handleTableClick = async (tableNum) => {
        const res = reservations.find(r => r.table_number === tableNum);
        if (!res) return; // Vacant

        setSelectedTable(res);

        // Check for existing order
        try {
            // We need to find an active order for this reservation
            // Logic: Get all orders, filter by reservation_id
            const ordersRes = await api.get('/orders');
            const existingOrder = ordersRes.data.orders.find(o => o.reservation_id === res.id && o.status !== 'PAID' && o.status !== 'CANCELLED');

            // If the reservation is already completed or paid, don't show the modal data
            if (res.status === 'COMPLETED' || ordersRes.data.orders.some(o => o.reservation_id === res.id && o.status === 'PAID')) {
                setSelectedTable(null);
                return;
            }

            if (existingOrder) {
                setActiveOrder(existingOrder);
            } else {
                setActiveOrder(null);
            }
        } catch (err) {
            console.error("Error fetching orders", err);
        }
    };

    const createOrder = async () => {
        if (!selectedTable) return;

        // Find reservation ID
        const res = reservations.find(r => r.table_number === selectedTable.table_number);
        if (!res) {
            alert("No reservation found for this table");
            return;
        }

        try {
            const response = await api.post('/orders', {
                reservation_id: res.id,
                staff_id: user.id
            });
            setActiveOrder(response.data.order);
            // Refresh reservations/status
            setActiveTableIds(prev => new Set(prev).add(res.id));
        } catch (err) {
            alert(err.response?.data?.error || "Failed to start order");
        }
    };

    const handleBatchAdd = async (items) => {
        if (!activeOrder) return;
        try {
            // Process all items sequentially
            for (const item of items) {
                await api.post(`/orders/${activeOrder.id}/items`, {
                    menu_item_id: item.id,
                    quantity: item.quantity
                });
            }
            setShowMenu(false);
            // Refresh order details to see new total and items
            fetchOrderDetails(activeOrder.id);
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.error || "Failed to add items");
        }
    };

    const updateOrderStatus = async (status) => {
        if (!activeOrder) return;
        try {
            const res = await api.patch(`/orders/${activeOrder.id}/status`, { status });
            setActiveOrder(res.data.order);
            // fetchOrderDetails will trigger via useEffect or we can call explicitly
        } catch (err) {
            alert("Failed to update status");
        }
    };

    const generateBill = async () => {
        if (!activeOrder) return;
        if (!window.confirm("Generate Bill? This will lock the order from further items.")) return;
        try {
            const res = await api.post(`/orders/${activeOrder.id}/bill`);
            setActiveOrder(res.data.order);
        } catch (err) {
            console.error(err);
            alert("Failed to generate bill");
        }
    };

    const markPaid = async () => {
        if (!activeOrder) return;
        if (!window.confirm("Mark order as PAID? This will close the table workflow.")) return;
        try {
            await api.patch(`/orders/${activeOrder.id}/payment`, { status: 'PAID' });
            await fetchData();
            setActiveOrder(null);
            setSelectedTable(null);
        } catch (err) {
            console.error(err);
            alert("Failed to mark paid");
        }
    };

    const myTables = reservations.filter(r => r.staff_id === user.id && r.status !== 'COMPLETED' && !completedTableIds.has(r.id));

    return (
        <div className="admin-dashboard"> {/* Reusing dashboard layout styles */}
            <div className="dashboard-sidebar">
                <div className="sidebar-header">
                    <h3 style={{ color: 'white', margin: 0 }}>My Tables ({myTables.length})</h3>
                </div>
                <div className="guest-list">
                    <div className="list-section">
                        {myTables.length === 0 ? (
                            <p style={{ padding: '20px', color: '#ccc' }}>No tables assigned.</p>
                        ) : (
                            myTables.map(r => (
                                <div key={r.id} className="guest-card" onClick={() => handleTableClick(r.table_number)} style={{ cursor: 'pointer', borderLeft: '4px solid var(--primary-color)' }}>
                                    <div className="time">{r.reservation_time.slice(0, 5)}</div>
                                    <div className="details">
                                        <div className="name">Table {r.table_number}</div>
                                        <div className="sub-info">{r.customer_name}</div>
                                    </div>
                                    <div className="status" style={{ fontSize: '0.8rem', color: '#ccc' }}>
                                        Click to Manage
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <div className="dashboard-main">
                <div className="top-bar">
                    <h2>Staff Floor Dashboard</h2>
                    <div className="user-info" style={{ color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div>Logged in as: <strong>{user.name}</strong></div>
                    </div>
                </div>

                <div className="tables-grid">
                    {tables.map(tNum => {
                        const res = reservations.find(r => r.table_number === tNum && r.status !== 'COMPLETED' && !completedTableIds.has(r.id));
                        const isMine = res?.staff_id === user.id;
                        const isAssigned = !!res?.staff_id;
                        const hasActiveOrder = res && activeTableIds.has(res.id);

                        let statusClass = 'vacant';
                        if (res) {
                            if (hasActiveOrder) statusClass = 'order-active';
                            else if (isMine) statusClass = 'occupied mine'; // Kept 'mine' logic but order-active takes precedence visually or we combine? 
                            // Actually, user wants 'Occupied' for order started. 
                            // Let's make 'order-active' the class for "Order Started". 
                            // 'occupied' was the yellow one.
                            // If isMine, we might want to keep the border or something, but let's prioritize the status color.
                            else if (isAssigned) statusClass = 'occupied assigned';
                            else statusClass = 'occupied unassigned';

                            if (isMine && !hasActiveOrder) statusClass = 'occupied mine';
                            if (hasActiveOrder) statusClass = 'order-active'; // Strict override
                        }

                        return (
                            <div key={tNum} className={`table-card ${statusClass}`} onClick={() => handleTableClick(tNum)}>
                                <div className="table-header">
                                    <span className="t-name">T{tNum}</span>
                                    {isMine && <span className="badge-highlight">MY TABLE</span>}
                                </div>
                                <div className="table-body">
                                    {res ? (
                                        <>
                                            <div className="guest-name">{res.customer_name}</div>
                                            <div className="guest-status">
                                                {res.number_of_guests} Guests
                                                {isAssigned ? (
                                                    <div style={{ fontSize: '0.75rem', marginTop: '4px', opacity: 0.8 }}>
                                                        Staff: {res.staff_name || 'Assigned'}
                                                    </div>
                                                ) : (
                                                    <button
                                                        className="btn btn-sm"
                                                        style={{ marginTop: '5px', background: 'var(--primary-color)', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}
                                                        onClick={(e) => { e.stopPropagation(); handleAssign(res.id); }}
                                                        disabled={loading}
                                                    >
                                                        Assign to Me
                                                    </button>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="vacant-text">Vacant</div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {selectedTable && (
                <div className="modal-overlay" onClick={() => setSelectedTable(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Table {selectedTable.table_number} - {selectedTable.customer_name}</h3>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                {activeOrder && (
                                    <button
                                        className="btn btn-sm btn-secondary"
                                        onClick={() => fetchOrderDetails(activeOrder.id)}
                                        title="Refresh Order Details"
                                    >
                                        🔄
                                    </button>
                                )}
                                <button className="close-btn" onClick={() => setSelectedTable(null)}>&times;</button>
                            </div>
                        </div>
                        <div className="modal-body">
                            <div className="order-actions">
                                {!activeOrder ? (
                                    <div style={{ textAlign: 'center', padding: '20px' }}>
                                        <p>No active order for this table.</p>
                                        {selectedTable.staff_id === user.id ? (
                                            <button className="btn btn-primary" onClick={createOrder}>Start New Order</button>
                                        ) : (
                                            <div className="alert alert-warning">
                                                You must be assigned to this table to take orders.
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                            <h4>Order #{activeOrder.id}</h4>
                                            <span className={`status-badge ${activeOrder.status}`}>{activeOrder.status}</span>
                                        </div>

                                        {/* Exclusivity Check for Actions */}
                                        {selectedTable.staff_id === user.id ? (
                                            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                                                {/* Add Items - Only if not BILLED or PAID */}
                                                {['PLACED', 'PREPARING', 'SERVED'].includes(activeOrder.status) && (
                                                    <button className="btn" onClick={() => setShowMenu(true)}>+ Add Items</button>
                                                )}

                                                {/* Send to Kitchen */}
                                                {activeOrder.status === 'PLACED' && (
                                                    <button className="btn btn-secondary" onClick={() => updateOrderStatus('PREPARING')}>Send to Kitchen</button>
                                                )}

                                                {/* Serve */}
                                                {activeOrder.status === 'PREPARING' && (
                                                    <button className="btn btn-success" onClick={() => updateOrderStatus('SERVED')}>Mark Served</button>
                                                )}

                                                {/* Generate Bill - If Served (or active) and not yet Billed */}
                                                {['SERVED', 'PREPARING', 'PLACED'].includes(activeOrder.status) && (
                                                    <button className="btn btn-warning" onClick={() => generateBill()}>📄 Generate Bill</button>
                                                )}

                                                {/* Mark Paid - Only if BILLED */}
                                                {activeOrder.status === 'BILLED' && (
                                                    <button
                                                        className="btn btn-success"
                                                        onClick={() => markPaid()}
                                                        style={{ background: '#059669' }}
                                                    >
                                                        💰 Mark Paid
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="alert alert-warning" style={{ marginBottom: '1rem' }}>
                                                View Only: You are not assigned to this table.
                                            </div>
                                        )}

                                        {/* Order Items List */}
                                        <div style={{ marginTop: '1rem', marginBottom: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
                                            <h5>Ordered Items</h5>
                                            {loading ? <p>Loading items...</p> : error ? <p className="text-danger">{error}</p> : orderItems.length === 0 ? (
                                                <p className="text-muted">No items yet.</p>
                                            ) : (
                                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                                    <thead>
                                                        <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                            <th style={{ textAlign: 'left', padding: '5px' }}>Item</th>
                                                            <th style={{ textAlign: 'center', padding: '5px' }}>Qty</th>
                                                            <th style={{ textAlign: 'right', padding: '5px' }}>Price</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Object.values(orderItems.reduce((acc, item) => {
                                                            if (!acc[item.name]) {
                                                                acc[item.name] = { ...item, quantity: 0, subtotal: 0 };
                                                            }
                                                            acc[item.name].quantity += Number(item.quantity);
                                                            acc[item.name].subtotal += Number(item.subtotal);
                                                            return acc;
                                                        }, {})).map(item => (
                                                            <tr key={item.name} style={{ borderBottom: '1px solid #eee' }}>
                                                                <td style={{ padding: '5px' }}>{item.name}</td>
                                                                <td style={{ textAlign: 'center', padding: '5px' }}>{item.quantity}</td>
                                                                <td style={{ textAlign: 'right', padding: '5px' }}>${parseFloat(item.subtotal).toFixed(2)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            )}
                                        </div>

                                        <p style={{ textAlign: 'right', fontSize: '1.2rem', marginTop: '10px' }}>
                                            <strong>Total: ${activeOrder.total_amount || '0.00'}</strong>
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showMenu && (
                <MenuSelect
                    onAddItems={handleBatchAdd}
                    onCancel={() => {
                        setShowMenu(false);
                        // Ideally refresh order details here
                    }}
                />
            )}
        </div>
    );
};

export default StaffDashboard;
