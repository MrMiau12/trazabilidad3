import { prisma } from '../config/prisma.js';
import { PRODUCTIVE_PARAMS, calculatePD205 } from '../config/productiveParams.js';

import type { AuthUser } from './farm.service.js';
import { farmService } from './farm.service.js';

export class ReportService {
  /**
   * Inventory Report — List all active animals in a farm with key metrics
   */
  async getInventoryReport(farmId: number, user?: AuthUser) {
    const farm = await farmService.getFarmById(farmId, user);

    const animals = await prisma.animal.findMany({
      where: { farmId, status: 'ACTIVE' },
      include: {
        events: {
          where: { type: 'WEIGHT' },
          orderBy: { date: 'desc' },
          take: 1,
        },
        _count: { select: { events: true } },
      },
      orderBy: { uniqueId: 'asc' },
    });

    const summary = {
      totalActive: animals.length,
      males: animals.filter(a => a.gender === 'MALE').length,
      females: animals.filter(a => a.gender === 'FEMALE').length,
      byPurpose: {
        MEAT: animals.filter(a => a.purpose === 'MEAT').length,
        DAIRY: animals.filter(a => a.purpose === 'DAIRY').length,
        DUAL: animals.filter(a => a.purpose === 'DUAL').length,
      },
      averageBirthWeight: animals.length > 0
        ? Math.round((animals.reduce((sum, a) => sum + a.birthWeight, 0) / animals.length) * 100) / 100
        : 0,
    };

    const rows = animals.map(a => {
      const lastWeight = a.events[0]?.weight ?? null;
      const ageDays = Math.floor((Date.now() - a.birthDate.getTime()) / (1000 * 60 * 60 * 24));
      return {
        uniqueId: a.uniqueId,
        race: a.race,
        gender: a.gender,
        birthDate: a.birthDate.toISOString().split('T')[0],
        ageDays,
        ageMonths: Math.round((ageDays / 30.44) * 10) / 10,
        birthWeight: a.birthWeight,
        currentWeight: lastWeight,
        purpose: a.purpose,
        totalEvents: a._count.events,
      };
    });

    return {
      farm: { id: farm.id, name: farm.name, location: farm.location, owner: farm.owner?.name },
      generatedAt: new Date().toISOString(),
      summary,
      animals: rows,
    };
  }

  /**
   * Vaccination Certificate — All vaccine events for an animal
   */
  async getVaccinationCertificate(animalId: number, user?: AuthUser) {
    const animal = await prisma.animal.findUnique({
      where: { id: animalId },
      include: {
        farm: { select: { id: true, name: true, location: true } },
      },
    });
    if (!animal) throw new Error('Animal not found');
    await farmService.getFarmById(animal.farmId, user);

    const vaccineEvents = await prisma.event.findMany({
      where: { animalId, type: 'VACCINE' },
      orderBy: { date: 'asc' },
      include: {
        registeredBy: { select: { name: true, role: true } },
      },
    });

    return {
      animal: {
        uniqueId: animal.uniqueId,
        race: animal.race,
        gender: animal.gender,
        birthDate: animal.birthDate.toISOString().split('T')[0],
        farm: animal.farm?.name,
        farmLocation: animal.farm?.location,
      },
      generatedAt: new Date().toISOString(),
      totalVaccines: vaccineEvents.length,
      vaccines: vaccineEvents.map(v => ({
        date: v.date.toISOString().split('T')[0],
        vaccineName: v.vaccineName,
        dosage: v.dosage,
        registeredBy: v.registeredBy?.name ?? 'N/A',
        notes: v.description,
      })),
    };
  }

