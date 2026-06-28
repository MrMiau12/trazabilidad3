import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

/**
 * ProtectedRoute — Wraps pages to enforce authentication and role-based access.
 * - If not authenticated → redirect to /login
 * - If authenticated but wrong role → show access denied
 * - If authenticated and authorized → render children
 */
export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🔒</div>
        <h2>Acceso Denegado</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>
          No tienes permisos para acceder a esta sección.
          <br />
          Tu rol: <strong>{user.role}</strong> — Roles requeridos: <strong>{allowedRoles.join(', ')}</strong>
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
