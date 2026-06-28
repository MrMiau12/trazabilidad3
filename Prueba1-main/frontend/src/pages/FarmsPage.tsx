import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFarms, createFarm, type Farm } from '../services/farm.api';
import { useAuth } from '../contexts/AuthContext';

export default function FarmsPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', location: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();

  const loadFarms = () => {
    setLoading(true);
    getFarms()
      .then(setFarms)
      .catch(() => setError('No se pudo cargar la lista de fincas.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadFarms(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      // Use authenticated user's ID as owner
      await createFarm({ name: form.name, location: form.location, ownerId: user!.id });
      setShowModal(false);
      setForm({ name: '', location: '' });
      loadFarms();
    } catch (err: any) {
      setFormError(err?.response?.data?.error || err.message || 'Error al crear la finca');
    } finally {
      setCreating(false);
    }
  };

  const canCreateFarm = hasRole('SUPER_ADMIN', 'PRODUCER');

  return (
    <div>
      <div className="page-header">
        <h1>Fincas</h1>
        {canCreateFarm && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Nueva Finca
          </button>
        )}
      </div>

      {loading && <div className="loading"><div className="spinner" /></div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && farms.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🏡</div>
          <p>No hay fincas registradas.</p>
          {canCreateFarm && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              Crear primera finca
            </button>
          )}
        </div>
      )}

      <div className="grid-2">
        {farms.map((farm) => (
          <div
            key={farm.id}
            className="card"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate(`/farms/${farm.id}`)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: '0 0 4px' }}>{farm.name}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
                  📍 {farm.location}
                </p>
              </div>
              <span className="badge badge-success">
                {farm._count?.animals ?? 0} animales
              </span>
            </div>
            <div style={{ marginTop: 12, fontSize: 13, color: 'var(--text-muted)' }}>
              Dueño: {farm.owner?.name ?? 'N/A'}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Nueva Finca</h2>
            {formError && <div className="alert alert-error">{formError}</div>}
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Nombre de la Finca</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="Ej: Hacienda El Paraíso"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Ubicación / Parroquia</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="Ej: Quito, Pichincha, Ecuador"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creando...' : 'Crear Finca'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
