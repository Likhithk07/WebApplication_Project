import { useEffect, useState } from 'react';
import api from '../services/api';

const STATUS_FLOW = ['PENDING', 'PREPARING', 'READY', 'SERVED'];
const STATUS_COLORS = {
    PENDING: '#f59e0b',
    PREPARING: '#3b82f6',
    READY: '#10b981',
    SERVED: '#6b7280'
};

function EditOrderModal({ orderId, onClose, onRefresh }) {
    const [items, setItems] = useState([]);
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchItems = async () => {
        try {
            const res = await api.get(`/orders/${orderId}/bill`);
            setItems(res.data.items);
            setOrder(res.data.order);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, [orderId]);

    const handleUpdateQty = async (itemId, newQty) => {
        if (newQty < 1) return;
        try {
            await api.put(`/orders/${orderId}/items/${itemId}`, { quantity: newQty });
            fetchItems();
        } catch (err) {
            alert('Failed to update quantity');
        }
    };

    const handleDelete = async (itemId) => {
        if (!window.confirm('Remove this item?')) return;
        try {
            await api.delete(`/orders/${orderId}/items/${itemId}`);
            fetchItems();
        } catch (err) {
            alert('Failed to remove item');
        }
    };

    const handleStatusChange = async (itemId, newStatus) => {
        try {
            await api.patch(`/orders/${orderId}/items/${itemId}/status`, { status: newStatus });
            fetchItems();
            if (onRefresh) onRefresh(); // Refresh parent order status
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update status');
        }
    };

    const getNextStatus = (currentStatus) => {
        const idx = STATUS_FLOW.indexOf(currentStatus);
        if (idx < STATUS_FLOW.length - 1) {
            return STATUS_FLOW[idx + 1];
        }
        return null;
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content card" style={{ maxWidth: '700px', width: '95%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0 }}>Manage Order #{orderId}</h3>
                    <button className="btn btn-secondary" onClick={onClose}>Close</button>
                </div>

                {loading ? <p>Loading...</p> : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Price</th>
                                <th>Qty</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map(item => (
                                <tr key={item.id}>
                                    <td>{item.name}</td>
                                    <td>${item.price}</td>
                                    <td style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        <button className="btn btn-secondary" style={{ padding: '2px 8px' }} onClick={() => handleUpdateQty(item.id, item.quantity - 1)} disabled={['BILLED', 'PAID', 'CANCELLED'].includes(order?.status)}>-</button>
                                        <span>{item.quantity}</span>
                                        <button className="btn btn-secondary" style={{ padding: '2px 8px' }} onClick={() => handleUpdateQty(item.id, item.quantity + 1)} disabled={['BILLED', 'PAID', 'CANCELLED'].includes(order?.status)}>+</button>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span
                                                style={{
                                                    padding: '3px 8px',
                                                    borderRadius: '12px',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 'bold',
                                                    color: 'white',
                                                    background: STATUS_COLORS[item.status] || '#888'
                                                }}
                                            >
                                                {item.status || 'PENDING'}
                                            </span>
                                            {getNextStatus(item.status || 'PENDING') && (
                                                <button
                                                    className="btn btn-sm"
                                                    style={{ padding: '2px 6px', fontSize: '0.7rem' }}
                                                    onClick={() => handleStatusChange(item.id, getNextStatus(item.status || 'PENDING'))}
                                                    disabled={['BILLED', 'PAID', 'CANCELLED'].includes(order?.status)}
                                                    title={`Mark as ${getNextStatus(item.status || 'PENDING')}`}
                                                >
                                                    →
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        <button
                                            className="btn btn-danger"
                                            style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                                            onClick={() => handleDelete(item.id)}
                                            disabled={['BILLED', 'PAID', 'CANCELLED'].includes(order?.status)}
                                        >
                                            Remove
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                <div style={{ marginTop: '1rem', padding: '0.5rem', background: 'var(--bg-body)', borderRadius: '8px', fontSize: '0.85rem' }}>
                    <strong>Status Legend:</strong>
                    <div style={{ display: 'flex', gap: '15px', marginTop: '5px', flexWrap: 'wrap' }}>
                        {STATUS_FLOW.map(s => (
                            <span key={s} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: STATUS_COLORS[s] }}></span>
                                {s}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default EditOrderModal;
