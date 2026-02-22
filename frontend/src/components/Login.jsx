import { useState } from 'react';
import api from '../services/api';

function Login({ onLogin, onNavigate }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showDemoCredentials, setShowDemoCredentials] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const handleCopy = (text, fieldId) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleAutoFill = (fillEmail, fillPassword) => {
    setEmail(fillEmail);
    setPassword(fillPassword);
    setShowDemoCredentials(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div className="login-container" style={{ background: 'transparent' }}>
      <div className="login-card glow-card">
        <h2 className="title" style={{ textAlign: 'center' }}>Welcome to <span style={{ color: 'var(--primary-color)' }}>DineFlow</span></h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '2rem' }}>Please sign in to continue</p>

        <form onSubmit={handleSubmit}>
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
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-glow" style={{ width: '100%', padding: '12px' }}>Login</button>
        </form>

        {error && <p className="text-danger" style={{ textAlign: 'center', marginTop: '1rem' }}>{error}</p>}

        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <button
            className="btn btn-secondary"
            onClick={() => onNavigate('register')}
            style={{ border: 'none', background: 'none', color: 'var(--primary-color)', textDecoration: 'underline' }}
          >
            Don't have an account? Sign up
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

      {/* Demo Credentials Floating Button */}
      <button
        onClick={() => setShowDemoCredentials(true)}
        style={{
          position: 'fixed',
          left: '0',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'var(--primary-color)',
          color: '#fff',
          border: 'none',
          padding: '30px 10px',
          borderTopRightRadius: '8px',
          borderBottomRightRadius: '8px',
          cursor: 'pointer',
          zIndex: 1000,
          boxShadow: '2px 0 5px rgba(0,0,0,0.2)',
          fontWeight: '500',
          writingMode: 'vertical-rl',
          textOrientation: 'mixed'
        }}
      >
        Demo Credentials
      </button>

      {/* Demo Credentials Modal */}
      {showDemoCredentials && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1001
        }}>
          <div style={{
            background: 'var(--bg-card)',
            padding: '2rem',
            borderRadius: '12px',
            position: 'relative',
            maxWidth: '90%',
            width: '400px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-md)'
          }}>
            <button
              onClick={() => setShowDemoCredentials(false)}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '1.5rem',
                cursor: 'pointer'
              }}
            >
              &times;
            </button>
            <h3 style={{ marginBottom: '1.5rem', textAlign: 'center', color: 'var(--text-main)' }}>Demo Credentials</h3>

            <div style={{ marginBottom: '1.5rem' }}>
              <p style={{ color: 'var(--text-main)', fontSize: '1rem', marginBottom: '0.8rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Admin</p>

              <div style={{ marginBottom: '0.8rem' }}>
                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.3rem' }}>ID</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-body)', padding: '10px', borderRadius: '8px' }}>
                  <code style={{ color: 'var(--primary-color)' }}>admin@dineflow.com</code>
                  <button
                    onClick={() => handleCopy('admin@dineflow.com', 'adminemail')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: copiedField === 'adminemail' ? 'var(--success)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: copiedField === 'adminemail' ? 'bold' : 'normal',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {copiedField === 'adminemail' ? 'Copied! ✓' : 'Copy'}
                  </button>
                </div>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.3rem' }}>Password</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-body)', padding: '10px', borderRadius: '8px' }}>
                  <code style={{ color: 'var(--primary-color)' }}>admin123</code>
                  <button
                    onClick={() => handleCopy('admin123', 'adminpass')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: copiedField === 'adminpass' ? 'var(--success)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: copiedField === 'adminpass' ? 'bold' : 'normal',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {copiedField === 'adminpass' ? 'Copied! ✓' : 'Copy'}
                  </button>
                </div>
              </div>

              <button
                onClick={() => handleAutoFill('admin@dineflow.com', 'admin123')}
                className="btn btn-glow"
                style={{
                  width: '100%',
                  marginTop: '1rem',
                  padding: '8px',
                  fontSize: '0.9rem',
                  borderRadius: '8px'
                }}
              >
                Use Admin Credentials
              </button>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <p style={{ color: 'var(--text-main)', fontSize: '1rem', marginBottom: '0.8rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Staff</p>

              <div style={{ marginBottom: '0.8rem' }}>
                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.3rem' }}>ID</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-body)', padding: '10px', borderRadius: '8px' }}>
                  <code style={{ color: 'var(--primary-color)' }}>staff@dineflow.com</code>
                  <button
                    onClick={() => handleCopy('staff@dineflow.com', 'staffemail')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: copiedField === 'staffemail' ? 'var(--success)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: copiedField === 'staffemail' ? 'bold' : 'normal',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {copiedField === 'staffemail' ? 'Copied! ✓' : 'Copy'}
                  </button>
                </div>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.3rem' }}>Password</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-body)', padding: '10px', borderRadius: '8px' }}>
                  <code style={{ color: 'var(--primary-color)' }}>staff123</code>
                  <button
                    onClick={() => handleCopy('staff123', 'staffpass')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: copiedField === 'staffpass' ? 'var(--success)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: copiedField === 'staffpass' ? 'bold' : 'normal',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {copiedField === 'staffpass' ? 'Copied! ✓' : 'Copy'}
                  </button>
                </div>
              </div>

              <button
                onClick={() => handleAutoFill('staff@dineflow.com', 'staff123')}
                className="btn btn-glow"
                style={{
                  width: '100%',
                  marginTop: '1rem',
                  padding: '8px',
                  fontSize: '0.9rem',
                  borderRadius: '8px'
                }}
              >
                Use Staff Credentials
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
