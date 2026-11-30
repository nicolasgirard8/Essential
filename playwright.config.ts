import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testIgnore: ['**/live/**'],
  timeout: 30_000,
  workers: 1, // un navigateur avec l'extension à la fois
  reporter: [['list']],
  use: { trace: 'off' },
});
