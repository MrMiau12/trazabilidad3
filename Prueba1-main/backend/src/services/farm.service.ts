import { prisma } from '../config/prisma.js';

export interface CreateFarmPayload {
  name: string;
  location: string;
  ownerId: number;
}

export interface AuthUser {
  userId: number;
  role: string;
}

export class FarmService {
  async createFarm(data: CreateFarmPayload) {
    if (!data.name || !data.location) {
      throw new Error('Name and location are required');
    }

    // Verify owner exists
    const owner = await prisma.user.findUnique({ where: { id: data.ownerId } });
    if (!owner) {
      throw new Error('Owner not found');
    }

    return prisma.farm.create({
      data: {
        name: data.name,
        location: data.location,
        ownerId: data.ownerId,
      },
      include: { owner: { select: { id: true, name: true, email: true } } },
    });
  }

  async getAllFarms(user?: AuthUser) {
    let whereClause: any = {};
    if (user && user.role !== 'SUPER_ADMIN') {
      if (user.role === 'PRODUCER') {
        whereClause = { ownerId: user.userId };
      } else if (user.role === 'TECHNICIAN') {
        whereClause = { technicians: { some: { id: user.userId } } };
      }
      // STUDENT can see all farms (read-only)
    }

    return prisma.farm.findMany({
      where: whereClause,
      include: {
        owner: { select: { id: true, name: true, email: true } },
        technicians: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { animals: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getFarmById(id: number, user?: AuthUser) {
    const farm = await prisma.farm.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        technicians: { select: { id: true, name: true, email: true, role: true } },
        animals: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!farm) {
      throw new Error('Farm not found');
    }

    if (user && user.role !== 'SUPER_ADMIN' && user.role !== 'STUDENT') {
      if (user.role === 'PRODUCER' && farm.ownerId !== user.userId) {
        throw new Error('Access denied: You do not own this farm');
      }
      if (user.role === 'TECHNICIAN' && !farm.technicians.some((t: any) => t.id === user.userId)) {
         throw new Error('Access denied: You are not assigned to this farm');
      }
    }

    return farm;
  }

  async updateFarm(id: number, data: Partial<CreateFarmPayload>, user?: AuthUser) {
    const farm = await this.getFarmById(id, user); // checks access
    return prisma.farm.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.location && { location: data.location }),
      },
    });
  }

  async assignTechnician(farmId: number, technicianId: number, user: AuthUser) {
    const farm = await this.getFarmById(farmId, user); // ensures user can access it
    
    // Only SUPER_ADMIN and PRODUCER owner can assign
    if (user.role !== 'SUPER_ADMIN' && farm.ownerId !== user.userId) {
      throw new Error('Solo el dueño o administrador puede asignar técnicos');
    }

    const techUser = await prisma.user.findUnique({ where: { id: technicianId } });
    if (!techUser || techUser.role !== 'TECHNICIAN') {
      throw new Error('El usuario especificado no existe o no tiene rol de Técnico');
    }

    return prisma.farm.update({
      where: { id: farmId },
      data: {
        technicians: {
          connect: { id: technicianId }
        }
      },
      include: {
        technicians: { select: { id: true, name: true, email: true, role: true } }
      }
    });
  }

  async removeTechnician(farmId: number, technicianId: number, user: AuthUser) {
    const farm = await this.getFarmById(farmId, user);
    
    if (user.role !== 'SUPER_ADMIN' && farm.ownerId !== user.userId) {
      throw new Error('Solo el dueño o administrador puede remover técnicos');
    }

    return prisma.farm.update({
      where: { id: farmId },
      data: {
        technicians: {
          disconnect: { id: technicianId }
        }
      },
      include: {
        technicians: { select: { id: true, name: true, email: true, role: true } }
      }
    });
  }

  async deleteFarm(id: number, user: AuthUser) {
    const farm = await this.getFarmById(id, user);
    if (user.role !== 'SUPER_ADMIN') {
      throw new Error('Solo los administradores pueden eliminar fincas');
    }

    // Unlink any events where this farm was a destination
    await prisma.event.updateMany({
      where: { destinationFarmId: id },
      data: { destinationFarmId: null },
    });

    // Get animal IDs
    const animals = await prisma.animal.findMany({ where: { farmId: id }, select: { id: true } });
    const animalIds = animals.map(a => a.id);

    // Delete all events belonging to these animals
    if (animalIds.length > 0) {
      await prisma.event.deleteMany({ where: { animalId: { in: animalIds } } });
      // Remove any parent-child relationships where these animals are parents
      await prisma.animal.updateMany({
        where: { OR: [{ motherId: { in: animalIds } }, { fatherId: { in: animalIds } }] },
        data: { motherId: null, fatherId: null },
      });
      // Delete the animals
      await prisma.animal.deleteMany({ where: { farmId: id } });
    }

    // Delete the farm
    await prisma.farm.delete({ where: { id } });
    return { success: true };
  }
}

export const farmService = new FarmService();
