// Starts the real application for browser tests, with an emptied test database and demo people.
Object.assign(process.env, { APP_ENV: 'test', DEMO_MODE: 'true' });
const { loadConfig } = await import('../src/platform/index.js');
const { migrate } = await import('../src/platform/database/migrate.js');
const { resetDemoPeople } = await import('../src/identity/demo/reset-demo.js');
const { clearAccounts } = await import('./support.js');

const { DB_NAME } = loadConfig();
if (!DB_NAME.endsWith('_test')) throw new Error('Browser tests need a test database.');
await migrate(DB_NAME);
await clearAccounts();
await resetDemoPeople(DB_NAME, process.env.E2E_PASSWORD ?? '');
await import('../src/main.js');
