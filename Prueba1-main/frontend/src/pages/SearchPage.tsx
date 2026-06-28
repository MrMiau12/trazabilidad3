import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { searchAnimal, type Animal } from '../services/animal.api';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const doSearch = async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setAnimal(null);
    setSearched(true);
    try {
      const result = await searchAnimal(q.trim().toUpperCase());
      setAnimal(result);
    } catch (err: any) {
      setError(err?.response?.data?.error || `Animal con arete "${q}" no encontrado`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setQuery(q);
      doSearch(q);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doSearch(query);
  };

  const purposeMap: Record<string, string> = { MEAT: 'Carne', DAIRY: 'Leche', DUAL: 'Doble' };
  const statusColors: Record<string, string> = {
    ACTIVE: 'badge-success', INACTIVE: 'badge-warning', SOLD: 'badge-info', DECEASED: 'badge-danger',
  };
  const typeLabels: Record<string, string> = {
    WEIGHT: '⚖️ Pesaje', VACCINE: '💉 Vacuna', TREATMENT: '🩺 Tratamiento',
    MOVEMENT: '📦 Traslado', REPRODUCTION: '🐮 Reproducción', DEATH: '💀 Muerte', SALE: '💰 Venta',
  };

  const genderDisplay = (g: string) => g === 'MALE' ? '♂ Macho' : '♀ Hembra';

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-header">
        <h1>Búsqueda por Arete / Chip</h1>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <label>Ingresa el Arete o ID del Animal</label>
            <input
              className="form-control"
              type="text"
              placeholder="Ej: B001, CH-2024-001..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading || !query.trim()}>
            {loading ? 'Buscando...' : '🔍 Buscar'}
          </button>
        </form>
      </div>

      {loading && <div className="loading"><div className="spinner" /></div>}

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {animal && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <h2 style={{ margin: 0 }}>{animal.uniqueId}</h2>
                <span className={`badge ${statusColors[animal.status] ?? 'badge-info'}`}>
                  {animal.status}
                </span>
              </div>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 14 }}>
                {animal.race} · {genderDisplay(animal.gender)} · {animal.farm?.name}
              </p>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate(`/animals/${animal.id}`)}>
              Ver Ficha Completa →
            </button>
          </div>

          <div className="info-grid" style={{ marginBottom: 20 }}>
            {[
              { label: 'Fecha Nacimiento', value: new Date(animal.birthDate).toLocaleDateString('es-EC') },
              { label: 'Peso al Nacer', value: `${animal.birthWeight} kg` },
              { label: 'Propósito', value: purposeMap[animal.purpose] ?? animal.purpose },
              { label: 'Finca', value: animal.farm?.name ?? 'N/A' },
            ].map(({ label, value }) => (
              <div key={label} className="info-item">
                <div className="info-label">{label}</div>
                <div className="info-value">{value}</div>
              </div>
            ))}
          </div>

          <h3>Últimos 5 Eventos</h3>
          {!animal.events?.length ? (
            <p style={{ color: 'var(--text-muted)' }}>Sin eventos registrados</p>
          ) : (
            <div className="table-container" style={{ marginTop: 12 }}>
              <table>
                <thead>
                  <tr><th>Fecha</th><th>Tipo</th><th>Detalle</th></tr>
                </thead>
                <tbody>
                  {[...(animal.events ?? [])].reverse().slice(0, 5).map((ev) => (
                    <tr key={ev.id}>
                      <td>{new Date(ev.date).toLocaleDateString('es-EC')}</td>
                      <td>{typeLabels[ev.type] ?? ev.type}</td>
                      <td>
                        {ev.weight && `${ev.weight} kg`}
                        {ev.vaccineName && ev.vaccineName}
                        {ev.treatment && ev.treatment}
                        {ev.description && !ev.weight && !ev.vaccineName && !ev.treatment && ev.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!loading && searched && !animal && !error && (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <p>No se encontraron resultados.</p>
        </div>
      )}
    </div>
  );
}
