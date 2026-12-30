import { loadConfig } from '../../platform/index.js';
import { seedCareerDemo } from './seed-career-demo.js';

const config = loadConfig();
if (config.APP_ENV === 'production' || !config.DEMO_MODE) {
  throw new Error('Career demo data requires DEMO_MODE=true and is never loaded in production.');
}
await seedCareerDemo(config.DB_NAME);
process.stdout.write('Seeded U CAREER demo employers, jobs, and sample Career DNA.\n');
