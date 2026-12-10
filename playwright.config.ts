import { defineConfig, devices, Project } from '@playwright/test';
import { env } from './src/config/env';

const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };

const crossBrowser: Project[] = env.crossBrowser
  ? [
      { name: 'firefox', testDir: './tests/e2e', use: { ...devices['Desktop Firefox'], viewport: desktop.viewport } },
      { name: 'webkit', testDir: './tests/e2e', use: { ...devices['Desktop Safari'], viewport: desktop.viewport } },
    ]
  : [];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: env.isCI,
  retries: env.isCI ? 2 : 1,
  workers: env.isCI ? 2 : undefined,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide', scale: 'css' },
  },
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}',
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ...(env.isCI ? [['junit', { outputFile: 'test-results/junit.xml' }] as const, ['github'] as const] : []),
  ],
  use: {
    baseURL: env.baseUrl,
    headless: process.env.PLAYWRIGHT_HEADLESS === 'true' || env.isCI || process.env.GITHUB_ACTIONS === 'true',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    extraHTTPHeaders: { 'X-QA-Run': env.runId },
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testMatch: ['e2e/**/*.spec.ts', 'a11y/**/*.spec.ts'], use: desktop },
    { name: 'mobile', testDir: './tests/e2e', grep: /@smoke|@mobile/, use: { ...devices['Pixel 7'] } },
    { name: 'visual', testDir: './tests/visual', use: { ...desktop, deviceScaleFactor: 1 } },
    ...crossBrowser,
  ],
});
