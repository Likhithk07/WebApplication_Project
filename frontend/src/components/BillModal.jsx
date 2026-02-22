import { useEffect, useState } from 'react';
import api from '../services/api';

function BillModal({ orderId, onClose }) {
    const [bill, setBill] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBill = async () => {
            try {
                const res = await api.get(`/orders/${orderId}/bill`);
                setBill(res.data);
            } catch (err) {
                console.error('Failed to fetch bill', err);
            } finally {
                setLoading(false);
            }
        };
        fetchBill();
    }, [orderId]);

    if (loading) return <div className="modal">Loading Bill...</div>;
    if (!bill) return <div className="modal">Failed to load bill</div>;

    const { order, items } = bill;

    return (
        <div className="modal-overlay">
            <div className="modal-content card" style={{ maxWidth: '500px', width: '90%', padding: '0', overflow: 'hidden' }}>
                <div style={{ backgroundColor: 'var(--bg-body)', padding: '2rem', textAlign: 'center', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
                    <button
                        onClick={onClose}
                        style={{
                            position: 'absolute',
                            top: '1rem',
                            right: '1rem',
                            background: 'none',
                            border: 'none',
                            fontSize: '1.5rem',
                            cursor: 'pointer',
                            color: 'var(--text-muted)'
                        }}
                        className="no-print"
                    >
                        ✕
                    </button>
                    <h2 style={{ margin: 0, fontSize: '1.8rem' }}>DineFlow</h2>
                    <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)' }}>Receipt</p>
                </div>

                <div style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        <div>
                            <strong>Order #{order.id}</strong><br />
                            {new Date(order.created_at).toLocaleDateString()}
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            {order.customer_name}<br />
                            {new Date(order.created_at).toLocaleTimeString()}
                        </div>
                    </div>

                    <table className="table" style={{ marginTop: 0 }}>
                        <thead style={{ backgroundColor: 'transparent' }}>
                            <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                                <th style={{ paddingLeft: 0 }}>Item</th>
                                <th style={{ textAlign: 'center' }}>Qty</th>
                                <th style={{ textAlign: 'right', paddingRight: 0 }}>Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, idx) => (
                                <tr key={idx} style={{ borderBottom: '1px dashed var(--border-color)' }}>
                                    <td style={{ paddingLeft: 0 }}>{item.name}</td>
                                    <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                                    <td style={{ textAlign: 'right', paddingRight: 0 }}>${item.subtotal}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr style={{ borderTop: '2px solid var(--border-color)' }}>
                                <td colSpan="2" style={{ paddingTop: '1rem', fontWeight: 'bold', fontSize: '1.1rem', paddingLeft: 0 }}>Total</td>
                                <td style={{ paddingTop: '1rem', textAlign: 'right', fontWeight: 'bold', fontSize: '1.2rem', paddingRight: 0 }}>${order.total_amount}</td>
                            </tr>
                        </tfoot>
                    </table>

                    <div className="no-print" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <button className="btn" style={{ width: '100%' }} onClick={() => window.print()}>🖨️ Print Receipt</button>
                        <button className="btn btn-secondary" style={{ width: '100%' }} onClick={onClose}>Close</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BillModal;
