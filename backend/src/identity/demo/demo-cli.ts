import { loadConfig } from '../../platform/index.js';
import { resetDemoPeople } from './reset-demo.js';

const config = loadConfig(); // refuses demo mode in production
if (config.APP_ENV === 'production' || !config.DEMO_MODE) {
  throw new Error('Demo accounts need DEMO_MODE=true and are never created in production.');
}
const count = await resetDemoPeople(config.DB_NAME, process.env.DEMO_PASSWORD ?? '');
process.stdout.write(
  `Reset ${count} demo accounts. Their password is DEMO_PASSWORD in backend/.env.\n`,
);
