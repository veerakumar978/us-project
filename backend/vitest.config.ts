import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts', 'src/**/*.test.ts'],
    globalSetup: './test/global-setup.ts',
    env: { APP_ENV: 'test' },
    // The tests share one real database, so files run one after another.
    fileParallelism: false,
    // Every file starts its own server, so loaded code can be shared. This saves several seconds.
    isolate: false,
  },
});
