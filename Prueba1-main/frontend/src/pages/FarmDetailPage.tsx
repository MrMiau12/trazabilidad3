import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFarmById, assignTechnician, removeTechnician, deleteFarm, type Farm } from '../services/farm.api';
import { getTechniciansApi } from '../services/auth.api';
import { type Animal } from '../services/animal.api';
import { useAuth } from '../contexts/AuthContext';

const purposeLabel: Record<string, string> = { MEAT: 'Carne', DAIRY: 'Leche', DUAL: 'Doble' };
const statusBadge: Record<string, string> = {
  ACTIVE: 'badge-success', INACTIVE: 'badge-warning', SOLD: 'badge-info', DECEASED: 'badge-danger',
};

export default function FarmDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [farm, setFarm] = useState<Farm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allTechs, setAllTechs] = useState<any[]>([]);
  const [selectedTech, setSelectedTech] = useState('');
  
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();

  const loadData = async () => {
    if (!id) return;
    try {
      const farmData = await getFarmById(Number(id));
      setFarm(farmData);
      
      if (user && (user.role === 'SUPER_ADMIN' || farmData.ownerId === user.id)) {
        const techs = await getTechniciansApi();
        setAllTechs(techs);
      }
    } catch (err) {
      setError('No se pudo cargar la finca.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, user]);

  const handleAssignTech = async () => {
    if (!farm || !selectedTech) return;
    try {
      const updatedFarm = await assignTechnician(farm.id, Number(selectedTech));
      setFarm((prev) => prev ? { ...prev, technicians: updatedFarm.technicians } : null);
      setSelectedTech('');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Error al asignar técnico');
    }
  };

  const handleRemoveTech = async (techId: number) => {
    if (!farm || !window.confirm('¿Remover a este técnico de la finca?')) return;
    try {
      const updatedFarm = await removeTechnician(farm.id, techId);
      setFarm((prev) => prev ? { ...prev, technicians: updatedFarm.technicians } : null);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Error al remover técnico');
    }
  };

  const handleDeleteFarm = async () => {
    if (!farm || !window.confirm('¿Estás seguro de eliminar esta finca y TODOS sus animales? Esta acción no se puede deshacer.')) return;
    try {
      await deleteFarm(farm.id);
      navigate('/farms');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Error al eliminar la finca');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!farm) return null;

  const animals: Animal[] = (farm.animals as Animal[]) ?? [];
  const canRegister = hasRole('SUPER_ADMIN', 'TECHNICIAN', 'PRODUCER');
  const isOwnerOrAdmin = user && (user.role === 'SUPER_ADMIN' || farm.ownerId === user.id);

  const assignedTechIds = farm.technicians?.map(t => t.id) || [];
  const availableTechs = allTechs.filter(t => !assignedTechIds.includes(t.id));

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            className="btn btn-secondary btn-sm"
            style={{ marginBottom: 12 }}
            onClick={() => navigate('/farms')}
          >
            ← Volver a Fincas
          </button>
          <h1>{farm.name}</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            📍 {farm.location} &nbsp;|&nbsp; Dueño: {farm.owner?.name}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {hasRole('SUPER_ADMIN') && (
            <button
              className="btn btn-secondary"
              style={{ color: 'var(--danger-color)', border: '1px solid var(--danger-color)', backgroundColor: 'transparent' }}
              onClick={handleDeleteFarm}
            >
              Eliminar Finca
            </button>
          )}
          {canRegister && (
            <button
              className="btn btn-primary"
              onClick={() => navigate(`/animals/new?farmId=${farm.id}`)}
            >
              + Registrar Animal
            </button>
          )}
        </div>
      </div>

      {isOwnerOrAdmin && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <h2>Gestión de Técnicos</h2>
          </div>
          <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center' }}>
            <select
              className="form-control"
              value={selectedTech}
              onChange={(e) => setSelectedTech(e.target.value)}
              style={{ maxWidth: 300 }}
            >
              <option value="">Seleccionar técnico...</option>
              {availableTechs.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
              ))}
            </select>
            <button 
              className="btn btn-secondary" 
              onClick={handleAssignTech}
              disabled={!selectedTech}
            >
              Asignar
            </button>
          </div>
          
          {farm.technicians && farm.technicians.length > 0 ? (
            <table style={{ maxWidth: 600 }}>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th style={{ width: 80, textAlign: 'center' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {farm.technicians.map(t => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{t.email}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        style={{ color: 'var(--danger-color)', border: '1px solid var(--danger-color)', backgroundColor: 'transparent' }}
                        onClick={() => handleRemoveTech(t.id)}
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ color: 'var(--text-secondary)' }}>No hay técnicos asignados a esta finca.</p>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2>Inventario de Animales</h2>
          <span className="badge badge-accent">{animals.length} animales</span>
        </div>

        {animals.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🐄</div>
            <p>No hay animales registrados en esta finca.</p>
            {canRegister && (
              <button
                className="btn btn-primary"
                onClick={() => navigate(`/animals/new?farmId=${farm.id}`)}
              >
                Registrar primer animal
              </button>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Arete / ID</th>
                  <th>Raza</th>
                  <th>Sexo</th>
                  <th>Propósito</th>
                  <th>Peso Nac.</th>
                  <th>Estado</th>
                  <th>Eventos</th>
                </tr>
              </thead>
              <tbody>
                {animals.map((a) => (
                  <tr key={a.id} className="clickable" onClick={() => navigate(`/animals/${a.id}`)}>
                    <td><strong>{a.uniqueId}</strong></td>
                    <td>{a.race}</td>
                    <td>{a.gender === 'MALE' ? '♂ Macho' : '♀ Hembra'}</td>
                    <td>{purposeLabel[a.purpose] ?? a.purpose}</td>
                    <td>{a.birthWeight} kg</td>
                    <td>
                      <span className={`badge ${statusBadge[a.status] ?? 'badge-info'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td>{a._count?.events ?? 0}</td>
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
