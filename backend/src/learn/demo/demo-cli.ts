import { loadConfig } from '../../platform/index.js';
import { clearLearnDemo, seedLearnDemo } from './seed-learn-demo.js';

const config = loadConfig();
if (config.APP_ENV === 'production' || !config.DEMO_MODE) {
  throw new Error('Learn demo data requires DEMO_MODE=true and is never loaded in production.');
}
if (process.argv.includes('--clear')) {
  await clearLearnDemo(config.DB_NAME);
  process.stdout.write('Cleared U LEARN demo records.\n');
} else {
  await seedLearnDemo(config.DB_NAME);
  process.stdout.write(
    'Seeded U LEARN Phases 1–3 demo data (courses en/te/hi, paths, projects, assessments, mentor, org, lab, live, community).\n',
  );
}
