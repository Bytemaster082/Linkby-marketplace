/**
 * Runs Drizzle migrations against the database.
 * Called via `npm run db:migrate` during initial setup or deployments.
 */
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index.ts';

async function runMigrations() {
  console.log('Running database migrations…');

  await migrate(db, {
    migrationsFolder: './src/db/migrations',
  });

  console.log('Migrations complete');
  await pool.end();
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});