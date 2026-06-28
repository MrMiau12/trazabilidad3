import { Router } from 'express';
import type { Request, Response } from 'express';
import { authService } from '../services/user.service.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { prisma } from '../config/prisma.js';

const router = Router();

// ── Public Auth Routes ────────────────────────────────────────

// POST /api/auth/register — Public
router.post('/auth/register', async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password and name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    // Only SUPER_ADMIN can create other SUPER_ADMINs
    if (role === 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Cannot self-register as SUPER_ADMIN' });
    }
    const result = await authService.register({ email, password, name, role });
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Registration failed' });
  }
});

// POST /api/auth/login — Public
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const result = await authService.login(email, password);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error instanceof Error ? error.message : 'Authentication failed' });
  }
});

// GET /api/auth/me — Get current user info from token
router.get('/auth/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Error' });
  }
});

// ── User Management Routes ────────────────────────────────────────

// GET /api/users/technicians — List all technicians (available to PRODUCER and SUPER_ADMIN)
router.get('/users/technicians', authenticate, authorize('SUPER_ADMIN', 'PRODUCER'), async (_req, res) => {
  try {
    const techs = await authService.getTechnicians();
    res.json(techs);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Error' });
  }
});

// GET /api/users — List all users
router.get('/users', authenticate, authorize('SUPER_ADMIN'), async (_req, res) => {
  try {
    const users = await authService.getAllUsers();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Error' });
  }
});

// GET /api/users/:id — Get user by ID
router.get('/users/:id', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID' });
    const user = await authService.getUserById(id);
    res.json(user);
  } catch (error) {
    res.status(404).json({ error: error instanceof Error ? error.message : 'Error' });
  }
});

// PUT /api/users/:id — Update user (name/role)
router.put('/users/:id', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID' });
    const { name, role } = req.body;
    const user = await authService.updateUser(id, { name, role });
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Error' });
  }
});

// DELETE /api/users/:id — Delete user
router.delete('/users/:id', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID' });
    const result = await authService.deleteUser(id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Error' });
  }
});

export default router;
