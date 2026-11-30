import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/live',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: { trace: 'off' },
});
