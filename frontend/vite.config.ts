import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The browser sees one address, as it will when hosted, so session cookies stay same-site.
  // Browsers treat this computer's own address as secure, so the server may send Secure cookies.
  const proxy = {
    '/api': {
      target: env.API_PROXY_TARGET || 'http://127.0.0.1:8080',
      headers: { 'X-Forwarded-Proto': 'https' },
    },
  };
  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: Number(env.PORT) || 5173, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      include: ['src/**/*.test.{ts,tsx}'],
      restoreMocks: true,
    },
  };
});
