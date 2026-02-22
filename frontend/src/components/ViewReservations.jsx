import { useEffect, useState } from 'react';
import api from '../services/api';
import EditReservationModal from './EditReservationModal';

function ViewReservations({ user }) {
  const [reservations, setReservations] = useState([]);
  const [editingRes, setEditingRes] = useState(null);

  const fetchReservations = async () => {
    try {
      const response = await api.get('/reservations', {
        params: { role: user.role, user_id: user.id },
      });
      setReservations(response.data);
    } catch (err) {
      console.error("Failed to fetch reservations");
    }
  };

  useEffect(() => {
    fetchReservations();
  }, [user]);

  const handleCancel = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this reservation?")) return;
    try {
      await api.delete(`/reservations/${id}`);
      fetchReservations();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel');
    }
  };

  const activeReservations = reservations.filter(r => r.status !== 'CANCELLED');
  const cancelledReservations = reservations.filter(r => r.status === 'CANCELLED');

  return (
    <div>
      <h2 className="title">My Reservations</h2>

      {activeReservations.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          No active reservations found. Go ahead and book a table!
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {activeReservations.map((r) => (
            <div key={r.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <strong>{new Date(r.reservation_date).toLocaleDateString()}</strong>
                <span className="badge" style={{ background: 'var(--success)', color: 'white' }}>{r.status}</span>
              </div>

              <div style={{ fontSize: '1.1rem' }}>
                ⏰ {r.reservation_time} &nbsp;|&nbsp; 👥 {r.number_of_guests} Guests
              </div>

              <div style={{ marginTop: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', fontSize: '0.95rem' }}>
                <div style={{ marginBottom: '0.2rem' }}><strong>🍽️ Table:</strong> {r.table_number || 'Any'}</div>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '1rem', display: 'flex', gap: '1rem' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditingRes(r)}>✏️ Edit</button>
                <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => handleCancel(r.id)}>Cancel</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {cancelledReservations.length > 0 && (
        <>
          <h3 style={{ marginTop: '2rem', color: 'var(--danger)' }}>Cancelled Reservations</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', marginTop: '1rem' }}>
            {cancelledReservations.map((r) => (
              <div key={r.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', opacity: 0.6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <strong style={{ textDecoration: 'line-through' }}>{new Date(r.reservation_date).toLocaleDateString()}</strong>
                  <span className="badge" style={{ background: 'var(--danger)', color: 'white' }}>CANCELLED</span>
                </div>

                <div style={{ fontSize: '1.1rem', textDecoration: 'line-through' }}>
                  ⏰ {r.reservation_time} &nbsp;|&nbsp; 👥 {r.number_of_guests} Guests
                </div>

                <div style={{ marginTop: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem', fontSize: '0.95rem' }}>
                  <div style={{ marginBottom: '0.2rem' }}><strong>🍽️ Table:</strong> {r.table_number || 'Any'}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {editingRes && (
        <EditReservationModal
          reservation={editingRes}
          onClose={() => setEditingRes(null)}
          onRefresh={fetchReservations}
        />
      )}
    </div>
  );
}

export default ViewReservations;
