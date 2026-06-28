import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStats, type Stats } from '../services/animal.api';
import { useAuth } from '../contexts/AuthContext';

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => setError('No se pudo cargar el dashboard. Asegúrate de que el backend está corriendo.'))
      .finally(() => setLoading(false));
  }, []);

  const eventTypeLabel: Record<string, string> = {
    WEIGHT: '⚖️ Pesaje', VACCINE: '💉 Vacuna', TREATMENT: '🩺 Tratamiento',
    MOVEMENT: '📦 Traslado', REPRODUCTION: '🐮 Reproducción', DEATH: '💀 Muerte', SALE: '💰 Venta',
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: 14 }}>
            Bienvenido, <strong>{user?.name}</strong>
          </p>
        </div>
        {hasRole('SUPER_ADMIN', 'TECHNICIAN', 'PRODUCER') && (
          <button className="btn btn-primary" onClick={() => navigate('/animals/new')}>
            + Registrar Animal
          </button>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--accent-bg)' }}>🐄</div>
          <div className="stat-info">
            <h4>Animales Activos</h4>
            <div className="stat-value">{stats?.totalAnimals ?? 0}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-bg)' }}>🏡</div>
          <div className="stat-info">
            <h4>Fincas Registradas</h4>
            <div className="stat-value">{stats?.totalFarms ?? 0}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'var(--purple-bg)' }}>📋</div>
          <div className="stat-info">
            <h4>Eventos Registrados</h4>
            <div className="stat-value">{stats?.totalEvents ?? 0}</div>
          </div>
        </div>
        {hasRole('SUPER_ADMIN') && (
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--info-bg)' }}>👥</div>
            <div className="stat-info">
              <h4>Usuarios</h4>
              <div className="stat-value">{stats?.totalUsers ?? 0}</div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Últimos Eventos</h2>
        </div>
        {!stats?.recentEvents?.length ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>Aún no hay eventos registrados.</p>
            <button className="btn btn-primary" onClick={() => navigate('/farms')}>
              Comienza creando una finca
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Animal</th>
                  <th>Evento</th>
                  <th>Fecha</th>
                  <th>Registrado por</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentEvents.map((ev) => (
                  <tr
                    key={ev.id}
                    className="clickable"
                    onClick={() => navigate(`/animals/${ev.animal.id}`)}
                  >
                    <td>
                      <strong>{ev.animal.uniqueId}</strong>
                      <span style={{ marginLeft: 8, color: 'var(--text-muted)', fontSize: 13 }}>
                        {ev.animal.race}
                      </span>
                    </td>
                    <td>{eventTypeLabel[ev.type] ?? ev.type}</td>
                    <td>{new Date(ev.date).toLocaleDateString('es-EC')}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {(ev as any).registeredBy?.name ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
