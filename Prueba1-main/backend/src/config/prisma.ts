/**
 * Shared Prisma Client singleton for Prisma v7.
 *
 * Prisma v7 with local `prisma dev` server (v0.16.x) has a compatibility issue:
 * the local dev server's accelerate proxy doesn't support PrismaClient v7.8.
 *
 * Solution: Use the @prisma/adapter-pg to connect directly via TCP (postgres://)
 * to the underlying PostgreSQL instance managed by `prisma dev`.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const directUrl =
  process.env.DIRECT_DATABASE_URL ||
  'postgres://postgres:postgres@localhost:51214/template1?sslmode=disable';

const pool = new pg.Pool({ connectionString: directUrl });
const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({ adapter });
