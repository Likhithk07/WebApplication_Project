import { useState } from 'react';
import api from '../services/api';

function EditReservationModal({ reservation, onClose, onRefresh }) {
    const [form, setForm] = useState({
        reservation_date: reservation.reservation_date.split('T')[0],
        reservation_time: reservation.reservation_time,
        number_of_guests: reservation.number_of_guests
    });

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/reservations/${reservation.id}`, form);
            onRefresh();
            onClose();
        } catch (err) {
            alert('Failed to update reservation');
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content card" style={{ maxWidth: '500px', width: '90%' }}>
                <h3 style={{ marginTop: 0 }}>Edit Reservation</h3>
                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label>Date</label>
                        <input className="input" type="date" name="reservation_date" value={form.reservation_date} onChange={handleChange} required />
                    </div>
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label>Time</label>
                        <input className="input" type="time" name="reservation_time" value={form.reservation_time} onChange={handleChange} required />
                    </div>
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label>Guests</label>
                        <input className="input" type="number" name="number_of_guests" value={form.number_of_guests} onChange={handleChange} min="1" required />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <button type="submit" className="btn" style={{ flex: 1 }}>Save Changes</button>
                        <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default EditReservationModal;
