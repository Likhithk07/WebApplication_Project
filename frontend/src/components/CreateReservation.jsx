import { useState, useEffect } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import './CreateReservation.css';

function CreateReservation({ user }) {
  // Table Configuration: ID -> Capacity
  const TABLE_CONFIG = {
    1: 2, 2: 2,
    3: 4, 4: 4, 5: 4, 6: 4,
    7: 8, 8: 8
  };

  const [form, setForm] = useState({
    reservation_date: '',
    reservation_time: '',
    number_of_guests: 1,
    table_number: null,
  });

  const [bookedTables, setBookedTables] = useState([]);
  const [loadingTables, setLoadingTables] = useState(false);

  // Fetch booked tables when date/time changes
  useEffect(() => {
    if (form.reservation_date && form.reservation_time) {
      setLoadingTables(true);
      api.get(`/reservations?date=${form.reservation_date}&time=${form.reservation_time}`)
        .then(res => {
          setBookedTables(res.data);
        })
        .catch(err => toast.error('Failed to check table availability'))
        .finally(() => setLoadingTables(false));
    }
  }, [form.reservation_date, form.reservation_time]);

  // Reset table if guests exceed capacity
  useEffect(() => {
    if (form.table_number && TABLE_CONFIG[form.table_number] < form.number_of_guests) {
      setForm(prev => ({ ...prev, table_number: null }));
      toast.info(`Table ${form.table_number} is too small for ${form.number_of_guests} guests.`);
    }
  }, [form.number_of_guests]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
    // Reset table selection if time changes
    if (e.target.name === 'reservation_date' || e.target.name === 'reservation_time') {
      setForm(prev => ({ ...prev, [e.target.name]: e.target.value, table_number: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.table_number) {
      toast.error('Please select a table');
      return;
    }

    try {
      await api.post('/reservations', {
        customer_id: user.id,
        ...form,
      });

      toast.success('Reservation created successfully');
      setForm({
        reservation_date: '',
        reservation_time: '',
        number_of_guests: 1,
        table_number: null,
      });
      setBookedTables([]);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create reservation');
    }
  };

  const getTableStatus = (num) => {
    const isBooked = bookedTables.includes(num);
    const isTooSmall = TABLE_CONFIG[num] < form.number_of_guests;
    const isSelected = form.table_number === num;

    if (isBooked) return 'booked';
    if (isTooSmall) return 'too-small';
    if (isSelected) return 'selected';
    return 'available';
  };

  return (
    <div className="reservation-page">
      <h2 className="title" style={{ textAlign: 'center', marginBottom: '2rem' }}>🍽️ Book Your Table</h2>

      <div className="reservation-container">
        {/* Left Side - Form */}
        <div className="reservation-form card">
          <h3>Reservation Details</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>📅 Date</label>
              <input
                className="input"
                type="date"
                name="reservation_date"
                value={form.reservation_date}
                onChange={handleChange}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>

            <div className="form-group">
              <label>⏰ Time</label>
              <input
                className="input"
                type="time"
                name="reservation_time"
                value={form.reservation_time}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>👥 Number of Guests</label>
              <div className="guest-selector">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                  <button
                    key={n}
                    type="button"
                    className={`guest-btn ${form.number_of_guests === n ? 'active' : ''}`}
                    onClick={() => setForm({ ...form, number_of_guests: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {form.table_number && (
              <div className="summary-card">
                <h4>📋 Summary</h4>
                <p><strong>Date:</strong> {new Date(form.reservation_date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> {form.reservation_time}</p>
                <p><strong>Guests:</strong> {form.number_of_guests}</p>
                <p><strong>Table:</strong> T{form.table_number} ({TABLE_CONFIG[form.table_number]} Seats)</p>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary submit-btn"
              disabled={!form.table_number}
            >
              Confirm Reservation
            </button>
          </form>
        </div>

        {/* Right Side - Floor Plan */}
        <div className="floor-plan card">
          <h3>Select Your Table</h3>

          {!form.reservation_date || !form.reservation_time ? (
            <div className="select-date-prompt">
              <p>Please select a date and time to see available tables</p>
            </div>
          ) : loadingTables ? (
            <div className="loading-tables">
              <p>Checking availability...</p>
            </div>
          ) : (
            <>
              <div className="legend">
                <span className="legend-item available">Available</span>
                <span className="legend-item selected">Selected</span>
                <span className="legend-item booked">Booked</span>
                <span className="legend-item too-small">Too Small</span>
              </div>

              <div className="floor-layout">
                {/* Window Area - 2-Seaters */}
                <div className="table-section window-section">
                  <div className="section-label">Window Side</div>
                  <div className="table-row">
                    {[1, 2].map(num => (
                      <div
                        key={num}
                        className={`table-visual small ${getTableStatus(num)}`}
                        onClick={() => getTableStatus(num) === 'available' && setForm({ ...form, table_number: num })}
                      >
                        <span className="table-num">T{num}</span>
                        <span className="table-seats">{TABLE_CONFIG[num]} 👤</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Center Area - 4-Seaters */}
                <div className="table-section center-section">
                  <div className="section-label">Center</div>
                  <div className="table-grid">
                    {[3, 4, 5, 6].map(num => (
                      <div
                        key={num}
                        className={`table-visual medium ${getTableStatus(num)}`}
                        onClick={() => getTableStatus(num) === 'available' && setForm({ ...form, table_number: num })}
                      >
                        <span className="table-num">T{num}</span>
                        <span className="table-seats">{TABLE_CONFIG[num]} 👤</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Private Area - 8-Seaters */}
                <div className="table-section private-section">
                  <div className="section-label">Private Dining</div>
                  <div className="table-row">
                    {[7, 8].map(num => (
                      <div
                        key={num}
                        className={`table-visual large ${getTableStatus(num)}`}
                        onClick={() => getTableStatus(num) === 'available' && setForm({ ...form, table_number: num })}
                      >
                        <span className="table-num">T{num}</span>
                        <span className="table-seats">{TABLE_CONFIG[num]} 👤</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CreateReservation;
