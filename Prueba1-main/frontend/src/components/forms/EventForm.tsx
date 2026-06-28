import React, { useState } from 'react';
import { registerEvent, type EventData } from '../../services/event.api';

interface Props {
  animalId: number;
  onSuccess?: () => void;
}

export const EventForm: React.FC<Props> = ({ animalId, onSuccess }) => {
  const [type, setType] = useState<EventData['type']>('WEIGHT');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [weight, setWeight] = useState<number | ''>('');
  const [vaccineName, setVaccineName] = useState('');
  const [treatment, setTreatment] = useState('');
  const [dosage, setDosage] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data: EventData = {
        type,
        date: new Date(date).toISOString(),
        description: description || undefined,
      };

      if (type === 'WEIGHT') data.weight = Number(weight);
      if (type === 'VACCINE') {
        data.vaccineName = vaccineName;
        data.dosage = dosage;
      }
      if (type === 'TREATMENT') {
        data.treatment = treatment;
        data.dosage = dosage;
      }

      await registerEvent(animalId, data);
      if (onSuccess) onSuccess();
      
      // Reset basic fields
      setWeight('');
      setVaccineName('');
      setTreatment('');
      setDosage('');
      setDescription('');
    } catch (err: unknown) {
      if (err instanceof Error) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        setError(axiosErr.response?.data?.error || err.message || 'Error registering event');
      } else {
        setError('Error registering event');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="event-form-container" style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', maxWidth: '400px' }}>
      <h3>Registrar Evento Sanitario / Físico</h3>
      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <label>
          Tipo de Evento:
          <select value={type} onChange={(e) => setType(e.target.value as EventData['type'])} style={{ width: '100%', padding: '5px' }}>
            <option value="WEIGHT">Pesaje</option>
            <option value="VACCINE">Vacuna</option>
            <option value="TREATMENT">Tratamiento</option>
          </select>
        </label>

        <label>
          Fecha:
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required style={{ width: '100%', padding: '5px' }} />
        </label>

        {type === 'WEIGHT' && (
          <label>
            Peso (kg):
            <input type="number" step="0.01" value={weight} onChange={(e) => setWeight(Number(e.target.value))} required style={{ width: '100%', padding: '5px' }} />
          </label>
        )}

        {type === 'VACCINE' && (
          <>
            <label>
              Nombre de Vacuna:
              <input type="text" value={vaccineName} onChange={(e) => setVaccineName(e.target.value)} required style={{ width: '100%', padding: '5px' }} />
            </label>
            <label>
              Dosis:
              <input type="text" value={dosage} onChange={(e) => setDosage(e.target.value)} style={{ width: '100%', padding: '5px' }} />
            </label>
          </>
        )}

        {type === 'TREATMENT' && (
          <>
            <label>
              Tratamiento:
              <input type="text" value={treatment} onChange={(e) => setTreatment(e.target.value)} required style={{ width: '100%', padding: '5px' }} />
            </label>
            <label>
              Dosis / Frecuencia:
              <input type="text" value={dosage} onChange={(e) => setDosage(e.target.value)} style={{ width: '100%', padding: '5px' }} />
            </label>
          </>
        )}

        <label>
          Descripción / Notas adicionales:
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ width: '100%', padding: '5px' }} />
        </label>

        <button type="submit" disabled={loading} style={{ padding: '10px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          {loading ? 'Guardando...' : 'Guardar Evento'}
        </button>
      </form>
    </div>
  );
};
