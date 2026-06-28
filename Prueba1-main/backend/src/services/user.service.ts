import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'trazabilidad-bovina-secret-key-2026';
const JWT_EXPIRES_IN = '24h';

export class AuthService {
  // ── Auth ──────────────────────────────────────────────────────

  async register(data: { email: string; password: string; name: string; role?: Role }) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new Error('Email already registered');
    }

    if (data.password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
        role: data.role ?? Role.PRODUCER,
      },
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  }

  // ── User Management (Admin) ───────────────────────────────────

  async getAllUsers() {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        _count: { select: { farms: true, events: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTechnicians() {
    return prisma.user.findMany({
      where: { role: Role.TECHNICIAN },
      select: {
        id: true,
        email: true,
        name: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async getUserById(id: number) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        farms: { select: { id: true, name: true } },
        _count: { select: { events: true } },
      },
    });
    if (!user) throw new Error('User not found');
    return user;
  }

  async updateUser(id: number, data: { name?: string; role?: Role }) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('User not found');

    return prisma.user.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.role && { role: data.role }),
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
  }

  async deleteUser(id: number) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('User not found');
    if (user.role === Role.SUPER_ADMIN) {
      // Prevent deleting the last SUPER_ADMIN
      const adminCount = await prisma.user.count({ where: { role: Role.SUPER_ADMIN } });
      if (adminCount <= 1) {
        throw new Error('Cannot delete the last Super Admin');
      }
    }
    await prisma.user.delete({ where: { id } });
    return { message: 'User deleted successfully' };
  }

  // ── Seed ──────────────────────────────────────────────────────

  async seed() {
    const count = await prisma.user.count();
    if (count === 0) {
      const hashedPassword = await bcrypt.hash('Admin123!', 10);
      const user = await prisma.user.create({
        data: {
          email: 'admin@trazabilidad.com',
          password: hashedPassword,
          name: 'Administrador',
          role: Role.SUPER_ADMIN,
        },
      });
      console.log('✅ Default admin user created:', user.email);
      return user;
    }
    return null;
  }
}

export const authService = new AuthService();
