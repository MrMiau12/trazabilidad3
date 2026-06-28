import { AnimalPurpose } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import type { AuthUser } from './farm.service.js';
import { farmService } from './farm.service.js';

export interface CreateAnimalPayload {
  uniqueId: string;
  race: string;
  birthDate: string;
  gender: string;
  birthWeight: number;
  purpose: AnimalPurpose;
  farmId: number;
  motherId?: number;
  fatherId?: number;
}

export class AnimalService {
  async createAnimal(data: CreateAnimalPayload, user: AuthUser) {
    // Verify required fields
    if (!data.uniqueId || !data.race || !data.birthDate || !data.gender || !data.farmId) {
      throw new Error('Missing required fields: uniqueId, race, birthDate, gender, farmId');
    }

    if (data.birthWeight <= 0) {
      throw new Error('Birth weight must be greater than 0');
    }

    const genderMap: Record<string, string> = {
      'M': 'MALE', 'MALE': 'MALE', 'MACHO': 'MALE',
      'F': 'FEMALE', 'FEMALE': 'FEMALE', 'HEMBRA': 'FEMALE',
    };
    const normalizedGender = genderMap[data.gender.toUpperCase()];
    if (!normalizedGender) throw new Error('Invalid gender. Use MALE/FEMALE or M/F');

    const existing = await prisma.animal.findUnique({ where: { uniqueId: data.uniqueId } });
    if (existing) {
      throw new Error(`An animal with identifier "${data.uniqueId}" already exists`);
    }

    // Access control: verify user can access this farm
    await farmService.getFarmById(data.farmId, user);

    const birthDate = new Date(data.birthDate);
    if (birthDate > new Date()) throw new Error('Birth date cannot be in the future');

    if (data.motherId) {
      const mother = await prisma.animal.findUnique({ where: { id: data.motherId } });
      if (!mother) throw new Error('Mother animal not found');
      if (mother.gender !== 'FEMALE') throw new Error('Mother must be female');
    }

    if (data.fatherId) {
      const father = await prisma.animal.findUnique({ where: { id: data.fatherId } });
      if (!father) throw new Error('Father animal not found');
      if (father.gender !== 'MALE') throw new Error('Father must be male');
    }

    return prisma.animal.create({
      data: {
        uniqueId: data.uniqueId,
        race: data.race,
        birthDate: birthDate,
        gender: normalizedGender as any,
        birthWeight: data.birthWeight,
        purpose: data.purpose,
        farmId: data.farmId,
        motherId: data.motherId ?? null,
        fatherId: data.fatherId ?? null,
      },
      include: {
        farm: { select: { id: true, name: true } },
      },
    });
  }

  async getAnimalsByFarm(farmId: number, user?: AuthUser) {
    await farmService.getFarmById(farmId, user); // verifies access
    return prisma.animal.findMany({
      where: { farmId },
      include: {
        farm: { select: { id: true, name: true } },
        _count: { select: { events: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAnimalById(id: number, user?: AuthUser) {
    const animal = await prisma.animal.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        mother: { select: { id: true, uniqueId: true, race: true } },
        father: { select: { id: true, uniqueId: true, race: true } },
        children: { select: { id: true, uniqueId: true, race: true, birthDate: true, gender: true } },
        events: {
          orderBy: { date: 'asc' },
          include: {
            registeredBy: { select: { name: true } },
            destinationFarm: { select: { name: true } },
          },
        },
      },
    });
    if (!animal) throw new Error('Animal not found');

    // Access check
    await farmService.getFarmById(animal.farmId, user);

    return animal;
  }

  async searchByUniqueId(uniqueId: string, user?: AuthUser) {
    const animal = await prisma.animal.findUnique({
      where: { uniqueId },
      include: {
        farm: { select: { id: true, name: true } },
        events: {
          orderBy: { date: 'asc' },
          include: {
            registeredBy: { select: { name: true } },
            destinationFarm: { select: { name: true } },
          },
        },
      },
    });
    if (!animal) throw new Error(`Animal with identifier "${uniqueId}" not found`);

    // Access check
    await farmService.getFarmById(animal.farmId, user);

    return animal;
  }

  private _getFarmWhereClause(user?: AuthUser) {
    if (!user || user.role === 'SUPER_ADMIN' || user.role === 'STUDENT') return {};
    if (user.role === 'PRODUCER') {
      return { farm: { ownerId: user.userId } };
    }
    if (user.role === 'TECHNICIAN') {
      return { farm: { technicians: { some: { id: user.userId } } } };
    }
    return {};
  }

  async getAllAnimals(user?: AuthUser) {
    return prisma.animal.findMany({
      where: this._getFarmWhereClause(user),
      include: {
        farm: { select: { id: true, name: true } },
        _count: { select: { events: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getStats(user?: AuthUser) {
    const animalWhere = this._getFarmWhereClause(user);
    
    let farmWhere: any = {};
    if (user && user.role === 'PRODUCER') farmWhere = { ownerId: user.userId };
    if (user && user.role === 'TECHNICIAN') farmWhere = { technicians: { some: { id: user.userId } } };

    const totalAnimals = await prisma.animal.count({ where: { status: 'ACTIVE', ...animalWhere } });
    const totalFarms = await prisma.farm.count({ where: farmWhere });
    
    let eventWhere: any = {};
    if (user && user.role !== 'SUPER_ADMIN' && user.role !== 'STUDENT') {
       eventWhere = { animal: animalWhere };
    }
    const totalEvents = await prisma.event.count({ where: eventWhere });
    const totalUsers = await prisma.user.count();
    
    const recentEvents = await prisma.event.findMany({
      where: eventWhere,
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        animal: { select: { id: true, uniqueId: true, race: true } },
        registeredBy: { select: { name: true } },
      },
    });
    return { totalAnimals, totalFarms, totalEvents, totalUsers, recentEvents };
  }

  async deleteAnimal(id: number, user: AuthUser) {
    await this.getAnimalById(id, user); // checks access
    if (user.role !== 'SUPER_ADMIN') {
      throw new Error('Solo los administradores pueden eliminar animales');
    }

    // Delete all events for this animal
    await prisma.event.deleteMany({ where: { animalId: id } });

    // Unlink children
    await prisma.animal.updateMany({
      where: { OR: [{ motherId: id }, { fatherId: id }] },
      data: { motherId: null, fatherId: null },
    });

    await prisma.animal.delete({ where: { id } });
    return { success: true };
  }
}

export const animalService = new AnimalService();
