import { useEffect, useState } from 'react';
import { getUsersApi, updateUserApi, deleteUserApi } from '../services/auth.api';

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  _count?: { farms: number; events: number };
}

const roleColors: Record<string, string> = {
  SUPER_ADMIN: 'badge-danger',
  TECHNICIAN: 'badge-info',
  PRODUCER: 'badge-success',
  STUDENT: 'badge-purple',
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  TECHNICIAN: 'Técnico',
  PRODUCER: 'Productor',
  STUDENT: 'Estudiante',
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadUsers = () => {
    setLoading(true);
    getUsersApi()
      .then(setUsers)
      .catch(() => setError('No se pudieron cargar los usuarios.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setEditRole(user.role);
    setEditName(user.name);
    setActionError(null);
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    setSaving(true);
    setActionError(null);
    try {
      await updateUserApi(editingUser.id, { name: editName, role: editRole });
      setEditingUser(null);
      loadUsers();
    } catch (err: any) {
      setActionError(err?.response?.data?.error || 'Error al actualizar usuario');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user: User) => {
    if (!confirm(`¿Estás seguro de eliminar al usuario "${user.name}" (${user.email})?`)) return;
    try {
      await deleteUserApi(user.id);
      loadUsers();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Error al eliminar usuario');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Gestión de Usuarios</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: 14 }}>
            Administra roles y permisos del sistema
          </p>
        </div>
        <span className="badge badge-accent">{users.length} usuarios</span>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Fincas</th>
                <th>Eventos</th>
                <th>Registrado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td><strong>{user.name}</strong></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{user.email}</td>
                  <td>
                    <span className={`badge ${roleColors[user.role] ?? 'badge-info'}`}>
                      {roleLabels[user.role] ?? user.role}
                    </span>
                  </td>
                  <td>{user._count?.farms ?? 0}</td>
                  <td>{user._count?.events ?? 0}</td>
                  <td>{new Date(user.createdAt).toLocaleDateString('es-EC')}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(user)}>
                        ✏️ Editar
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(user)}>
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Editar Usuario</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: 14 }}>
              {editingUser.email}
            </p>

            {actionError && <div className="alert alert-error">{actionError}</div>}

            <div className="form-group">
              <label>Nombre</label>
              <input
                className="form-control"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Rol</label>
              <select
                className="form-control"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
              >
                <option value="SUPER_ADMIN">🛡️ Super Admin</option>
                <option value="TECHNICIAN">🩺 Técnico</option>
                <option value="PRODUCER">🧑‍🌾 Productor</option>
                <option value="STUDENT">📚 Estudiante</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-secondary" onClick={() => setEditingUser(null)}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
