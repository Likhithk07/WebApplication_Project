import React, { useState, useEffect } from 'react';
import api from '../services/api';
import './AdminDashboard.css';

const AdminDashboard = ({ onNavigate }) => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchStats();
        // Refresh every 60 seconds
        const interval = setInterval(fetchStats, 60000);
        return () => clearInterval(interval);
    }, []);

    const fetchStats = async () => {
        try {
            const res = await api.get('/dashboard/stats');
            setStats(res.data);
            setError(null);
        } catch (err) {
            console.error('Failed to fetch stats:', err);
            setError('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="admin-dashboard-home">
                <div className="loading-spinner">Loading dashboard...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-dashboard-home">
                <div className="error-message">{error}</div>
                <button className="btn btn-primary" onClick={fetchStats}>Retry</button>
            </div>
        );
    }

    return (
        <div className="admin-dashboard-home">
            <header className="dashboard-header">
                <h1>📊 Business Dashboard</h1>
                <p className="subtitle">Today: {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </header>

            {/* Low Stock Alerts */}
            {stats.lowStock.length > 0 && (
                <div className="alert-section">
                    <h3>⚠️ Low Stock Alerts</h3>
                    <div className="alert-cards">
                        {stats.lowStock.map((item, idx) => (
                            <div key={idx} className="alert-card danger">
                                <span className="item-name">{item.name}</span>
                                <span className="stock-level">
                                    {item.quantity} / {item.threshold}
                                </span>
                            </div>
                        ))}
                    </div>
                    <button
                        className="btn btn-sm btn-warning"
                        onClick={() => onNavigate && onNavigate('inventory')}
                    >
                        Manage Inventory →
                    </button>
                </div>
            )}

            {/* Quick Stats Grid */}
            <div className="stats-grid">
                <div className="stat-card primary">
                    <div className="stat-icon">📅</div>
                    <div className="stat-content">
                        <h3>{stats.reservations.total || 0}</h3>
                        <p>Reservations Today</p>
                        <small>{stats.reservations.cancelled || 0} cancelled</small>
                    </div>
                </div>

                <div className="stat-card success">
                    <div className="stat-icon">💰</div>
                    <div className="stat-content">
                        <h3>${parseFloat(stats.sales.total_sales || 0).toFixed(2)}</h3>
                        <p>Today's Sales</p>
                        <small>{stats.sales.paid_orders || 0} completed orders</small>
                    </div>
                </div>

                <div className="stat-card warning">
                    <div className="stat-icon">🍽️</div>
                    <div className="stat-content">
                        <h3>{stats.activeOrders || 0}</h3>
                        <p>Active Orders</p>
                        <small>In progress</small>
                    </div>
                </div>

                <div className="stat-card info">
                    <div className="stat-icon">👥</div>
                    <div className="stat-content">
                        <h3>{stats.totalGuests || 0}</h3>
                        <p>Total Guests</p>
                        <small>Expected today</small>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="quick-actions">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                    <button className="action-btn" onClick={() => onNavigate && onNavigate('reservations')}>
                        <span className="icon">📋</span>
                        <span>Reservations</span>
                    </button>
                    <button className="action-btn" onClick={() => onNavigate && onNavigate('inventory')}>
                        <span className="icon">📦</span>
                        <span>Inventory</span>
                    </button>
                    <button className="action-btn" onClick={() => onNavigate && onNavigate('users_list')}>
                        <span className="icon">👤</span>
                        <span>Users</span>
                    </button>
                    <button className="action-btn" onClick={() => onNavigate && onNavigate('recipes')}>
                        <span className="icon">🍳</span>
                        <span>Recipes</span>
                    </button>
                </div>
            </div>

            {/* Two Column Layout for Popular Items and Revenue */}
            <div className="insights-grid">
                {/* Popular Items */}
                <div className="insight-card">
                    <h3>🔥 Popular Items Today</h3>
                    {stats.popularItems.length === 0 ? (
                        <p className="empty-state">No orders yet</p>
                    ) : (
                        <ul className="popular-list">
                            {stats.popularItems.map((item, idx) => (
                                <li key={idx}>
                                    <span className="rank">#{idx + 1}</span>
                                    <span className="name">{item.name}</span>
                                    <span className="count">{item.total_ordered} sold</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Revenue by Category */}
                <div className="insight-card">
                    <h3>📈 Revenue by Category</h3>
                    {stats.categoryRevenue.length === 0 ? (
                        <p className="empty-state">No sales yet</p>
                    ) : (
                        <ul className="revenue-list">
                            {stats.categoryRevenue.map((cat, idx) => (
                                <li key={idx}>
                                    <span className="category">{cat.category}</span>
                                    <span className="revenue">${parseFloat(cat.revenue || 0).toFixed(2)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {/* Refresh Button */}
            <div className="refresh-section">
                <button className="btn btn-secondary" onClick={fetchStats}>
                    🔄 Refresh Data
                </button>
                <small>Auto-refreshes every 60 seconds</small>
            </div>
        </div>
    );
};

export default AdminDashboard;
