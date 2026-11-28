import { getMigrations } from 'better-auth/db/migration';
import { accountRateLimit, openAccountDatabase } from './accounts.js';

const database = openAccountDatabase(process.env);
try {
  const migrations = await getMigrations({ database, rateLimit: accountRateLimit });
  await migrations.runMigrations();
  console.log('YEAH account database is ready.');
} finally {
  await database.end();
}
