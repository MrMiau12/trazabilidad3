import { Router } from 'express';
import type { Request, Response } from 'express';
import { eventService } from '../services/event.service.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// Health/sanitary events require TECHNICIAN or above
const HEALTH_ROLES = ['SUPER_ADMIN', 'TECHNICIAN'];
// Basic management events allowed for PRODUCER too
const BASIC_ROLES = ['SUPER_ADMIN', 'TECHNICIAN', 'PRODUCER'];

// POST /api/animals/:animalId/events
// Role depends on event type (enforced inside handler after authenticate)
router.post('/animals/:animalId/events', authenticate, async (req: Request, res: Response) => {
  try {
    const animalId = parseInt(req.params.animalId as string, 10);
    if (isNaN(animalId)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }

    const { type } = req.body;
    const userRole = req.user!.role;

    // Role enforcement based on event type
    if (type === 'VACCINE' || type === 'TREATMENT') {
      if (!HEALTH_ROLES.includes(userRole)) {
        return res.status(403).json({
          error: `Only Technicians and Administrators can register ${type} events. Your role: ${userRole}.`,
        });
      }
    } else if (type === 'WEIGHT' || type === 'MOVEMENT' || type === 'REPRODUCTION' || type === 'DEATH' || type === 'SALE') {
      if (!BASIC_ROLES.includes(userRole)) {
        return res.status(403).json({
          error: `Students do not have permission to register ${type} events.`,
        });
      }
    }

    // Pass the authenticated user's ID for audit trail
    const newEvent = await eventService.registerEvent(animalId, req.body, req.user as any);
    res.status(201).json(newEvent);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// GET /api/animals/:animalId/events — any authenticated user
router.get('/animals/:animalId/events', authenticate, async (req: Request, res: Response) => {
  try {
    const animalId = parseInt(req.params.animalId as string, 10);
    if (isNaN(animalId)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }
    const events = await eventService.getEventsByAnimal(animalId, req.user as any);
    res.json(events);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

export default router;
