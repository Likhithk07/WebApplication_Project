import { useEffect, useState } from 'react';
import api from '../services/api';
import BillModal from './BillModal';

function CustomerDashboard() {
    const [orders, setOrders] = useState([]);
    const [selectedOrderForBill, setSelectedOrderForBill] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchOrders = async () => {
        try {
            const res = await api.get('/orders');
            // res.data.orders is the structure from our updated backend
            setOrders(res.data.orders || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 10000);
        return () => clearInterval(interval);
    }, []);

    if (loading) return <p>Loading orders...</p>;

    return (
        <div>
            <h2 className="title">My Orders</h2>

            {orders.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p className="text-muted">You have no active orders.</p>
                    <p>Make a reservation to start an order!</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {orders.map(order => (
                        <div key={order.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Order #{order.id}</h3>
                                <span className={`badge status-${order.status.toLowerCase()}`} style={{
                                    backgroundColor:
                                        order.status === 'PLACED' ? '#e0f2fe' :
                                            order.status === 'PREPARING' ? '#fef3c7' :
                                                order.status === 'SERVED' ? '#dcfce7' :
                                                    order.status === 'BILLED' ? '#f3e8ff' : '#fee2e2',
                                    color:
                                        order.status === 'PLACED' ? '#0369a1' :
                                            order.status === 'PREPARING' ? '#d97706' :
                                                order.status === 'SERVED' ? '#15803d' :
                                                    order.status === 'BILLED' ? '#7e22ce' : '#b91c1c'
                                }}>
                                    {order.status}
                                </span>
                            </div>

                            <div>
                                <p style={{ margin: '0.5rem 0' }}><strong>Date:</strong> {new Date(order.reservation_date).toLocaleDateString()}</p>
                                <p style={{ margin: '0.5rem 0' }}><strong>Total:</strong> ${order.total_amount}</p>
                                <p style={{ margin: '0.5rem 0' }}>
                                    <strong>Payment: </strong>
                                    {order.payment_status === 'PAID'
                                        ? <span style={{ color: '#059669', fontWeight: 'bold' }}>PAID</span>
                                        : <span style={{ color: '#c2410c', fontWeight: 'bold' }}>PENDING</span>
                                    }
                                </p>
                            </div>

                            <button className="btn btn-secondary" style={{ marginTop: 'auto' }} onClick={() => setSelectedOrderForBill(order.id)}>View Bill</button>
                        </div>
                    ))}
                </div>
            )}

            {selectedOrderForBill && (
                <BillModal
                    orderId={selectedOrderForBill}
                    onClose={() => setSelectedOrderForBill(null)}
                />
            )}
        </div>
    );
}

export default CustomerDashboard;
