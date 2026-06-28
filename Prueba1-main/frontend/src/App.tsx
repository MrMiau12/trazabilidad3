import { Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import './App.css';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';
import FarmsPage from './pages/FarmsPage';
import FarmDetailPage from './pages/FarmDetailPage';
import AnimalRegisterPage from './pages/AnimalRegisterPage';
import AnimalDetailPage from './pages/AnimalDetailPage';
import SearchPage from './pages/SearchPage';
import UsersPage from './pages/UsersPage';
import ReportsPage from './pages/ReportsPage';

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'Administrador',
  TECHNICIAN: 'Técnico',
  PRODUCER: 'Productor',
  STUDENT: 'Estudiante',
};

function AppLayout() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, hasRole } = useAuth();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', icon: '📊', label: 'Dashboard', exact: true },
    { to: '/farms', icon: '🏡', label: 'Fincas' },
    { to: '/animals/new', icon: '🐄', label: 'Registrar Animal', hideForRoles: ['STUDENT'] },
    { to: '/search', icon: '🔍', label: 'Buscar por Arete' },
    { to: '/reports', icon: '📈', label: 'Reportes' },
  ];

  const adminItems = [
    { to: '/users', icon: '👥', label: 'Usuarios', roles: ['SUPER_ADMIN'] },
  ];

  const getPageTitle = () => {
    if (location.pathname === '/') return 'Dashboard';
    if (location.pathname.startsWith('/farms') && location.pathname !== '/farms') return 'Detalle de Finca';
    if (location.pathname === '/farms') return 'Gestión de Fincas';
    if (location.pathname === '/animals/new') return 'Registrar Animal';
    if (location.pathname.startsWith('/animals/')) return 'Ficha del Animal';
    if (location.pathname === '/search') return 'Búsqueda por Arete / Chip';
    if (location.pathname === '/users') return 'Gestión de Usuarios';
    if (location.pathname === '/reports') return 'Reportes';
    return '';
  };

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-header">
          <span className="logo-icon">🐄</span>
          <div>
            <h1>Trazabilidad</h1>
            <div className="subtitle">Bovina Charolais</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">Módulos</div>
          {navItems
            .filter(item => !item.hideForRoles || !item.hideForRoles.some(r => user?.role === r))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}

          {/* Admin section */}
          {hasRole('SUPER_ADMIN') && (
            <>
              <div className="nav-section" style={{ marginTop: 8 }}>Administración</div>
              {adminItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        {/* User info at bottom */}
        <div className="sidebar-user">
          <div className="sidebar-user-info">
            <div className="sidebar-user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            <div className="sidebar-user-details">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{roleLabels[user?.role ?? ''] ?? user?.role}</div>
            </div>
          </div>
          <button className="sidebar-logout-btn" onClick={handleLogout} title="Cerrar Sesión">
            ⏻
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="main-content">
        <header className="top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="hamburger-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
              ☰
            </button>
            <span style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '14px' }}>
              {getPageTitle()}
            </span>
          </div>
          <form onSubmit={handleSearch} className="search-box">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Buscar animal por arete..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
        </header>

        <main className="content-area">
          <Routes>
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/farms" element={<ProtectedRoute><FarmsPage /></ProtectedRoute>} />
            <Route path="/farms/:id" element={<ProtectedRoute><FarmDetailPage /></ProtectedRoute>} />
            <Route path="/animals/new" element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'TECHNICIAN', 'PRODUCER']}>
                <AnimalRegisterPage />
              </ProtectedRoute>
            } />
            <Route path="/animals/:id" element={<ProtectedRoute><AnimalDetailPage /></ProtectedRoute>} />
            <Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
            <Route path="/users" element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <UsersPage />
              </ProtectedRoute>
            } />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/*" element={<AppLayout />} />
      </Routes>
    </AuthProvider>
  );
}
