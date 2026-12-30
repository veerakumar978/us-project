import { loadLocalEnvFile } from '../src/platform/config/config.js';
import { migrate } from '../src/platform/database/migrate.js';

export default async function setup() {
  loadLocalEnvFile();
  const database = process.env.DB_TEST_NAME;
  if (!database?.endsWith('_test')) throw new Error('DB_TEST_NAME must end in _test.');
  await migrate(database);
}
