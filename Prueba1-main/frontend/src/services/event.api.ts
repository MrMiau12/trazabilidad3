import { api } from './auth.api';

export interface EventData {
  date: string;
  type: 'WEIGHT' | 'VACCINE' | 'TREATMENT' | 'MOVEMENT' | 'REPRODUCTION' | 'DEATH' | 'SALE';
  description?: string;
  weight?: number;
  vaccineName?: string;
  dosage?: string;
  treatment?: string;
  destinationFarmId?: number;
}

export const registerEvent = async (animalId: number, data: EventData) => {
  const response = await api.post(`/animals/${animalId}/events`, data);
  return response.data;
};

export const getEvents = async (animalId: number) => {
  const response = await api.get(`/animals/${animalId}/events`);
  return response.data;
};
