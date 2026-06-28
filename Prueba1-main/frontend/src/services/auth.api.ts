import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Shared Axios instance with JWT interceptor.
 * All API modules should import and use this instance.
 */
export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: inject Bearer token ──────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 ──────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth API ──────────────────────────────────────────────────

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const loginApi = async (email: string, password: string): Promise<AuthResponse> => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const registerApi = async (data: {
  email: string;
  password: string;
  name: string;
  role?: string;
}): Promise<AuthResponse> => {
  const response = await api.post('/auth/register', data);
  return response.data;
};

export const getMeApi = async (): Promise<AuthUser> => {
  const response = await api.get('/auth/me');
  return response.data;
};

// ── User Management API (Admin) ───────────────────────────────

export const getUsersApi = async () => {
  const response = await api.get('/users');
  return response.data;
};

export const getTechniciansApi = async () => {
  const response = await api.get('/users/technicians');
  return response.data;
};

export const updateUserApi = async (id: number, data: { name?: string; role?: string }) => {
  const response = await api.put(`/users/${id}`, data);
  return response.data;
};

export const deleteUserApi = async (id: number) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};

// ── Reports API ───────────────────────────────────────────────

export const getInventoryReportApi = async (farmId: number) => {
  const response = await api.get(`/reports/inventory/${farmId}`);
  return response.data;
};

export const getVaccinationReportApi = async (animalId: number) => {
  const response = await api.get(`/reports/vaccination/${animalId}`);
  return response.data;
};

export const getTraceabilityReportApi = async (animalId: number) => {
  const response = await api.get(`/reports/traceability/${animalId}`);
  return response.data;
};

export const getWeightCurveApi = async (animalId: number) => {
  const response = await api.get(`/reports/weight-curve/${animalId}`);
  return response.data;
};
