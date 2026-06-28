import { PRODUCTIVE_PARAMS } from '../config/productiveParams.js';
import { prisma } from '../config/prisma.js';

export interface EventPayload {
  date: string;
  type: string;
  description?: string;
  weight?: number;
  vaccineName?: string;
  dosage?: string;
  treatment?: string;
  destinationFarmId?: number; // For MOVEMENT events
  heightCm?: number;           // For height/frame score measurements
}

import type { AuthUser } from './farm.service.js';
import { farmService } from './farm.service.js';

export class EventService {
  async registerEvent(animalId: number, data: EventPayload, user: AuthUser) {
    // Basic validation
    const animal = await prisma.animal.findUnique({ where: { id: animalId } });
    if (!animal) {
      throw new Error('Animal not found');
    }

    // Access check
    await farmService.getFarmById(animal.farmId, user);

    if (animal.status !== 'ACTIVE') {
      throw new Error(`Cannot register events for an animal with status "${animal.status}"`);
    }

    if (!data.date) {
      throw new Error('Date is required');
    }

    const eventDate = new Date(data.date);
    if (isNaN(eventDate.getTime())) {
      throw new Error('Invalid date format');
    }
    if (eventDate > new Date()) {
      throw new Error('Event date cannot be in the future');
    }
    if (eventDate < animal.birthDate) {
      throw new Error('Event date cannot be before animal birth date');
    }

    // ── Type-specific validation ───────────────────────────────
    if (data.type === 'WEIGHT') {
      if (!data.weight || data.weight <= 0) {
        throw new Error('Invalid weight value — must be a positive number');
      }

      // Biological weight change validation
      const lastWeightEvent = await prisma.event.findFirst({
        where: { animalId, type: 'WEIGHT' },
        orderBy: { date: 'desc' },
      });

      if (lastWeightEvent && lastWeightEvent.weight) {
        const daysDiff = (eventDate.getTime() - lastWeightEvent.date.getTime()) / (1000 * 60 * 60 * 24);
        if (daysDiff > 0) {
          const dailyChange = (data.weight - lastWeightEvent.weight) / daysDiff;
          const maxDailyGain = PRODUCTIVE_PARAMS.weightValidation.maxDailyGainKg;
          const maxDailyLossPercent = PRODUCTIVE_PARAMS.weightValidation.maxDailyLossPercent;
          const maxDailyLoss = (lastWeightEvent.weight * maxDailyLossPercent) / 100;

          if (dailyChange > maxDailyGain) {
            throw new Error(
              `Biologically unrealistic weight gain: ${dailyChange.toFixed(2)} kg/day (max allowed: ${maxDailyGain} kg/day)`
            );
          }
          if (dailyChange < 0 && Math.abs(dailyChange) > maxDailyLoss) {
            throw new Error(
              `Biologically unrealistic weight loss: ${Math.abs(dailyChange).toFixed(2)} kg/day (max allowed: ${maxDailyLoss.toFixed(2)} kg/day)`
            );
          }
        }
      }
    }

    if (data.type === 'VACCINE') {
      if (!data.vaccineName) {
        throw new Error('Vaccine name is required');
      }
      // Check minimum revaccination interval
      const lastVaccine = await prisma.event.findFirst({
        where: {
          animalId,
          type: 'VACCINE',
          vaccineName: { equals: data.vaccineName, mode: 'insensitive' },
        },
        orderBy: { date: 'desc' },
      });

      if (lastVaccine) {
        const intervals = PRODUCTIVE_PARAMS.vaccineIntervals;
        const minInterval = (intervals[data.vaccineName] ?? intervals['default']) ?? 90;
        const daysSinceLastVaccine =
          (eventDate.getTime() - lastVaccine.date.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceLastVaccine < minInterval) {
          throw new Error(
            `Too soon for revaccination of "${data.vaccineName}". ` +
            `Minimum interval is ${minInterval} days. ` +
            `Last dose: ${lastVaccine.date.toISOString().split('T')[0]} (${Math.floor(daysSinceLastVaccine)} days ago).`
          );
        }
      }
    }

    if (data.type === 'TREATMENT') {
      if (!data.treatment) {
        throw new Error('Treatment description is required');
      }
    }

    if (data.type === 'REPRODUCTION') {
      const ageAtEventDays =
        (eventDate.getTime() - animal.birthDate.getTime()) / (1000 * 60 * 60 * 24);
      const ageAtEventMonths = ageAtEventDays / 30.44;
      const isFemaleLike = animal.gender === 'FEMALE';
      const reproParams = PRODUCTIVE_PARAMS.reproduction;

      if (isFemaleLike) {
        if (ageAtEventMonths < reproParams.females.minAgeMonths) {
          throw new Error(
            `Animal is too young for reproduction. Minimum age: ${reproParams.females.minAgeMonths} months. ` +
            `Current age: ${ageAtEventMonths.toFixed(1)} months.`
          );
        }
        // Check interparto interval
        const lastReproEvent = await prisma.event.findFirst({
          where: { animalId, type: 'REPRODUCTION' },
          orderBy: { date: 'desc' },
        });
        if (lastReproEvent) {
          const daysSince =
            (eventDate.getTime() - lastReproEvent.date.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSince < reproParams.minInterparto) {
            throw new Error(
              `Minimum inter-calving interval not met. Required: ${reproParams.minInterparto} days. ` +
              `Days since last event: ${Math.floor(daysSince)}.`
            );
          }
        }
      }
    }

    if (data.type === 'MOVEMENT') {
      if (!data.destinationFarmId) {
        throw new Error('Destination farm ID is required for movement events');
      }
      const destFarm = await prisma.farm.findUnique({ where: { id: data.destinationFarmId } });
      if (!destFarm) {
        throw new Error('Destination farm not found');
      }
      if (data.destinationFarmId === animal.farmId) {
        throw new Error('Destination farm is the same as the current farm');
      }
    }

    // ── Create event ───────────────────────────────────────────
    const newEvent = await prisma.event.create({
      data: {
        date: eventDate,
        type: data.type as any,
        description: data.description ?? null,
        weight: data.weight ?? null,
        vaccineName: data.vaccineName ?? null,
        dosage: data.dosage ?? null,
        treatment: data.treatment ?? null,
        destinationFarmId: data.type === 'MOVEMENT' ? (data.destinationFarmId ?? null) : null,
        animalId,
        registeredById: user.userId,
      },
    });

    // ── Side effects ───────────────────────────────────────────
    if (data.type === 'MOVEMENT' && data.destinationFarmId) {
      await prisma.animal.update({
        where: { id: animalId },
        data: { farmId: data.destinationFarmId },
      });
    }

    if (data.type === 'DEATH') {
      await prisma.animal.update({
        where: { id: animalId },
        data: { status: 'DECEASED' },
      });
    }

    if (data.type === 'SALE') {
      await prisma.animal.update({
        where: { id: animalId },
        data: { status: 'SOLD' },
      });
    }

    return newEvent;
  }

  async getEventsByAnimal(animalId: number, user?: AuthUser) {
    const animal = await prisma.animal.findUnique({ where: { id: animalId } });
    if (!animal) throw new Error('Animal not found');
    
    // Access check
    await farmService.getFarmById(animal.farmId, user);

    return prisma.event.findMany({
      where: { animalId },
      orderBy: { date: 'asc' },
      include: {
        registeredBy: { select: { name: true } },
        destinationFarm: { select: { name: true } },
      },
    });
  }
}

export const eventService = new EventService();
