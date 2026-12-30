import { seedConnectDemo } from './seed-connect.js';

const db = process.env.DATABASE_NAME ?? 'unified_dev';
await seedConnectDemo(db);
process.stdout.write(`Seeded U Connect demo data into ${db}.\n`);
