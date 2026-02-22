import { useState, useEffect } from 'react';
import './Modal.css';
import Login from './components/Login';
import Register from './components/Register';
import LandingPage from './components/LandingPage';
// import CreateUser from './components/CreateUser'; // Deleted
import CreateReservation from './components/CreateReservation';
import ViewReservations from './components/ViewReservations';
import AdminReservationDashboard from './components/AdminReservationDashboard';
import StaffDashboard from './components/StaffDashboard';
import Orders from './components/Orders';
import Inventory from './components/Inventory';
import RecipeManager from './components/RecipeManager';
import AdminDashboard from './components/AdminDashboard';
// ... imports

import ManageUsers from './components/ManageUsers';
import CustomerDashboard from './components/CustomerDashboard';
import Waves from './components/Waves';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';
import LiveClock from './components/LiveClock';

import SettingsButton from './components/SettingsButton';

function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('landing');
  const [theme, setTheme] = useState('light');
  const [currentModel, setCurrentModel] = useState('burger');

  // Load theme and model from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const savedModel = localStorage.getItem('currentModel') || 'burger';
    setCurrentModel(savedModel);
  }, []);

  const changeModel = (model) => {
    setCurrentModel(model);
    localStorage.setItem('currentModel', model);
  };



  // Restore session
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);

      // Restore view based on role if currently on landing
      if (view === 'landing') {
        if (parsedUser.role === 'ADMIN') setView('admin_dashboard');
        // else if (parsedUser.role === 'STAFF') setView('orders'); // OLD
        else if (parsedUser.role === 'STAFF') setView('staff_dashboard'); // NEW
        else setView('dashboard'); // Default for Customer
      }
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  // If not logged in → show public pages
  // If not logged in → show public pages with Waves background
  if (!user) {
    let content;
    if (view === 'register') {
      content = <Register onNavigate={setView} />;
    } else if (view === 'login') {
      content = <Login onLogin={(u) => {
        setUser(u);
        // Set default view based on role
        if (u.role === 'ADMIN') setView('admin_dashboard');
        // else if (u.role === 'STAFF') setView('orders'); // OLD
        else if (u.role === 'STAFF') setView('staff_dashboard'); // NEW
        else setView('dashboard');
      }} onNavigate={setView} />;
    } else {
      content = <LandingPage onNavigate={setView} currentModel={currentModel} />;
    }

    return (
      <div style={{ position: 'relative', minHeight: '100vh', backgroundColor: theme === 'light' ? '#f3f4f6' : '#111827' }}>
        {/* ... (keep existing JSX) ... */}
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
          <Waves
            lineColor={theme === 'light' ? '#2563eb' : '#60a5fa'}
            backgroundColor="transparent"
            waveSpeedX={0.0125}
            waveSpeedY={0.01}
            waveAmpX={40}
            waveAmpY={20}
            friction={0.9}
            tension={0.01}
            maxCursorMove={120}
            xGap={12}
            yGap={36}
          />
        </div>

        {/* Settings Button */}
        <SettingsButton
          theme={theme}
          toggleTheme={toggleTheme}
          currentModel={currentModel}
          setModel={changeModel}
        />

        <div style={{ position: 'relative', zIndex: 1 }}>
          {content}
        </div>
      </div>
    );
  }



  const handleLogout = () => {
    setUser(null);
    setView('landing');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="logo">DineFlow 🍔</div>

        <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
          {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
        </button>

        <nav className="nav-links">
          {user.role === 'CUSTOMER' && (
            <>
              <button
                className={`nav-btn ${view === 'dashboard' ? 'active' : ''}`}
                onClick={() => setView('dashboard')}
              >
                🥘 My Orders
              </button>
              <button
                className={`nav-btn ${view === 'reserve' ? 'active' : ''}`}
                onClick={() => setView('reserve')}
              >
                📅 New Reservation
              </button>
              <button
                className={`nav-btn ${view === 'view' ? 'active' : ''}`}
                onClick={() => setView('view')}
              >
                📋 My Reservations
              </button>
            </>
          )}

          {user.role === 'STAFF' && (
            <>
              <button
                className={`nav-btn ${view === 'staff_dashboard' ? 'active' : ''}`}
                onClick={() => setView('staff_dashboard')}
              >
                🍽️ Staff Floor
              </button>
              <button
                className={`nav-btn ${view === 'orders' ? 'active' : ''}`}
                onClick={() => setView('orders')}
              >
                🥘 Orders List
              </button>
            </>
          )}

          {user.role === 'ADMIN' && (
            <>
              <button
                className={`nav-btn ${view === 'admin_dashboard' ? 'active' : ''}`}
                onClick={() => setView('admin_dashboard')}
              >
                📊 Dashboard
              </button>
              <button
                className={`nav-btn ${view === 'inventory' ? 'active' : ''}`}
                onClick={() => setView('inventory')}
              >
                📦 Inventory
              </button>
              <button
                className={`nav-btn ${view === 'recipes' ? 'active' : ''}`}
                onClick={() => setView('recipes')}
              >
                🥗 Manage Recipes
              </button>

              <button
                className={`nav-btn ${view === 'users_list' ? 'active' : ''}`}
                onClick={() => setView('users_list')}
              >
                👥 Manage Users
              </button>

              <button
                className={`nav-btn ${view === 'reservations' ? 'active' : ''}`}
                onClick={() => setView('reservations')}
              >
                📅 Reservations
              </button>
            </>
          )}
        </nav>

        <div className="user-profile">
          <small style={{ color: 'var(--text-muted)' }}>Logged in as</small>
          <strong>{user.name}</strong>
          <span className="badge" style={{
            fontSize: '0.8rem',
            color: 'var(--primary-color)',
            textTransform: 'uppercase',
            fontWeight: 'bold'
          }}>{user.role}</span>
          <br />
          <button className="btn btn-secondary" onClick={handleLogout} style={{ width: '100%' }}>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Header Title based on View */}
        <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          {user && (
            <LiveClock />
          )}
        </header>

        <div className="content-wrapper card">


          {user.role === 'CUSTOMER' && view === 'dashboard' && <CustomerDashboard />}
          {user.role === 'CUSTOMER' && view === 'reserve' && <CreateReservation user={user} />}
          {user.role === 'CUSTOMER' && view === 'view' && <ViewReservations user={user} />}

          {user.role === 'STAFF' && view === 'staff_dashboard' && <StaffDashboard user={user} />}
          {user.role === 'STAFF' && view === 'orders' && <Orders />}

          {user.role === 'ADMIN' && view === 'admin_dashboard' && <AdminDashboard onNavigate={setView} />}
          {user.role === 'ADMIN' && view === 'inventory' && <Inventory />}
          {/* {user.role === 'ADMIN' && view === 'users' && <CreateUser />} */}
          {user.role === 'ADMIN' && view === 'users_list' && <ManageUsers />}
          {user.role === 'ADMIN' && view === 'recipes' && <RecipeManager />}
          {user.role === 'ADMIN' && view === 'reservations' && <AdminReservationDashboard user={user} />}

          {/* Default Welcome Message if no view selected */}
          {!['dashboard', 'reserve', 'view', 'orders', 'inventory', 'users', 'users_list', 'reservations', 'staff_dashboard', 'admin_dashboard', 'recipes'].includes(view) && (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <h2>Welcome back, {user.name}!</h2>
              <p style={{ color: 'var(--text-muted)' }}>Select an option from the menu to get started.</p>
              {/* Debug info */}
              <p style={{ display: 'none' }}>Current View: {view}</p>
            </div>
          )}
        </div>
      </main>
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop={false} closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover theme="colored" />
    </div>
  );
}

export default App;
