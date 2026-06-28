import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import eventRoutes from './routes/event.routes.js';
import farmRoutes from './routes/farm.routes.js';
import animalRoutes from './routes/animal.routes.js';
import userRoutes from './routes/user.routes.js';
import reportRoutes from './routes/report.routes.js';
import { authService } from './services/user.service.js';

const app = express();
const port = process.env.PORT || 3000;

// ── Middleware ─────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────
app.use('/api', userRoutes);
app.use('/api', farmRoutes);
app.use('/api', animalRoutes);
app.use('/api', eventRoutes);
app.use('/api', reportRoutes);

// ── Health Check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() });
});

// ── Global Error Handler ──────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(port, async () => {
  console.log(`🚀 Server is running on port ${port}`);
  // Seed default admin user on startup
  await authService.seed();
});

export default app;
