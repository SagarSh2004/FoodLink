import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useState, useEffect } from 'react';
import { LayoutDashboard, MapPin, Zap, BarChart3, Package, User, Bell, LogOut, Menu, X, Heart, Truck } from 'lucide-react';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import DonorDashboard from './pages/DonorDashboard';
import RecipientDashboard from './pages/RecipientDashboard';
import MapExplorer from './pages/MapExplorer';
import AIMatching from './pages/AIMatching';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';

import api from './utils/api';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-page"><div className="loading-spinner"></div></div>;
  if (!user) return <Navigate to="/login" />;
  return children;
}

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (user) {
      api.getNotifications().then(setNotifications).catch(() => {});
    }
  }, [user, location.pathname]);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (['/login', '/register', '/'].includes(location.pathname)) return null;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span style={{ fontSize: '1.5rem' }}>🍽️</span>
        <span>FoodLink</span>
      </Link>

      <ul className="navbar-nav">
        <li>
          <Link to={user?.role === 'donor' ? '/donor' : '/recipient'} className={location.pathname.includes('/donor') || location.pathname.includes('/recipient') ? 'active' : ''}>
            <LayoutDashboard size={16} /> Dashboard
          </Link>
        </li>
        <li>
          <Link to="/map" className={location.pathname === '/map' ? 'active' : ''}>
            <MapPin size={16} /> Map
          </Link>
        </li>
        <li>
          <Link to="/matching" className={location.pathname === '/matching' ? 'active' : ''}>
            <Zap size={16} /> AI Match
          </Link>
        </li>
        <li>
          <Link to="/analytics" className={location.pathname === '/analytics' ? 'active' : ''}>
            <BarChart3 size={16} /> Analytics
          </Link>
        </li>
      </ul>

      <div className="navbar-actions">
        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button className="notification-btn" onClick={() => setShowNotifications(!showNotifications)}>
            <Bell size={18} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>
          {showNotifications && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, marginTop: '8px',
              width: '340px', background: 'var(--bg-primary)', border: '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius-lg)', boxShadow: 'var(--shadow-xl)', zIndex: 100,
              maxHeight: '400px', overflowY: 'auto',
            }} className="animate-slideDown">
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>
                Notifications ({unreadCount} unread)
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>No notifications</div>
              ) : notifications.slice(0, 10).map(n => (
                <div key={n.id} style={{
                  padding: '12px 16px', borderBottom: '1px solid var(--border-color)',
                  background: n.is_read ? 'transparent' : 'var(--primary-50)',
                  cursor: 'pointer',
                }} onClick={() => { api.markNotificationRead(n.id); setNotifications(prev => prev.map(p => p.id === n.id ? { ...p, is_read: true } : p)); }}>
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>{n.title}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{n.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User Avatar */}
        <Link to="/profile" className="user-avatar">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </Link>
      </div>
    </nav>
  );
}

function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();

  if (['/login', '/register', '/', '/map'].includes(location.pathname)) return null;

  const donorLinks = [
    { path: '/donor', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { path: '/map', icon: <MapPin size={18} />, label: 'Surplus Map' },
    { path: '/matching', icon: <Zap size={18} />, label: 'AI Matching' },
    { path: '/analytics', icon: <BarChart3 size={18} />, label: 'Analytics' },
    { path: '/profile', icon: <User size={18} />, label: 'Profile' },
  ];

  const recipientLinks = [
    { path: '/recipient', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { path: '/map', icon: <MapPin size={18} />, label: 'Surplus Map' },
    { path: '/matching', icon: <Zap size={18} />, label: 'AI Matching' },
    { path: '/analytics', icon: <BarChart3 size={18} />, label: 'Analytics' },
    { path: '/profile', icon: <User size={18} />, label: 'Profile' },
  ];

  const links = user?.role === 'donor' ? donorLinks : recipientLinks;

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-section-title">Navigation</div>
        <ul className="sidebar-nav">
          {links.map(link => (
            <li key={link.path}>
              <Link to={link.path} className={location.pathname === link.path ? 'active' : ''}>
                <span className="nav-icon">{link.icon}</span>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="sidebar-section" style={{ marginTop: 'auto', padding: '16px' }}>
        <div className="card-gradient" style={{ padding: '16px', fontSize: '13px' }}>
          <strong style={{ color: 'var(--primary-700)' }}>🌟 Quick Tip</strong>
          <p style={{ color: 'var(--text-muted)', marginTop: '6px', fontSize: '12px', lineHeight: 1.5 }}>
            Use the AI Matching feature to automatically find the best recipients for your surplus food.
          </p>
        </div>
      </div>
    </aside>
  );
}

function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const isPublicPage = ['/', '/login', '/register'].includes(location.pathname);
  const isMapPage = location.pathname === '/map';

  if (isPublicPage) {
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    );
  }

  return (
    <>
      <Navbar />
      <div className="app-layout">
        {!isMapPage && <Sidebar />}
        <main className={`main-content ${isMapPage ? 'full-width' : ''}`}>
          <Routes>
            <Route path="/donor" element={<ProtectedRoute><DonorDashboard /></ProtectedRoute>} />
            <Route path="/recipient" element={<ProtectedRoute><RecipientDashboard /></ProtectedRoute>} />
            <Route path="/map" element={<ProtectedRoute><MapExplorer /></ProtectedRoute>} />
            <Route path="/matching" element={<ProtectedRoute><AIMatching /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to={user?.role === 'donor' ? '/donor' : '/recipient'} />} />
          </Routes>
        </main>
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayout />
      </Router>
    </AuthProvider>
  );
}
