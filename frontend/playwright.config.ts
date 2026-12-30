import { randomBytes } from 'node:crypto';
import { defineConfig } from '@playwright/test';

// A new password for every run, passed only to the processes started here.
process.env.E2E_PASSWORD ??= randomBytes(18).toString('base64url');
const API_PORT = '8091';
const PORT = '5174';

/** Uses its own ports and the test database, so a running development copy is not disturbed. */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  forbidOnly: Boolean(process.env.CI),
  workers: 2,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.E2E_BROWSER ?? 'msedge', // already installed, so nothing is downloaded
    trace: 'off', // a trace would contain typed passwords
  },
  webServer: [
    {
      command: 'npm --prefix ../backend run e2e:server',
      url: `http://127.0.0.1:${API_PORT}/api/v1/health`,
      env: { PORT: API_PORT, E2E_PASSWORD: process.env.E2E_PASSWORD },
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev',
      url: `http://localhost:${PORT}`,
      env: { PORT, API_PROXY_TARGET: `http://127.0.0.1:${API_PORT}` },
      reuseExistingServer: false,
    },
  ],
});
