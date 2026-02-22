import { useEffect, useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';

function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ name: '', quantity: 0, threshold: 10, unit: 'units' });
  const [editingId, setEditingId] = useState(null);

  // UI State
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchInventory = async () => {
    try {
      const res = await api.get('/inventory');
      setItems(res.data);
    } catch (err) {
      console.error('Failed to load inventory', err);
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const openAddModal = () => {
    setFormData({ name: '', quantity: 0, threshold: 10, unit: 'units' });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setFormData({ name: item.name, quantity: item.quantity, threshold: item.threshold, unit: item.unit });
    setEditingId(item.id);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/inventory/${editingId}`, formData);
        toast.success('Ingredient updated successfully!');
      } else {
        await api.post('/inventory', formData);
        toast.success('Ingredient added successfully!');
      }
      closeModal();
      fetchInventory();
    } catch (error) {
      console.error('Failed to save ingredient', error);
      toast.error('Failed to save ingredient');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this ingredient?')) return;
    try {
      await api.delete(`/inventory/${id}`);
      toast.success('Ingredient deleted');
      fetchInventory();
    } catch (error) {
      console.error('Failed to delete', error);
      toast.error('Failed to delete ingredient');
    }
  };

  if (loading) return <p>Loading inventory...</p>;

  return (
    <div>
      <h2 className="title">Inventory Management</h2>

      <div style={{ marginBottom: '20px' }}>
        <button className="btn" onClick={openAddModal}>➕ Add New Ingredient</button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Ingredient</th>
              <th>Quantity</th>
              <th>Threshold</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.quantity} {item.unit}</td>
                <td>{item.threshold}</td>
                <td>
                  <span style={{
                    padding: '4px 8px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: '600',
                    backgroundColor: item.low_stock ? '#fee2e2' : '#d1fae5',
                    color: item.low_stock ? '#ef4444' : '#059669'
                  }}>
                    {item.low_stock ? 'LOW STOCK' : 'OK'}
                  </span>
                </td>
                <td>
                  <button className="btn" style={{ marginRight: '5px', padding: '5px 10px' }} onClick={() => openEditModal(item)}>Edit</button>
                  <button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => handleDelete(item.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit/Add Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content card" style={{ maxWidth: '500px', width: '90%' }}>
            <h3>{editingId ? 'Edit Ingredient' : 'Add New Ingredient'}</h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label>Name</label>
                <input className="input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label>Quantity</label>
                  <input className="input" type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: parseInt(e.target.value) })} />
                </div>
                <div>
                  <label>Threshold</label>
                  <input className="input" type="number" value={formData.threshold} onChange={e => setFormData({ ...formData, threshold: parseInt(e.target.value) })} />
                </div>
                <div>
                  <label>Unit</label>
                  <input className="input" value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn">{editingId ? 'Update Ingredient' : 'Add Ingredient'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;