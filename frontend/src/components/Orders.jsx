import { useEffect, useState } from 'react';
import api from '../services/api';
import MenuSelect from './MenuSelect';
import BillModal from './BillModal';
import EditOrderModal from './EditOrderModal';

function Orders() {
  const [orders, setOrders] = useState([]);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selectedOrderForMenu, setSelectedOrderForMenu] = useState(null);
  const [selectedOrderForBill, setSelectedOrderForBill] = useState(null);
  const [selectedOrderForEdit, setSelectedOrderForEdit] = useState(null);

  const fetchData = async () => {
    try {
      // Fetch Orders
      const ordersRes = await api.get('/orders');
      setOrders(ordersRes.data.orders || ordersRes.data || []);

      // Fetch Reservations (We need an endpoint for this, using temp placeholder logic if specific endpoint misses)
      // Assuming we can simply use the reservations endpoint? Staff needs access.
      // Let's try getting all reservations and filtering client-side for now if no specific "pending" endpoint exists
      // Check if we have GET /reservations for staff?? 
      // User didn't authorize extensive backend refactor for reservations, but we need it.
      // Let's assume we can fetch all reservations.
    } catch (err) {
      console.error(err);
    }
  };

  // ... (reservations removed)

  const refreshAll = () => {
    fetchData();
  };

  useEffect(() => {
    refreshAll();
    const interval = setInterval(refreshAll, 15000);
    return () => clearInterval(interval);
  }, []);

  // ... (createOrder removed)

  const updateStatus = async (orderId, newStatus) => {
    setMessage('');
    setError('');

    try {
      await api.patch(`/orders/${orderId}/status`, {
        status: newStatus,
      });

      setMessage(`Order #${orderId} updated to ${newStatus}`);
      fetchData();
    } catch (err) {
      console.error(err);
      setError('Failed to update order status');
    }
  };

  const handleBatchAdd = async (items) => {
    if (!selectedOrderForMenu) return;
    try {
      for (const item of items) {
        await api.post(`/orders/${selectedOrderForMenu}/items`, {
          menu_item_id: item.id,
          quantity: item.quantity
        });
      }
      setMessage('Items added to order');
      setSelectedOrderForMenu(null);
      refreshAll();
    } catch (err) {
      console.error(err);
      setError('Failed to add items');
    }
  };


  return (
    <div>
      <h2 className="title">Orders Dashboard</h2>

      {message && <p className="text-success" style={{ marginBottom: '1rem' }}>{message}</p>}
      {error && <p className="text-danger" style={{ marginBottom: '1rem' }}>{error}</p>}

      {/* Removed Pending Reservations Section */}

      <div className="card" style={{ padding: '0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <h3 style={{ margin: 0 }}>Active Kitchen Orders</h3>
          <button className="btn" onClick={refreshAll}>↻ Refresh</button>
        </div>

        {orders.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No active orders</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Table</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{o.customer_name}</td>
                    <td>{o.table_number ? `T${o.table_number}` : 'N/A'}</td>
                    <td>{(o.reservation_time || '').slice(0, 5)}</td>
                    <td>
                      <select
                        className="input"
                        style={{ padding: '6px', marginBottom: 0, width: 'auto', fontSize: '0.9rem' }}
                        value={o.status}
                        onChange={(e) => updateStatus(o.id, e.target.value)}
                        disabled={['BILLED', 'PAID', 'CANCELLED'].includes(o.status)}
                      >
                        <option value="PLACED">PLACED</option>
                        <option value="PREPARING">PREPARING</option>
                        <option value="SERVED">SERVED</option>
                        <option value="BILLED">BILLED</option>
                        <option value="PAID">PAID</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                    <td style={{ fontWeight: 'bold' }}>${parseFloat(o.total_amount || 0).toFixed(2)}</td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                        onClick={() => setSelectedOrderForEdit(o.id)}
                        disabled={['BILLED', 'PAID', 'CANCELLED'].includes(o.status)}
                      >
                        ✏️ Edit Items
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                        onClick={() => setSelectedOrderForMenu(o.id)}
                        disabled={['BILLED', 'PAID', 'CANCELLED'].includes(o.status)}
                      >
                        + Add
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                        onClick={() => setSelectedOrderForBill(o.id)}
                      >
                        {o.status === 'PAID' ? '✅ Paid' : (o.status === 'BILLED' ? '📄 View Bill' : '📄 Bill')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrderForMenu && (
        <MenuSelect
          onAddItems={handleBatchAdd}
          onCancel={() => {
            setSelectedOrderForMenu(null);
            refreshAll();
          }}
        />
      )}

      {selectedOrderForEdit && (
        <EditOrderModal
          orderId={selectedOrderForEdit}
          onClose={() => {
            setSelectedOrderForEdit(null);
            refreshAll();
          }}
        />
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

export default Orders;