  /**
   * Traceability Report — Complete chronological history of an animal
   */
  async getTraceabilityReport(animalId: number, user?: AuthUser) {
    const animal = await prisma.animal.findUnique({
      where: { id: animalId },
      include: {
        farm: { select: { id: true, name: true, location: true } },
        mother: { select: { id: true, uniqueId: true, race: true } },
        children: { select: { id: true, uniqueId: true, race: true, birthDate: true, gender: true } },
      },
    });
    if (!animal) throw new Error('Animal not found');
    await farmService.getFarmById(animal.farmId, user);

    const events = await prisma.event.findMany({
      where: { animalId },
      orderBy: { date: 'asc' },
      include: {
        registeredBy: { select: { name: true } },
        destinationFarm: { select: { name: true, location: true } },
      },
    });

    const ageDays = Math.floor((Date.now() - animal.birthDate.getTime()) / (1000 * 60 * 60 * 24));

    return {
      animal: {
        uniqueId: animal.uniqueId,
        race: animal.race,
        gender: animal.gender,
        birthDate: animal.birthDate.toISOString().split('T')[0],
        birthWeight: animal.birthWeight,
        purpose: animal.purpose,
        status: animal.status,
        ageDays,
        ageMonths: Math.round((ageDays / 30.44) * 10) / 10,
        currentFarm: animal.farm?.name,
        mother: animal.mother?.uniqueId ?? null,
        children: animal.children?.map(c => ({
          uniqueId: c.uniqueId,
          race: c.race,
          birthDate: c.birthDate.toISOString().split('T')[0],
          gender: c.gender,
        })),
      },
      generatedAt: new Date().toISOString(),
      totalEvents: events.length,
      timeline: events.map(ev => ({
        date: ev.date.toISOString().split('T')[0],
        type: ev.type,
        weight: ev.weight,
        vaccineName: ev.vaccineName,
        dosage: ev.dosage,
        treatment: ev.treatment,
        description: ev.description,
        destinationFarm: ev.destinationFarm?.name ?? null,
        registeredBy: ev.registeredBy?.name ?? 'N/A',
      })),
    };
  }

  /**
   * Weight Curve — All weight records for growth chart
   */
  async getWeightCurve(animalId: number, user?: AuthUser) {
    const animal = await prisma.animal.findUnique({
      where: { id: animalId },
      select: {
        uniqueId: true,
        race: true,
        gender: true,
        birthDate: true,
        birthWeight: true,
        purpose: true,
        farmId: true,
      },
    });
    if (!animal) throw new Error('Animal not found');
    await farmService.getFarmById(animal.farmId, user);

    const weightEvents = await prisma.event.findMany({
      where: { animalId, type: 'WEIGHT' },
      orderBy: { date: 'asc' },
      select: { date: true, weight: true },
    });

    // Add birth weight as first data point
    const dataPoints = [
      { date: animal.birthDate.toISOString().split('T')[0], ageDays: 0, weight: animal.birthWeight },
      ...weightEvents.map(w => {
        const ageDays = Math.floor((w.date.getTime() - animal.birthDate.getTime()) / (1000 * 60 * 60 * 24));
        return {
          date: w.date.toISOString().split('T')[0],
          ageDays,
          weight: w.weight!,
        };
      }),
    ];

    // Calculate daily gain if we have enough data
    let averageDailyGain: number | null = null;
    if (dataPoints.length >= 2) {
      const first = dataPoints[0]!;
      const last = dataPoints[dataPoints.length - 1]!;
      const days = last.ageDays - first.ageDays;
      if (days > 0) {
        averageDailyGain = Math.round(((last.weight - first.weight) / days) * 1000) / 1000;
      }
    }

    // Reference ranges from productive params
    const referenceRanges = {
      birthWeight: animal.gender === 'MALE'
        ? PRODUCTIVE_PARAMS.birthWeight.males
        : PRODUCTIVE_PARAMS.birthWeight.females,
      weaning205: PRODUCTIVE_PARAMS.weaning.targetWeight205,
      yearWeight: PRODUCTIVE_PARAMS.postWeaning.yearWeight.expected,
      eighteenMonthWeight: PRODUCTIVE_PARAMS.postWeaning.eighteenMonthWeight.expected,
    };

    return {
      animal: {
        uniqueId: animal.uniqueId,
        race: animal.race,
        gender: animal.gender,
        purpose: animal.purpose,
      },
      generatedAt: new Date().toISOString(),
      totalDataPoints: dataPoints.length,
      averageDailyGain,
      referenceRanges,
      dataPoints,
    };
  }
}

export const reportService = new ReportService();
