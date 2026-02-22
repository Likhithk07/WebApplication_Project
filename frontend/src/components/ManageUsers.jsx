import { useEffect, useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';

function ManageUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);


    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'CUSTOMER',
    });
    const [editingUser, setEditingUser] = useState(null);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load users');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this user?')) return;
        try {
            await api.delete(`/users/${id}`);
            toast.success('User deleted successfully');
            setUsers(prev => prev.filter(u => u.id !== id));
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.error || 'Failed to delete user');
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingUser) {
                // Update
                await api.patch(`/users/${editingUser.id}`, formData);
                toast.success(`User ${formData.name} updated successfully!`);
            } else {
                // Create
                let endpoint = '/users';
                if (formData.role === 'STAFF' || formData.role === 'ADMIN') {
                    endpoint = '/users/create-staff';
                }

                // Password Validation for new users
                const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
                if (!passwordRegex.test(formData.password)) {
                    toast.error('Password must be at least 8 chars, with 1 uppercase, 1 lowercase, and 1 number.');
                    return;
                }

                await api.post(endpoint, formData);
                toast.success(`User ${formData.name} created successfully!`);
            }

            // Reset and close
            setFormData({ name: '', email: '', password: '', role: 'CUSTOMER' });
            setEditingUser(null);
            setIsModalOpen(false);
            fetchUsers();

        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.error || 'Failed to process user');
        }
    };

    const handleEdit = (user) => {
        setEditingUser(user);
        setFormData({
            name: user.name,
            email: user.email,
            password: '', // Password optional on edit
            role: user.role
        });
        setIsModalOpen(true);
    };

    // Filter State
    const [activeTab, setActiveTab] = useState('ALL'); // ALL, ADMIN, STAFF, CUSTOMER

    const filteredUsers = users.filter(u => {
        if (activeTab === 'ALL') return true;
        return u.role === activeTab;
    });

    const tabs = [
        { id: 'ALL', label: 'All Users' },
        { id: 'ADMIN', label: 'Admins' },
        { id: 'STAFF', label: 'Staff' },
        { id: 'CUSTOMER', label: 'Customers' }
    ];

    return (
        <div>
            <h2 className="title">Manage Staff & Users</h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                {/* Tabs */}
                <div style={{ display: 'flex', gap: '10px' }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '20px',
                                cursor: 'pointer',
                                fontWeight: '600',
                                backgroundColor: activeTab === tab.id ? 'var(--primary-color)' : 'var(--bg-body)',
                                color: activeTab === tab.id ? 'white' : 'var(--text-muted)',
                                border: activeTab === tab.id ? 'none' : '1px solid var(--border-color)',
                                transition: 'all 0.2s'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <button className="btn" onClick={() => {
                    setEditingUser(null);
                    setFormData({ name: '', email: '', password: '', role: 'CUSTOMER' });
                    setIsModalOpen(true);
                }}>➕ Create New User</button>
            </div>

            {loading ? <p>Loading...</p> : (
                <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                                        No users found in this category.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map(u => (
                                    <tr key={u.id}>
                                        <td>{u.id}</td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{u.name.charAt(0)}</div>
                                                {u.name}
                                            </div>
                                        </td>
                                        <td>{u.email}</td>
                                        <td>
                                            <span style={{
                                                padding: '2px 8px',
                                                borderRadius: '4px',
                                                backgroundColor: 'var(--bg-body)',
                                                border: '1px solid var(--border-color)',
                                                textTransform: 'uppercase',
                                                fontSize: '0.8rem',
                                                fontWeight: '600'
                                            }}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                className="btn btn-secondary"
                                                style={{ padding: '6px 12px', fontSize: '0.9rem' }}
                                                onClick={() => handleEdit(u)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                className="btn btn-danger"
                                                style={{ padding: '6px 12px', fontSize: '0.9rem' }}
                                                onClick={() => handleDelete(u.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Create User Modal */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content card" style={{ maxWidth: '500px', width: '90%' }}>
                        <h3>{editingUser ? 'Edit User Details' : 'Create New User'}</h3>
                        <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div>
                                <label>Full Name</label>
                                <input
                                    className="input"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    required
                                    placeholder="Ex. John Doe"
                                />
                            </div>
                            <div>
                                <label>Email Address</label>
                                <input
                                    className="input"
                                    type="email"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    required
                                    placeholder="Ex. john@example.com"
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label>Password</label>
                                    <input
                                        className="input"
                                        type="password"
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        placeholder={editingUser ? "Leave blank to keep current" : "Min 8 chars"}
                                        required={!editingUser}
                                    />
                                </div>
                                <div>
                                    <label>Role</label>
                                    <select
                                        className="input"
                                        value={formData.role}
                                        onChange={e => setFormData({ ...formData, role: e.target.value })}
                                    >
                                        <option value="CUSTOMER">Customer</option>
                                        <option value="STAFF">Staff</option>
                                        <option value="ADMIN">Admin</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => { setIsModalOpen(false); setEditingUser(null); }}>Cancel</button>
                                <button type="submit" className="btn">{editingUser ? 'Update User' : 'Create User'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ManageUsers;
