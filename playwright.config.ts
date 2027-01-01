import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // The installed Chrome, so there's no browser to download. GitHub's runners have it too.
  use: { baseURL: url, channel: 'chrome' },
  // The real build, which can also be tested while `npm run dev` is running.
  webServer: { command: 'npx vite build && npx vite preview --port 4173 --strictPort', url },
});
