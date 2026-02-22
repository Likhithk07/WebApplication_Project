import { useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';

function Register({ onNavigate }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Password Validation
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(password)) {
            setError('Password must be at least 8 chars, with 1 uppercase, 1 lowercase, and 1 number.');
            return;
        }

        setLoading(true);

        try {
            await api.post('/users', { name, email, password });
            toast.success('Registration successful! Please login.');
            onNavigate('login');
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container" style={{ background: 'transparent' }}>
            <div className="login-card glow-card">
                <h2 className="title" style={{ textAlign: 'center' }}>Create Account</h2>

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Full Name</label>
                        <input
                            className="input"
                            type="text"
                            placeholder="John Doe"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Email</label>
                        <input
                            className="input"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Password</label>
                        <input
                            className="input"
                            type="password"
                            placeholder="Choose a password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="btn btn-glow" style={{ width: '100%', padding: '12px' }} disabled={loading}>
                        {loading ? 'Creating Account...' : 'Sign Up'}
                    </button>
                </form>

                {error && <p className="text-danger" style={{ textAlign: 'center', marginTop: '1rem' }}>{error}</p>}

                <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                    <button
                        className="btn btn-secondary"
                        onClick={() => onNavigate('login')}
                        style={{ border: 'none', background: 'none', color: 'var(--primary-color)', textDecoration: 'underline' }}
                    >
                        Already have an account? Login
                    </button>
                </div>
                <div style={{ marginTop: '0.5rem', textAlign: 'center' }}>
                    <button
                        className="btn btn-secondary"
                        onClick={() => onNavigate('landing')}
                        style={{ border: 'none', background: 'none', color: 'var(--text-muted)' }}
                    >
                        Back to Home
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Register;
