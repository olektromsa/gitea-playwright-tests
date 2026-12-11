import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }], ['allure-playwright']],
  use: {
    baseURL: process.env.BASE_WEB_URL ?? 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  projects: [
    {
      // Installs Gitea, registers the admin user, saves session + API token into .auth/
      name: 'setup',
      testMatch: ['setup/**/*.spec.ts'],
      fullyParallel: false,
    },
    {
      name: 'api',
      testMatch: ['api-tests/**/*.spec.ts'],
      dependencies: ['setup'],
    },
    {
      name: 'ui',
      testMatch: ['ui-tests/**/*.spec.ts'],
      dependencies: ['setup'],
    },
  ],
});
