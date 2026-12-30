import { loadConfig } from '../../platform/index.js';
import { seedChatDemo } from './seed-chat-demo.js';

const config = loadConfig();
if (config.APP_ENV === 'production' || !config.DEMO_MODE) {
  throw new Error('Chat demo data requires DEMO_MODE=true and is never loaded in production.');
}
await seedChatDemo(config.DB_NAME);
process.stdout.write(
  'Seeded U CHAT demo conversations (direct, group, workroom, channel, poll, action, meeting).\n',
);
