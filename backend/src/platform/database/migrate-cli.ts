import { loadLocalEnvFile } from '../config/config.js';
import { migrate } from './migrate.js';

loadLocalEnvFile();
const database = process.env.DB_NAME;
if (!database) throw new Error('Set DB_NAME.');
const applied = await migrate(database);
process.stdout.write(
  applied.length ? `Applied: ${applied.join(', ')}\n` : 'The database is up to date.\n',
);
