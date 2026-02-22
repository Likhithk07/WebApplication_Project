
import { useState, useEffect } from 'react';
import api from '../services/api';

function MenuSelect({ onAddItems, onCancel }) {
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    // State for cart: { [id]: { ...item, quantity } }
    const [cart, setCart] = useState({});

    // Search & Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');

    useEffect(() => {
        const fetchMenu = async () => {
            try {
                const res = await api.get('/menu');
                setMenuItems(res.data);
            } catch (err) {
                console.error('Failed to load menu', err);
            } finally {
                setLoading(false);
            }
        };
        fetchMenu();
    }, []);

    const updateCart = (item, delta) => {
        setCart(prev => {
            const existing = prev[item.id];
            const currentQty = existing ? existing.quantity : 0;
            const newQty = currentQty + delta;

            if (newQty <= 0) {
                const { [item.id]: _, ...rest } = prev;
                return rest;
            }

            return {
                ...prev,
                [item.id]: { ...item, quantity: newQty }
            };
        });
    };

    const handleConfirm = () => {
        const items = Object.values(cart);
        if (items.length === 0) return;
        onAddItems(items);
    };

    const totalCartItems = Object.values(cart).reduce((acc, item) => acc + item.quantity, 0);
    const totalCartValue = Object.values(cart).reduce((acc, item) => acc + (item.price * item.quantity), 0).toFixed(2);

    // Filter Logic
    const categories = ['All', ...new Set(menuItems.map(item => item.category))];
    const filteredItems = menuItems.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
        return matchesSearch && matchesCategory;
    });

    if (loading) return <p>Loading menu...</p>;

    return (
        <div className="modal-overlay">
            <div className="modal-content card" style={{ maxWidth: '900px', width: '90%', height: '90vh', padding: '0', display: 'flex', flexDirection: 'column' }}>
                {/* Header */}
                <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>Add Menu Items</h3>
                        <button className="btn btn-secondary" onClick={onCancel}>Close</button>
                    </div>

                    {/* Search & Filter Controls */}
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <input
                            type="text"
                            placeholder="Search menu..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                flex: 1,
                                padding: '10px',
                                borderRadius: '8px',
                                border: '1px solid var(--border-color)',
                                minWidth: '200px'
                            }}
                        />
                    </div>

                    {/* Categories */}
                    <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '5px' }}>
                        {categories.map(cat => (
                            <button
                                key={cat}
                                className={`btn ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setActiveCategory(cat)}
                                style={{ whiteSpace: 'nowrap', borderRadius: '20px', padding: '6px 16px' }}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Body - Scrollable */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem', alignContent: 'start' }}>
                    {filteredItems.length === 0 ? (
                        <p className="text-muted" style={{ gridColumn: '1/-1', textAlign: 'center' }}>No items found.</p>
                    ) : (
                        filteredItems.map(item => {
                            const inCart = cart[item.id];
                            const qty = inCart ? inCart.quantity : 0;

                            return (
                                <div key={item.id} style={{
                                    border: inCart ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    padding: '1rem',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.5rem',
                                    backgroundColor: 'var(--bg-body)',
                                    transition: 'all 0.2s',
                                    boxShadow: inCart ? '0 4px 12px rgba(0,0,0,0.1)' : 'none'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>{item.name}</span>
                                        <span style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>${item.price}</span>
                                    </div>
                                    <small style={{ color: 'var(--text-muted)' }}>{item.category}</small>

                                    <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
                                        {!inCart ? (
                                            <button
                                                className="btn btn-primary"
                                                style={{ width: '100%' }}
                                                onClick={() => updateCart(item, 1)}
                                            >
                                                Add
                                            </button>
                                        ) : (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-card)', borderRadius: '4px', border: '1px solid var(--primary-color)' }}>
                                                <button
                                                    className="btn"
                                                    style={{ padding: '6px 15px', background: 'transparent', color: 'var(--text-main)', border: 'none' }}
                                                    onClick={() => updateCart(item, -1)}
                                                >
                                                    -
                                                </button>
                                                <span style={{ fontWeight: 'bold' }}>{qty}</span>
                                                <button
                                                    className="btn"
                                                    style={{ padding: '6px 15px', background: 'transparent', color: 'var(--text-main)', border: 'none' }}
                                                    onClick={() => updateCart(item, 1)}
                                                >
                                                    +
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer - Cart Summary */}
                {totalCartItems > 0 && (
                    <div style={{
                        padding: '1.5rem',
                        borderTop: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-card)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        boxShadow: '0 -4px 10px rgba(0,0,0,0.05)'
                    }}>
                        <div>
                            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{totalCartItems} items selected</span>
                            <span style={{ margin: '0 15px', color: 'var(--border-color)' }}>|</span>
                            <span style={{ fontSize: '1.2rem', color: 'var(--primary-color)', fontWeight: 'bold' }}>Total: ${totalCartValue}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button className="btn btn-secondary" onClick={() => setCart({})}>Clear</button>
                            <button className="btn btn-primary" style={{ padding: '10px 30px', fontSize: '1.1rem' }} onClick={handleConfirm}>
                                Proceed to Order &rarr;
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default MenuSelect;
