import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getAnimalById, deleteAnimal, type Animal, type Event } from '../services/animal.api';
import { registerEvent, type EventData } from '../services/event.api';
import { getFarms, type Farm } from '../services/farm.api';
import { useAuth } from '../contexts/AuthContext';

const typeLabels: Record<string, { icon: string; label: string; color: string }> = {
  WEIGHT:       { icon: '⚖️', label: 'Pesaje',       color: 'var(--accent)' },
  VACCINE:      { icon: '💉', label: 'Vacuna',        color: 'var(--success)' },
  TREATMENT:    { icon: '🩺', label: 'Tratamiento',  color: 'var(--warning)' },
  MOVEMENT:     { icon: '📦', label: 'Traslado',     color: 'var(--purple)' },
  REPRODUCTION: { icon: '🐮', label: 'Reproducción', color: 'var(--info)' },
  DEATH:        { icon: '💀', label: 'Muerte',       color: 'var(--danger)' },
  SALE:         { icon: '💰', label: 'Venta',        color: 'var(--warning)' },
};

export default function AnimalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [farms, setFarms] = useState<Farm[]>([]);

  // Event form state
  const [eventType, setEventType] = useState<EventData['type']>('WEIGHT');
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [weight, setWeight] = useState('');
  const [vaccineName, setVaccineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [treatment, setTreatment] = useState('');
  const [description, setDescription] = useState('');
  const [destinationFarmId, setDestinationFarmId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);
  const [eventSuccess, setEventSuccess] = useState<string | null>(null);

  const loadAnimal = () => {
    if (!id) return;
    setLoading(true);
    getAnimalById(Number(id))
      .then(setAnimal)
      .catch(() => setError('No se pudo cargar la ficha del animal.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadAnimal(); }, [id]);
  useEffect(() => {
    if (showEventForm) getFarms().then(setFarms);
  }, [showEventForm]);

  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventError(null);
    setEventSuccess(null);
    setSubmitting(true);
    try {
      const data: any = { type: eventType, date: new Date(eventDate).toISOString(), description };
      if (eventType === 'WEIGHT') data.weight = Number(weight);
      if (eventType === 'VACCINE') { data.vaccineName = vaccineName; data.dosage = dosage; }
      if (eventType === 'TREATMENT') { data.treatment = treatment; data.dosage = dosage; }
      if (eventType === 'MOVEMENT') data.destinationFarmId = Number(destinationFarmId);

      await registerEvent(Number(id), data);
      setEventSuccess('✅ Evento registrado exitosamente.');
      setWeight(''); setVaccineName(''); setDosage('');
      setTreatment(''); setDescription(''); setDestinationFarmId('');
      loadAnimal();
    } catch (err: any) {
      setEventError(err?.response?.data?.error || err.message || 'Error al registrar el evento');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnimal = async () => {
    if (!animal || !window.confirm('¿Estás seguro de eliminar este animal y TODO su historial? Esta acción no se puede deshacer.')) return;
    try {
      await deleteAnimal(animal.id);
      navigate(-1); // Go back
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Error al eliminar el animal');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!animal) return null;

  const events: Event[] = animal.events ?? [];
  const ageMs = Date.now() - new Date(animal.birthDate).getTime();
  const ageDays = Math.floor(ageMs / (1000 * 60 * 60 * 24));
  const ageMonths = (ageDays / 30.44).toFixed(1);

  const statusColors: Record<string, string> = {
    ACTIVE: 'badge-success', INACTIVE: 'badge-warning', SOLD: 'badge-info', DECEASED: 'badge-danger',
  };
  const purposeMap: Record<string, string> = { MEAT: 'Carne', DAIRY: 'Leche', DUAL: 'Doble' };
  const genderDisplay = animal.gender === 'MALE' ? '♂ Macho' : '♀ Hembra';

  const commonVaccines = ['Fiebre Aftosa', 'Brucelosis', 'Carbunco', 'Ántrax', 'Botulismo', 'IBR', 'DVB', 'Clostridiasis'];

  const canRegisterEvents = hasRole('SUPER_ADMIN', 'TECHNICIAN', 'PRODUCER');

  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" style={{ marginBottom: 12 }} onClick={() => navigate(-1)}>
            ← Volver
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1 style={{ margin: 0 }}>{animal.uniqueId}</h1>
            <span className={`badge ${statusColors[animal.status] ?? 'badge-info'}`}>{animal.status}</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            {animal.race} · {genderDisplay} · {animal.farm?.name}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {hasRole('SUPER_ADMIN') && (
            <button
              className="btn btn-secondary"
              style={{ color: 'var(--danger-color)', border: '1px solid var(--danger-color)', backgroundColor: 'transparent' }}
              onClick={handleDeleteAnimal}
            >
              Eliminar Animal
            </button>
          )}
          {animal.status === 'ACTIVE' && canRegisterEvents && (
            <button className="btn btn-primary" onClick={() => setShowEventForm(!showEventForm)}>
              {showEventForm ? '✕ Cancelar' : '+ Registrar Evento'}
            </button>
          )}
        </div>
      </div>

      {/* Animal Info Grid */}
      <div className="info-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Fecha Nacimiento', value: new Date(animal.birthDate).toLocaleDateString('es-EC') },
          { label: 'Edad', value: `${ageDays} días (${ageMonths} meses)` },
          { label: 'Peso al Nacer', value: `${animal.birthWeight} kg` },
          { label: 'Propósito', value: purposeMap[animal.purpose] ?? animal.purpose },
          { label: 'Finca Actual', value: animal.farm?.name ?? 'N/A' },
          { label: 'Madre', value: animal.mother?.uniqueId ?? 'No registrada' },
        ].map(({ label, value }) => (
          <div key={label} className="info-item">
            <div className="info-label">{label}</div>
            <div className="info-value">{value}</div>
          </div>
        ))}
      </div>

      {/* Children */}
      {animal.children && animal.children.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <h2>Crías</h2>
            <span className="badge badge-accent">{animal.children.length}</span>
          </div>
          <div className="table-container">
            <table>
              <thead><tr><th>Arete</th><th>Raza</th><th>Sexo</th><th>Fecha Nac.</th></tr></thead>
              <tbody>
                {animal.children.map((c) => (
                  <tr key={c.id} className="clickable" onClick={() => navigate(`/animals/${c.id}`)}>
                    <td><strong>{c.uniqueId}</strong></td>
                    <td>{c.race}</td>
                    <td>{c.gender === 'MALE' ? '♂' : '♀'}</td>
                    <td>{new Date(c.birthDate).toLocaleDateString('es-EC')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Event Form */}
      {showEventForm && (
        <div className="card" style={{ marginBottom: 24, borderColor: 'var(--border-focus)' }}>
          <h3 style={{ marginBottom: 16 }}>Registrar Nuevo Evento</h3>
          {eventError && <div className="alert alert-error">{eventError}</div>}
          {eventSuccess && <div className="alert alert-success">{eventSuccess}</div>}

          <form onSubmit={handleEventSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Tipo de Evento *</label>
                <select className="form-control" value={eventType} onChange={(e) => setEventType(e.target.value as EventData['type'])}>
                  {Object.entries(typeLabels).map(([val, { icon, label }]) => (
                    <option key={val} value={val}>{icon} {label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Fecha *</label>
                <input className="form-control" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]} required />
              </div>
            </div>

            {eventType === 'WEIGHT' && (
              <div className="form-group">
                <label>Peso (kg) *</label>
                <input className="form-control" type="number" step="0.1" min="1" placeholder="Ej: 150.5"
                  value={weight} onChange={(e) => setWeight(e.target.value)} required />
              </div>
            )}

            {eventType === 'VACCINE' && (
              <div className="form-row">
                <div className="form-group">
                  <label>Nombre de Vacuna *</label>
                  <select className="form-control" value={vaccineName} onChange={(e) => setVaccineName(e.target.value)} required>
                    <option value="">Seleccionar...</option>
                    {commonVaccines.map(v => <option key={v}>{v}</option>)}
                    <option value="__other">Otra...</option>
                  </select>
                  {vaccineName === '__other' && (
                    <input className="form-control" style={{ marginTop: 8 }} type="text" placeholder="Nombre de la vacuna"
                      onChange={(e) => setVaccineName(e.target.value)} required />
                  )}
                </div>
                <div className="form-group">
                  <label>Dosis / Concentración</label>
                  <input className="form-control" type="text" placeholder="Ej: 2 ml, 5 ml" value={dosage}
                    onChange={(e) => setDosage(e.target.value)} />
                </div>
              </div>
            )}

            {eventType === 'TREATMENT' && (
              <div className="form-row">
                <div className="form-group">
                  <label>Descripción del Tratamiento *</label>
                  <input className="form-control" type="text" placeholder="Ej: Antibiótico Oxitetraciclina"
                    value={treatment} onChange={(e) => setTreatment(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Dosis / Frecuencia</label>
                  <input className="form-control" type="text" placeholder="Ej: 10 mg/kg/día x 5 días"
                    value={dosage} onChange={(e) => setDosage(e.target.value)} />
                </div>
              </div>
            )}

            {eventType === 'MOVEMENT' && (
              <div className="form-group">
                <label>Finca Destino *</label>
                <select className="form-control" value={destinationFarmId}
                  onChange={(e) => setDestinationFarmId(e.target.value)} required>
                  <option value="">Seleccionar finca destino...</option>
                  {farms.filter(f => f.id !== animal.farmId).map(f => (
                    <option key={f.id} value={f.id}>{f.name} — {f.location}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Notas / Observaciones</label>
              <textarea className="form-control" rows={2} placeholder="Observaciones adicionales..."
                value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Guardando...' : 'Guardar Evento'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Timeline */}
      <div className="card">
        <div className="card-header">
          <h2>Historial de Trazabilidad</h2>
          <span className="badge badge-accent">{events.length} eventos</span>
        </div>

        {events.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>Aún no hay eventos registrados para este animal.</p>
          </div>
        ) : (
          <div className="timeline">
            {[...events].reverse().map((ev) => {
              const meta = typeLabels[ev.type] ?? { icon: '📌', label: ev.type, color: 'var(--text-secondary)' };
              return (
                <div key={ev.id} className="timeline-item">
                  <div className="timeline-date">
                    {new Date(ev.date).toLocaleDateString('es-EC', {
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                    })}
                    {ev.registeredBy && (
                      <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>
                        — por {ev.registeredBy.name}
                      </span>
                    )}
                  </div>
                  <div className="timeline-type" style={{ color: meta.color }}>
                    {meta.icon} {meta.label}
                  </div>
                  <div className="timeline-detail">
                    {ev.weight && <span>⚖️ Peso: <strong>{ev.weight} kg</strong> &nbsp;</span>}
                    {ev.vaccineName && <span>💉 Vacuna: <strong>{ev.vaccineName}</strong>{ev.dosage && ` — ${ev.dosage}`} &nbsp;</span>}
                    {ev.treatment && <span>🩺 Tratamiento: <strong>{ev.treatment}</strong>{ev.dosage && ` — ${ev.dosage}`} &nbsp;</span>}
                    {ev.destinationFarm && <span>📦 Destino: <strong>{ev.destinationFarm.name}</strong> &nbsp;</span>}
                    {ev.description && <span>📝 {ev.description}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
