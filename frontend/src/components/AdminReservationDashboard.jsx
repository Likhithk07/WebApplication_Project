import React, { useState, useEffect } from 'react';
import api from '../services/api';
import AdminCreateReservationModal from './AdminCreateReservationModal';
import MenuSelect from './MenuSelect';
import './AdminReservationDashboard.css';

const AdminReservationDashboard = ({ user }) => {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [reservations, setReservations] = useState([]);
    const [activeTableIds, setActiveTableIds] = useState(new Set());
    const [completedTableIds, setCompletedTableIds] = useState(new Set());
    const [stats, setStats] = useState({
        totalGuests: 0,
        occupiedTables: 0,
        capacity: 0,
        avgWait: '15 min'
    });
    const [showModal, setShowModal] = useState(false);
    const [reservationToEdit, setReservationToEdit] = useState(null);
    const [selectedTable, setSelectedTable] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('RESERVATION'); // RENAMED from just visual buttons
    const [cancelledReservations, setCancelledReservations] = useState([]); // Separate state for cancelled

    // Order Management State
    const [activeOrder, setActiveOrder] = useState(null);
    const [showMenu, setShowMenu] = useState(false);
    const [orderItems, setOrderItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [allOrders, setAllOrders] = useState([]); // For the Orders Tab
    const [orderSearchTerm, setOrderSearchTerm] = useState('');

    const handleTableClick = async (tableNum) => {
        setSelectedTable(tableNum);
        setActiveOrder(null);
        setOrderItems([]);

        // We do NOT auto-load activeOrder anymore.
        // User must drill down from the list.
    };

    // Table Config matching the modal
    const TABLE_CONFIG = {
        1: 2, 2: 2,
        3: 4, 4: 4, 5: 4, 6: 6,
        7: 6, 8: 8
    };
    const TOTAL_TABLES = 8;
    const TOTAL_CAPACITY = Object.values(TABLE_CONFIG).reduce((a, b) => a + b, 0);

    useEffect(() => {
        if (user) {
            fetchReservations();
        }
    }, [selectedDate, user]);

    const fetchReservations = async () => {
        // Correctly format selectedDate to Local YYYY-MM-DD
        const formattedDate = new Date(selectedDate.getTime() - (selectedDate.getTimezoneOffset() * 60000)).toISOString().split('T')[0];

        try {
            const [resResponse, ordResponse] = await Promise.all([
                api.get('/reservations', { params: { role: user?.role || 'ADMIN' } }),
                api.get('/orders')
            ]);

            const allRes = resResponse.data;

            // Filter by selected date (comparing local dates)
            const daysRes = allRes.filter(r => {
                const rD = new Date(r.reservation_date);
                const rDateString = new Date(rD.getTime() - (rD.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
                return rDateString === formattedDate && r.status !== 'CANCELLED';
            });

            // Also get cancelled reservations for the same date
            const cancelledRes = allRes.filter(r => {
                const rD = new Date(r.reservation_date);
                const rDateString = new Date(rD.getTime() - (rD.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
                return rDateString === formattedDate && r.status === 'CANCELLED';
            });

            setReservations(daysRes);
            setCancelledReservations(cancelledRes);
            calculateStats(daysRes, new Set()); // No orders fetch yet

            // Identify active orders for TODAY's reservations
            // Only strictly needed if we want to highlight based on order existence.
            // Admin might look at future dates, where orders don't exist yet.
            // So we only highlight if the order is linked to a reservation in currently viewed list? 
            // Actually, backend orders might be old. We should filter orders that are active NOW.
            setAllOrders(ordResponse.data.orders);
            const activeOrders = ordResponse.data.orders.filter(o => o.status !== 'PAID' && o.status !== 'CANCELLED');
            const activeResIds = new Set(activeOrders.map(o => o.reservation_id));
            setActiveTableIds(activeResIds);

            // Track completed orders (PAID)
            const completedOrders = ordResponse.data.orders.filter(o => o.status === 'PAID');
            const completedResIds = new Set(completedOrders.map(o => o.reservation_id));
            setCompletedTableIds(completedResIds);
            calculateStats(daysRes, completedResIds);

        } catch (err) {
            console.error("Failed to fetch reservations", err);
        }
    };

    const calculateStats = (dayRes, completedResIds = new Set()) => {
        const activeRes = dayRes.filter(r => r.status !== 'COMPLETED' && !completedResIds.has(r.id));
        const guests = activeRes.reduce((sum, r) => sum + r.number_of_guests, 0);
        const occupied = new Set(activeRes.map(r => r.table_number)).size;

        setStats({
            totalGuests: guests,
            occupiedTables: occupied,
            capacity: Math.round((guests / TOTAL_CAPACITY) * 100),
            avgWait: '20 min'
        });
    };

    const handleDateChange = (days) => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() + days);
        setSelectedDate(newDate);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this reservation?')) {
            try {
                await api.delete(`/reservations/${id}`);
                fetchReservations();
            } catch (err) {
                console.error("Failed to delete", err);
                alert("Failed to delete reservation");
            }
        }
    };

    const handleEdit = (reservation) => {
        setReservationToEdit(reservation);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setReservationToEdit(null);
    };

    // --- Order Management Functions ---

    const fetchOrderDetails = async (orderId) => {
        try {
            const res = await api.get(`/orders/${orderId}`);
            if (res.data.order) {
                setActiveOrder(res.data.order); // Correctly set the order object
            }
            if (res.data.items) {
                setOrderItems(res.data.items);
            }
        } catch (err) {
            console.error("Failed to fetch order details", err);
        }
    };

    const createOrder = async () => {
        const res = reservations.find(r => r.table_number === selectedTable);
        if (!res) {
            alert("No reservation found for this table.");
            return;
        }
        try {
            const response = await api.post('/orders', {
                reservation_id: res.id,
                staff_id: user.id // Admin creating it
            });
            setActiveOrder(response.data.order);
            setActiveTableIds(prev => new Set(prev).add(res.id));
            fetchOrderDetails(response.data.order.id);
        } catch (err) {
            console.error(err);
            alert("Failed to create order");
        }
    };

    const handleBatchAdd = async (items) => {
        if (!activeOrder) return;
        try {
            for (const item of items) {
                await api.post(`/orders/${activeOrder.id}/items`, {
                    menu_item_id: item.id,
                    quantity: item.quantity
                });
            }
            setShowMenu(false);
            fetchOrderDetails(activeOrder.id);
        } catch (err) {
            console.error(err);
            alert("Failed to add items");
        }
    };

    const updateOrderStatus = async (status) => {
        if (!activeOrder) return;
        try {
            await api.patch(`/orders/${activeOrder.id}/status`, { status });
            fetchOrderDetails(activeOrder.id);
        } catch (err) {
            alert("Failed to update status");
        }
    };

    const generateBill = async () => {
        if (!activeOrder) return;
        if (!window.confirm("Generate Bill?")) return;
        try {
            await api.post(`/orders/${activeOrder.id}/bill`);
            fetchOrderDetails(activeOrder.id);
        } catch (err) {
            alert("Failed to generate bill");
        }
    };

    const markPaid = async () => {
        if (!activeOrder) return;
        if (!window.confirm("Mark PAID?")) return;
        try {
            await api.patch(`/orders/${activeOrder.id}/payment`, { status: 'PAID' });
            await fetchReservations();
            setActiveOrder(null);
        } catch (err) {
            alert("Failed to mark paid");
        }
    };

    // Helper to filter reservations based on order status
    const getFilteredReservations = (type) => {
        if (type === 'CANCELLED') {
            // Use separate cancelledReservations state
            let sorted = cancelledReservations.sort((a, b) => a.reservation_time.localeCompare(b.reservation_time));
            if (searchTerm) {
                const lowerTerm = searchTerm.toLowerCase();
                sorted = sorted.filter(r =>
                    r.customer_name.toLowerCase().includes(lowerTerm) ||
                    (r.guest_contact && r.guest_contact.includes(lowerTerm)) ||
                    r.table_number.toString().includes(lowerTerm)
                );
            }
            return sorted;
        }

        let sorted = reservations.sort((a, b) => a.reservation_time.localeCompare(b.reservation_time));

        // Filter by Search Term first
        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            sorted = sorted.filter(r =>
                r.customer_name.toLowerCase().includes(lowerTerm) ||
                (r.guest_contact && r.guest_contact.includes(lowerTerm)) ||
                r.table_number.toString().includes(lowerTerm)
            );
        }

        if (type === 'SEATED') {
            return sorted.filter(r => activeTableIds.has(r.id));
        } else if (type === 'UPCOMING') {
            return sorted.filter(r => !activeTableIds.has(r.id) && !completedTableIds.has(r.id) && r.status !== 'COMPLETED');
        } else if (type === 'COMPLETED') {
            return sorted.filter(r => completedTableIds.has(r.id) || r.status === 'COMPLETED');
        }
        return sorted;
    };

    const tables = Array.from({ length: TOTAL_TABLES }, (_, i) => i + 1);

    const getTableStatus = (tableNum) => {
        const res = reservations.find(r => r.table_number === tableNum);
        return res;
    };

    const getDateLabel = (date) => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const dDate = date.getDate();
        const dMonth = date.getMonth();
        const dYear = date.getFullYear();

        if (dDate === today.getDate() && dMonth === today.getMonth() && dYear === today.getFullYear()) return 'Today';
        if (dDate === yesterday.getDate() && dMonth === yesterday.getMonth() && dYear === yesterday.getFullYear()) return 'Yesterday';
        if (dDate === tomorrow.getDate() && dMonth === tomorrow.getMonth() && dYear === tomorrow.getFullYear()) return 'Tomorrow';
        return null;
    };

    return (
        <div className="admin-dashboard">
            {/* LEFT SIDEBAR - Guest List */}
            <div className="dashboard-sidebar">
                <div className="sidebar-header">
                    <button
                        className={`btn-tab ${activeTab === 'RESERVATION' ? 'active' : ''}`}
                        onClick={() => setActiveTab('RESERVATION')}
                    >
                        RESERVATION
                    </button>
                    <button
                        className={`btn-tab ${activeTab === 'ORDERS' ? 'active' : ''}`}
                        onClick={() => setActiveTab('ORDERS')}
                    >
                        ORDERS
                    </button>
                </div>

                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Search Guest"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="guest-list">
                    {/* SEATED SECTION */}
                    <div className="list-section" style={{ marginBottom: '20px' }}>
                        <h4 style={{ color: '#22c55e', borderBottom: '2px solid #22c55e', paddingBottom: '5px' }}>
                            SEATED ({getFilteredReservations('SEATED').length})
                        </h4>
                        {getFilteredReservations('SEATED').map(r => (
                            <div key={r.id} className="guest-card" style={{ borderLeft: '4px solid #22c55e' }}>
                                <div className="time">{r.reservation_time.slice(0, 5)}</div>
                                <div className="details">
                                    <div className="name">{r.customer_name}</div>
                                    <div className="sub-info">{r.number_of_guests} Guests / Table {r.table_number}</div>
                                </div>
                                <div className="actions" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <button
                                        className="btn-icon edit"
                                        onClick={(e) => { e.stopPropagation(); handleEdit(r); }}
                                        title="Edit"
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)' }}
                                    >
                                        ✏️
                                    </button>
                                </div>
                            </div>
                        ))}
                        {getFilteredReservations('SEATED').length === 0 && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No seated guests</p>
                        )}
                    </div>

                    {/* COMPLETED SECTION */}
                    <div className="list-section" style={{ marginBottom: '20px' }}>
                        <h4 style={{ color: '#64748b', borderBottom: '2px solid #64748b', paddingBottom: '5px' }}>
                            COMPLETED ({getFilteredReservations('COMPLETED').length})
                        </h4>
                        {getFilteredReservations('COMPLETED').map(r => (
                            <div key={r.id} className="guest-card" style={{ borderLeft: '4px solid #64748b', opacity: 0.8 }}>
                                <div className="time">{r.reservation_time.slice(0, 5)}</div>
                                <div className="details">
                                    <div className="name">{r.customer_name}</div>
                                    <div className="sub-info">Paid - Table {r.table_number}</div>
                                </div>
                            </div>
                        ))}
                        {getFilteredReservations('COMPLETED').length === 0 && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No completed orders</p>
                        )}
                    </div>

                    {/* UPCOMING SECTION */}
                    <div className="list-section">
                        <h4 style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', paddingBottom: '5px' }}>
                            UPCOMING ({getFilteredReservations('UPCOMING').length})
                        </h4>
                        {getFilteredReservations('UPCOMING').map(r => (
                            <div key={r.id} className="guest-card">
                                <div className="time">{r.reservation_time.slice(0, 5)}</div>
                                <div className="details">
                                    <div className="name">{r.customer_name}</div>
                                    <div className="sub-info">{r.number_of_guests} Guests / Table {r.table_number}</div>
                                </div>
                                <div className="actions" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <button
                                        className="btn-icon edit"
                                        onClick={(e) => { e.stopPropagation(); handleEdit(r); }}
                                        title="Edit"
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)' }}
                                    >
                                        ✏️
                                    </button>
                                    <button
                                        className="btn-icon delete"
                                        onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}
                                        title="Delete"
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        ))}
                        {getFilteredReservations('UPCOMING').length === 0 && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No upcoming reservations</p>
                        )}
                    </div>

                    {/* CANCELLED SECTION */}
                    <div className="list-section" style={{ marginTop: '20px' }}>
                        <h4 style={{ color: 'var(--danger)', borderBottom: '1px solid var(--danger)', paddingBottom: '5px' }}>
                            CANCELLED ({getFilteredReservations('CANCELLED').length})
                        </h4>
                        {getFilteredReservations('CANCELLED').map(r => (
                            <div key={r.id} className="guest-card" style={{ opacity: 0.7 }}>
                                <div className="time" style={{ textDecoration: 'line-through' }}>{r.reservation_time.slice(0, 5)}</div>
                                <div className="details">
                                    <div className="name" style={{ color: 'var(--text-muted)' }}>{r.customer_name}</div>
                                    <div className="sub-info">No Show - Table {r.table_number}</div>
                                </div>
                                <div className="actions" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <button
                                        className="btn-icon delete"
                                        onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}
                                        title="Delete"
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        ))}
                        {getFilteredReservations('CANCELLED').length === 0 && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No cancelled reservations</p>
                        )}
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="dashboard-main">
                {activeTab === 'RESERVATION' ? (
                    <>
                        {/* TOP BAR */}
                        <div className="top-bar">
                            <div className="date-controls-wrapper">
                                <button
                                    className="date-nav-btn"
                                    onClick={() => handleDateChange(-1)}
                                    title="Previous Day"
                                >
                                    ❮
                                </button>
                                <div className="date-display">
                                    <span className="date-text">
                                        {selectedDate.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
                                    </span>
                                    {getDateLabel(selectedDate) && (
                                        <span className={`date-badge ${getDateLabel(selectedDate).toLowerCase()}-badge`}>
                                            {getDateLabel(selectedDate)}
                                        </span>
                                    )}
                                </div>
                                <button
                                    className="date-nav-btn"
                                    onClick={() => handleDateChange(1)}
                                    title="Next Day"
                                >
                                    ❯
                                </button>
                            </div>

                            <div className="actions" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Reservation</button>
                            </div>
                        </div>

                        {/* STATS */}
                        <div className="stats-bar">
                            <div className="room-info">
                                Main Room <span className="badge-highlight">{stats.occupiedTables}/{TOTAL_TABLES}</span>
                            </div>
                            <div className="metrics">
                                <div className="metric">
                                    <span className="icon">🕒</span> Avg. Wait <br /><strong>{stats.avgWait}</strong>
                                </div>
                                <div className="metric">
                                    <span className="icon">📊</span> Capacity <br /><strong>{stats.capacity}% Full</strong>
                                </div>
                            </div>
                        </div>

                        {/* TABLES GRID */}
                        <div className="tables-grid">
                            {tables.map(tNum => {
                                // Get active reservations (non-completed) for this table
                                const tableReservations = reservations.filter(r => r.table_number === tNum && r.status !== 'COMPLETED' && !completedTableIds.has(r.id))
                                    .sort((a, b) => a.reservation_time.localeCompare(b.reservation_time));

                                const isOccupied = tableReservations.length > 0;
                                const hasActiveOrder = tableReservations.some(r => activeTableIds.has(r.id));

                                const activeRes = tableReservations.find(r => activeTableIds.has(r.id));
                                const activeOrderForTable = activeRes ? allOrders.find(o => o.reservation_id === activeRes.id) : null;

                                let statusClass = 'vacant';
                                if (hasActiveOrder) statusClass = 'order-active';
                                else if (isOccupied) statusClass = 'occupied';

                                return (
                                    <div
                                        key={tNum}
                                        className={`table-card ${statusClass}`}
                                        onClick={() => handleTableClick(tNum)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <div className="table-header">
                                            <span className="t-name">T{tNum}</span>
                                            {hasActiveOrder && (
                                                <div className="status-strip order-active"></div>
                                            )}
                                        </div>
                                        <div className="table-capacity">
                                            Capacity: {TABLE_CONFIG[tNum]} Guests
                                        </div>

                                        <div className="table-body">
                                            {isOccupied ? (
                                                <>
                                                    <div className="guest-name">{tableReservations.length} Bookings</div>
                                                    <div className="guest-status">Click to view details</div>
                                                </>
                                            ) : (
                                                <div className="vacant-text">No Bookings</div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                ) : (
                    <div className="orders-list-view" style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2>All Orders</h2>
                            <input
                                type="text"
                                placeholder="Search ID, Status, Table..."
                                value={orderSearchTerm}
                                onChange={(e) => setOrderSearchTerm(e.target.value)}
                                style={{
                                    padding: '10px',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border-color)',
                                    width: '300px'
                                }}
                            />
                        </div>
                        <div style={{ background: 'var(--card-bg)', borderRadius: '12px', padding: '15px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                                        <th style={{ padding: '10px' }}>Order ID</th>
                                        <th style={{ padding: '10px' }}>Status</th>
                                        <th style={{ padding: '10px' }}>Served By</th>
                                        <th style={{ padding: '10px' }}>Total</th>
                                        <th style={{ padding: '10px' }}>Created At</th>
                                        <th style={{ padding: '10px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allOrders
                                        .filter(order => {
                                            if (!orderSearchTerm) return true;
                                            const term = orderSearchTerm.toLowerCase();
                                            // Try to find table number via reservation
                                            const res = reservations.find(r => r.id === order.reservation_id);
                                            const tableNum = res ? res.table_number.toString() : '';

                                            return (
                                                order.id.toString().includes(term) ||
                                                order.status.toLowerCase().includes(term) ||
                                                tableNum.includes(term)
                                            );
                                        })
                                        .map(order => (
                                            <tr key={order.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                <td style={{ padding: '10px' }}>#{order.id}</td>
                                                <td style={{ padding: '10px' }}><span className={`status-badge ${order.status}`}>{order.status}</span></td>
                                                <td style={{ padding: '10px' }}>{order.staff_name || '-'}</td>
                                                <td style={{ padding: '10px' }}>${order.total_amount}</td>
                                                <td style={{ padding: '10px' }}>{new Date(order.created_at).toLocaleString()}</td>
                                                <td style={{ padding: '10px' }}>
                                                    <button
                                                        className="btn btn-sm btn-primary"
                                                        onClick={() => {
                                                            const res = reservations.find(r => r.id === order.reservation_id);
                                                            if (res) {
                                                                setSelectedTable(res.table_number);
                                                                setActiveOrder(order);
                                                                fetchOrderDetails(order.id);
                                                            } else {
                                                                alert("Reservation for this order not found in current view (try changing date).");
                                                            }
                                                        }}
                                                    >
                                                        Manage
                                                    </button>
                                                    <button
                                                        className="btn btn-sm"
                                                        style={{ background: 'var(--danger)', color: 'white', marginLeft: '5px' }}
                                                        onClick={async () => {
                                                            if (window.confirm(`Delete Order #${order.id}? This cannot be undone.`)) {
                                                                try {
                                                                    await api.delete(`/orders/${order.id}`);
                                                                    setAllOrders(prev => prev.filter(o => o.id !== order.id));
                                                                    // Also update activeTableIds if needed
                                                                    const res = reservations.find(r => r.id === order.reservation_id);
                                                                    if (res) {
                                                                        setActiveTableIds(prev => {
                                                                            const newSet = new Set(prev);
                                                                            newSet.delete(res.id);
                                                                            return newSet;
                                                                        });
                                                                    }
                                                                } catch (err) {
                                                                    alert(err.response?.data?.error || 'Failed to delete order');
                                                                }
                                                            }
                                                        }}
                                                    >
                                                        🗑️
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    }
                                    {allOrders.filter(order => {
                                        if (!orderSearchTerm) return true;
                                        const term = orderSearchTerm.toLowerCase();
                                        const res = reservations.find(r => r.id === order.reservation_id);
                                        const tableNum = res ? res.table_number.toString() : '';

                                        return (
                                            order.id.toString().includes(term) ||
                                            order.status.toLowerCase().includes(term) ||
                                            tableNum.includes(term)
                                        );
                                    }).length === 0 && (
                                            <tr><td colSpan="5" style={{ padding: '20px', textAlign: 'center' }}>No matching orders found.</td></tr>
                                        )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Create/Edit Reservation Modal */}
            {showModal && (
                <AdminCreateReservationModal
                    onClose={handleCloseModal}
                    onRefresh={fetchReservations}
                    initialDate={selectedDate}
                    reservationToEdit={reservationToEdit}
                />
            )}

            {/* Table Details Modal */}
            {selectedTable && (
                <div className="modal-overlay" onClick={() => { setSelectedTable(null); setActiveOrder(null); }}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>
                                {activeOrder ? `Order #${activeOrder.id} - Table ${selectedTable}` : `Table ${selectedTable} - Reservations`}
                            </h3>
                            <button className="close-btn" onClick={() => { setSelectedTable(null); setActiveOrder(null); }}>&times;</button>
                        </div>

                        <div className="modal-body">
                            {!activeOrder ? (
                                /* --- LIST VIEW: Show Reservations --- */
                                <>
                                    {reservations.filter(r => r.table_number === selectedTable && r.status !== 'COMPLETED' && !completedTableIds.has(r.id)).length === 0 ? (
                                        <p className="text-muted">No reservations for this table today.</p>
                                    ) : (
                                        <div className="table-reservations-list">
                                            {reservations
                                                .filter(r => r.table_number === selectedTable && r.status !== 'COMPLETED' && !completedTableIds.has(r.id))
                                                .sort((a, b) => a.reservation_time.localeCompare(b.reservation_time))
                                                .map(r => {
                                                    // Check if this reservation has an active order
                                                    const resOrder = allOrders.find(o => o.reservation_id === r.id && o.status !== 'PAID' && o.status !== 'CANCELLED');

                                                    return (
                                                        <div key={r.id} className="reservation-item" style={{
                                                            padding: '10px',
                                                            borderBottom: '1px solid var(--border-color)',
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            alignItems: 'center'
                                                        }}>
                                                            <div>
                                                                <div style={{ fontWeight: 'bold' }}>{r.reservation_time.slice(0, 5)} - {r.customer_name}</div>
                                                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                                    {r.number_of_guests} Guests • {r.guest_contact || 'No contact'}
                                                                </div>
                                                                {resOrder && (
                                                                    <div style={{ fontSize: '0.85rem', color: 'var(--primary)', marginTop: '3px' }}>
                                                                        Staff: {resOrder.staff_name || 'Unknown'}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                                {resOrder ? (
                                                                    <button
                                                                        className="btn btn-sm btn-primary"
                                                                        onClick={() => { setActiveOrder(resOrder); fetchOrderDetails(resOrder.id); }}
                                                                    >
                                                                        View Order
                                                                    </button>
                                                                ) : (
                                                                    (() => {
                                                                        // Time validation
                                                                        const resDateTime = new Date(`${r.reservation_date}T${r.reservation_time}`);
                                                                        const now = new Date();
                                                                        const canStartTime = now >= resDateTime;

                                                                        // Staff assignment check
                                                                        const hasStaff = r.staff_id != null;

                                                                        if (!canStartTime) {
                                                                            return (
                                                                                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                                                                                    ⏳ Starts at {r.reservation_time}
                                                                                </span>
                                                                            );
                                                                        }

                                                                        if (!hasStaff) {
                                                                            return (
                                                                                <span className="text-warning" style={{ fontSize: '0.8rem' }}>
                                                                                    ⚠️ Assign staff first
                                                                                </span>
                                                                            );
                                                                        }

                                                                        return (
                                                                            <button
                                                                                className="btn btn-sm"
                                                                                style={{ background: '#e0e0e0', color: '#333' }}
                                                                                onClick={() => {
                                                                                    if (window.confirm(`Start order for ${r.customer_name}?`)) {
                                                                                        api.post('/orders', { reservation_id: r.id, staff_id: r.staff_id })
                                                                                            .then(res => {
                                                                                                setActiveOrder(res.data.order);
                                                                                                setActiveTableIds(prev => new Set(prev).add(r.id));
                                                                                                fetchOrderDetails(res.data.order.id);
                                                                                                setAllOrders(prev => [...prev, res.data.order]);
                                                                                            })
                                                                                            .catch(err => alert(err.response?.data?.error || "Failed to start order"));
                                                                                    }
                                                                                }}
                                                                            >
                                                                                Start Order
                                                                            </button>
                                                                        );
                                                                    })()
                                                                )}

                                                                <button
                                                                    className="btn-icon edit"
                                                                    onClick={() => { setSelectedTable(null); handleEdit(r); }}
                                                                    title="Edit"
                                                                >
                                                                    ✏️
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            }
                                        </div>
                                    )}
                                </>
                            ) : (
                                /* --- ORDER VIEW: Show Order Details --- */
                                <div className="order-management-section">
                                    <button
                                        className="btn-link"
                                        onClick={() => setActiveOrder(null)}
                                        style={{ marginBottom: '15px', padding: 0, textDecoration: 'underline', color: 'var(--text-muted)' }}
                                    >
                                        ← Back to Reservations
                                    </button>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                        <h5 style={{ margin: 0 }}>Order #{activeOrder.id}</h5>
                                        <span className={`status-badge ${activeOrder.status}`}>{activeOrder.status}</span>
                                    </div>

                                    <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                                        {['PLACED', 'PREPARING', 'SERVED'].includes(activeOrder.status) && (
                                            <button className="btn" onClick={() => setShowMenu(true)}>+ Add Items</button>
                                        )}
                                        {activeOrder.status === 'PLACED' && (
                                            <button className="btn btn-secondary" onClick={() => updateOrderStatus('PREPARING')}>Send to Kitchen</button>
                                        )}
                                        {activeOrder.status === 'PREPARING' && (
                                            <button className="btn btn-success" onClick={() => updateOrderStatus('SERVED')}>Mark Served</button>
                                        )}
                                        {['SERVED', 'PREPARING', 'PLACED'].includes(activeOrder.status) && (
                                            <button className="btn btn-warning" onClick={() => generateBill()}>📄 Generate Bill</button>
                                        )}
                                        {activeOrder.status === 'BILLED' && (
                                            <button className="btn btn-success" onClick={() => markPaid()} style={{ background: '#059669' }}>💰 Mark Paid</button>
                                        )}
                                    </div>

                                    {/* Order Items List */}
                                    <div style={{ marginTop: '1rem', marginBottom: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
                                        <h6>Ordered Items</h6>
                                        {orderItems.length === 0 ? (
                                            <p className="text-muted" style={{ fontSize: '0.9rem' }}>No items yet.</p>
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
            )}

            {showMenu && (
                <MenuSelect
                    onAddItems={handleBatchAdd}
                    onCancel={() => setShowMenu(false)}
                />
            )}

        </div>
    );
};

export default AdminReservationDashboard;
