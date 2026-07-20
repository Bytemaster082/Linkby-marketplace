import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

/**
 * Singleton database connection pool.
 * Uses the standard DATABASE_URL env var, falling back to a local dev default.
 */
const pool = new Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgres://linkby:linkby@localhost:5432/linkby_marketplace',
});

export const db = drizzle(pool, { schema });
export { pool, schema };