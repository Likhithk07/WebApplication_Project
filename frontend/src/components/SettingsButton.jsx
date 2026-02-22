import { useState } from 'react';

function SettingsButton({ theme, toggleTheme, currentModel, setModel }) {
    const [isOpen, setIsOpen] = useState(false);

    const models = [
        { id: 'burger', label: '🍔 Burger', icon: '🍔' },
        { id: 'cappuccino', label: '☕ Coffee', icon: '☕' },
    ];

    return (
        <div style={{ position: 'fixed', bottom: '20px', left: '20px', zIndex: 1000 }}>
            {isOpen && (
                <div className="card" style={{
                    position: 'absolute',
                    bottom: '60px',
                    left: '0',
                    width: '200px',
                    padding: '1rem',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    marginBottom: '10px',
                    animation: 'fadeIn 0.2s ease-in-out'
                }}>
                    <h4 style={{ margin: '0 0 1rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        Settings
                        <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>✖️</button>
                    </h4>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Theme</label>
                        <button
                            className="btn btn-secondary"
                            onClick={toggleTheme}
                            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                        >
                            {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
                        </button>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Home 3D Icon</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {models.map(m => (
                                <button
                                    key={m.id}
                                    onClick={() => setModel(m.id)}
                                    style={{
                                        padding: '8px',
                                        borderRadius: '8px',
                                        border: currentModel === m.id ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                                        backgroundColor: currentModel === m.id ? 'var(--bg-body)' : 'transparent',
                                        color: 'var(--text-main)',
                                        cursor: 'pointer',
                                        textAlign: 'left',
                                        fontWeight: currentModel === m.id ? 'bold' : 'normal',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    fontSize: '1.5rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                title="Settings"
            >
                ⚙️
            </button>
        </div>
    );
}

export default SettingsButton;
