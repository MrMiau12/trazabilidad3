import { Router } from 'express';
import type { Request, Response } from 'express';
import { animalService } from '../services/animal.service.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// GET /api/animals — any authenticated user
router.get('/animals', authenticate, async (req, res) => {
  try {
    const animals = await animalService.getAllAnimals(req.user as any);
    res.json(animals);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// GET /api/stats — any authenticated user
router.get('/stats', authenticate, async (req, res) => {
  try {
    const stats = await animalService.getStats(req.user as any);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// POST /api/animals — SUPER_ADMIN, TECHNICIAN, PRODUCER (not STUDENT)
router.post('/animals', authenticate, authorize('SUPER_ADMIN', 'TECHNICIAN', 'PRODUCER'), async (req, res) => {
  try {
    const animal = await animalService.createAnimal(req.body, req.user as any);
    res.status(201).json(animal);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// GET /api/animals/search/:uniqueId — any authenticated user
router.get('/animals/search/:uniqueId', authenticate, async (req, res) => {
  try {
    const animal = await animalService.searchByUniqueId(req.params.uniqueId as string, req.user as any);
    res.json(animal);
  } catch (error) {
    res.status(404).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// GET /api/animals/:id — any authenticated user
router.get('/animals/:id', authenticate, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }
    const animal = await animalService.getAnimalById(id, req.user as any);
    res.json(animal);
  } catch (error) {
    res.status(404).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// DELETE /api/animals/:id — SUPER_ADMIN only
router.delete('/animals/:id', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }
    const result = await animalService.deleteAnimal(id, req.user as any);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// GET /api/farms/:farmId/animals — any authenticated user
router.get('/farms/:farmId/animals', authenticate, async (req, res) => {
  try {
    const farmId = parseInt(req.params.farmId as string, 10);
    if (isNaN(farmId)) {
      return res.status(400).json({ error: 'Invalid farm ID' });
    }
    const animals = await animalService.getAnimalsByFarm(farmId, req.user as any);
    res.json(animals);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

export default router;
