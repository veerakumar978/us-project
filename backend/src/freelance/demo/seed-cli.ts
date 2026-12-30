import { seedFreelanceDemo } from './seed-freelance.js';

const db = process.env.DATABASE_NAME ?? 'unified_dev';
await seedFreelanceDemo(db);
process.stdout.write(`Seeded U FREELANCING demo data into ${db}.\n`);
