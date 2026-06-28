import { Router } from 'express';
import type { Request, Response } from 'express';
import { reportService } from '../services/report.service.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

// All report routes require authentication

// GET /api/reports/inventory/:farmId — Farm inventory report
router.get('/reports/inventory/:farmId', authenticate, async (req: Request, res: Response) => {
  try {
    const farmId = parseInt(req.params.farmId as string, 10);
    if (isNaN(farmId)) {
      return res.status(400).json({ error: 'Invalid farm ID' });
    }
    const report = await reportService.getInventoryReport(farmId, req.user as any);
    res.json(report);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Error generating report' });
  }
});

// GET /api/reports/vaccination/:animalId — Vaccination certificate
router.get('/reports/vaccination/:animalId', authenticate, async (req: Request, res: Response) => {
  try {
    const animalId = parseInt(req.params.animalId as string, 10);
    if (isNaN(animalId)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }
    const report = await reportService.getVaccinationCertificate(animalId, req.user as any);
    res.json(report);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Error generating report' });
  }
});

// GET /api/reports/traceability/:animalId — Full traceability timeline
router.get('/reports/traceability/:animalId', authenticate, async (req: Request, res: Response) => {
  try {
    const animalId = parseInt(req.params.animalId as string, 10);
    if (isNaN(animalId)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }
    const report = await reportService.getTraceabilityReport(animalId, req.user as any);
    res.json(report);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Error generating report' });
  }
});

// GET /api/reports/weight-curve/:animalId — Growth curve data
router.get('/reports/weight-curve/:animalId', authenticate, async (req: Request, res: Response) => {
  try {
    const animalId = parseInt(req.params.animalId as string, 10);
    if (isNaN(animalId)) {
      return res.status(400).json({ error: 'Invalid animal ID' });
    }
    const report = await reportService.getWeightCurve(animalId, req.user as any);
    res.json(report);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Error generating report' });
  }
});

export default router;
