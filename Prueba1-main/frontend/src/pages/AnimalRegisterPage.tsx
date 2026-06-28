import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createAnimal } from '../services/animal.api';
import { getFarms, type Farm } from '../services/farm.api';

export default function AnimalRegisterPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingFarms, setLoadingFarms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedFarmId = searchParams.get('farmId');

  const [form, setForm] = useState({
    uniqueId: '',
    race: 'Charolais',
    birthDate: '',
    gender: 'MALE',
    birthWeight: '',
    purpose: 'MEAT',
    farmId: preselectedFarmId ?? '',
    motherId: '',
  });

  useEffect(() => {
    getFarms()
      .then(setFarms)
      .catch(() => setError('No se pudieron cargar las fincas'))
      .finally(() => setLoadingFarms(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const payload: any = {
        uniqueId: form.uniqueId.trim().toUpperCase(),
        race: form.race.trim(),
        birthDate: form.birthDate,
        gender: form.gender,
        birthWeight: Number(form.birthWeight),
        purpose: form.purpose,
        farmId: Number(form.farmId),
      };
      if (form.motherId) {
        payload.motherId = Number(form.motherId);
      }

      const animal = await createAnimal(payload);
      setSuccess(`✅ Animal "${animal.uniqueId}" registrado exitosamente.`);
      setTimeout(() => navigate(`/animals/${animal.id}`), 1500);
    } catch (err: any) {
      setError(err?.response?.data?.error || err.message || 'Error al registrar el animal');
    } finally {
      setLoading(false);
    }
  };

  const set = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" style={{ marginBottom: 12 }} onClick={() => navigate(-1)}>
            ← Volver
          </button>
          <h1>Registrar Nuevo Animal</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            Todos los campos marcados con * son obligatorios
          </p>
        </div>
      </div>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Arete / ID Único *</label>
              <input
                className="form-control"
                type="text"
                placeholder="Ej: B001, CH-2024-001"
                value={form.uniqueId}
                onChange={(e) => set('uniqueId', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Raza *</label>
              <select className="form-control" value={form.race} onChange={(e) => set('race', e.target.value)} required>
                <option>Charolais</option>
                <option>Angus</option>
                <option>Hereford</option>
                <option>Brahman</option>
                <option>Holstein</option>
                <option>Simmental</option>
                <option>Gyr</option>
                <option>Mestizo</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Fecha de Nacimiento *</label>
              <input
                className="form-control"
                type="date"
                value={form.birthDate}
                onChange={(e) => set('birthDate', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            <div className="form-group">
              <label>Sexo *</label>
              <select className="form-control" value={form.gender} onChange={(e) => set('gender', e.target.value)} required>
                <option value="MALE">♂ Macho</option>
                <option value="FEMALE">♀ Hembra</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Peso al Nacer (kg) *</label>
              <input
                className="form-control"
                type="number"
                step="0.1"
                min="10"
                max="100"
                placeholder="Ej: 42 (Charolais macho: 42-46 kg)"
                value={form.birthWeight}
                onChange={(e) => set('birthWeight', e.target.value)}
                required
              />
              <small style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                Charolais: machos 42-46 kg | hembras 38-42 kg
              </small>
            </div>
            <div className="form-group">
              <label>Propósito *</label>
              <select className="form-control" value={form.purpose} onChange={(e) => set('purpose', e.target.value)} required>
                <option value="MEAT">Carne</option>
                <option value="DAIRY">Leche</option>
                <option value="DUAL">Doble Propósito</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Finca *</label>
              <select
                className="form-control"
                value={form.farmId}
                onChange={(e) => set('farmId', e.target.value)}
                required
                disabled={loadingFarms}
              >
                <option value="">Seleccionar finca...</option>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>{f.name} — {f.location}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>ID de Madre (opcional)</label>
              <input
                className="form-control"
                type="number"
                placeholder="ID numérico de la madre"
                value={form.motherId}
                onChange={(e) => set('motherId', e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading || loadingFarms}>
              {loading ? 'Registrando...' : 'Registrar Animal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
