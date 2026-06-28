import { api } from './auth.api';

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
  mother?: { id: number; uniqueId: string; race: string } | null;
  father?: { id: number; uniqueId: string; race: string } | null;
  children?: { id: number; uniqueId: string; race: string; birthDate: string; gender: string }[];
  events?: Event[];
  _count?: { events: number };
}

export interface Event {
  id: number;
  date: string;
  type: string;
  description: string | null;
  weight: number | null;
  vaccineName: string | null;
  dosage: string | null;
  treatment: string | null;
  destinationFarmId: number | null;
  destinationFarm?: { name: string } | null;
  registeredBy?: { name: string } | null;
  animalId: number;
  createdAt: string;
}

export interface Stats {
  totalAnimals: number;
  totalFarms: number;
  totalEvents: number;
  totalUsers: number;
  recentEvents: (Event & { animal: { id: number; uniqueId: string; race: string } })[];
}

export const getAnimals = async (): Promise<Animal[]> => {
  const response = await api.get('/animals');
  return response.data;
};

export const getAnimalById = async (id: number): Promise<Animal> => {
  const response = await api.get(`/animals/${id}`);
  return response.data;
};

export const getAnimalsByFarm = async (farmId: number): Promise<Animal[]> => {
  const response = await api.get(`/farms/${farmId}/animals`);
  return response.data;
};

export const createAnimal = async (data: {
  uniqueId: string;
  race: string;
  birthDate: string;
  gender: string;
  birthWeight: number;
  purpose: string;
  farmId: number;
  motherId?: number;
  fatherId?: number;
}): Promise<Animal> => {
  const response = await api.post('/animals', data);
  return response.data;
};

export const searchAnimal = async (uniqueId: string): Promise<Animal> => {
  const response = await api.get(`/animals/search/${encodeURIComponent(uniqueId)}`);
  return response.data;
};

export const deleteAnimal = async (id: number) => {
  const response = await api.delete(`/animals/${id}`);
  return response.data;
};

export const getStats = async (): Promise<Stats> => {
  const response = await api.get('/stats');
  return response.data;
};
