import { api } from './auth.api';

export interface Farm {
  id: number;
  name: string;
  location: string;
  ownerId: number;
  owner?: { id: number; name: string; email: string };
  technicians?: any[];
  _count?: { animals: number };
  animals?: Animal[];
  createdAt: string;
}

export interface Animal {
  id: number;
  uniqueId: string;
  race: string;
  birthDate: string;
  gender: string;
  birthWeight: number;
  purpose: string;
  status: string;
  farmId: number;
  farm?: { id: number; name: string };
  _count?: { events: number };
}

export const getFarms = async (): Promise<Farm[]> => {
  const response = await api.get('/farms');
  return response.data;
};

export const getFarmById = async (id: number): Promise<Farm> => {
  const response = await api.get(`/farms/${id}`);
  return response.data;
};

export const createFarm = async (data: { name: string; location: string; ownerId: number }): Promise<Farm> => {
  const response = await api.post('/farms', data);
  return response.data;
};

export const assignTechnician = async (farmId: number, technicianId: number): Promise<Farm> => {
  const response = await api.post(`/farms/${farmId}/technicians`, { technicianId });
  return response.data;
};

export const removeTechnician = async (farmId: number, technicianId: number): Promise<Farm> => {
  const response = await api.delete(`/farms/${farmId}/technicians/${technicianId}`);
  return response.data;
};

export const deleteFarm = async (id: number) => {
  const response = await api.delete(`/farms/${id}`);
  return response.data;
};
