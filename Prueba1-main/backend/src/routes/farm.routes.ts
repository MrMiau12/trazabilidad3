import { Router } from 'express';
import type { Request, Response } from 'express';
import { farmService } from '../services/farm.service.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// All farm routes require authentication
// GET /api/farms — any authenticated user
router.get('/farms', authenticate, async (req: Request, res: Response) => {
  try {
    const farms = await farmService.getAllFarms(req.user as any);
    res.json(farms);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// POST /api/farms — SUPER_ADMIN or PRODUCER only
router.post('/farms', authenticate, authorize('SUPER_ADMIN', 'PRODUCER'), async (req: Request, res: Response) => {
  try {
    // Use the authenticated user's ID as ownerId if not explicitly provided
    const body = { ...req.body };
    if (!body.ownerId && req.user) {
      body.ownerId = req.user.userId;
    }
    const farm = await farmService.createFarm(body);
    res.status(201).json(farm);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// GET /api/farms/:id — any authenticated user
router.get('/farms/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid farm ID' });
    }
    const farm = await farmService.getFarmById(id, req.user as any);
    res.json(farm);
  } catch (error) {
    res.status(403).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// PUT /api/farms/:id — SUPER_ADMIN or PRODUCER only
router.put('/farms/:id', authenticate, authorize('SUPER_ADMIN', 'PRODUCER'), async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid farm ID' });
    }
    const farm = await farmService.updateFarm(id, req.body, req.user as any);
    res.json(farm);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// POST /api/farms/:id/technicians — SUPER_ADMIN or PRODUCER only
router.post('/farms/:id/technicians', authenticate, authorize('SUPER_ADMIN', 'PRODUCER'), async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    const { technicianId } = req.body;
    if (isNaN(id) || !technicianId) {
      return res.status(400).json({ error: 'Invalid parameters' });
    }
    const farm = await farmService.assignTechnician(id, technicianId, req.user as any);
    res.json(farm);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// DELETE /api/farms/:id/technicians/:techId — SUPER_ADMIN or PRODUCER only
router.delete('/farms/:id/technicians/:techId', authenticate, authorize('SUPER_ADMIN', 'PRODUCER'), async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    const techId = parseInt(req.params.techId as string, 10);
    if (isNaN(id) || isNaN(techId)) {
      return res.status(400).json({ error: 'Invalid parameters' });
    }
    const farm = await farmService.removeTechnician(id, techId, req.user as any);
    res.json(farm);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// DELETE /api/farms/:id — SUPER_ADMIN only
router.delete('/farms/:id', authenticate, authorize('SUPER_ADMIN'), async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid farm ID' });
    }
    const result = await farmService.deleteFarm(id, req.user as any);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

export default router;
