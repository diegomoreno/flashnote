import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // The installed Chrome, so there's no browser to download.
  use: { baseURL: url, channel: 'chrome' },
  // Serves the existing build in dist/.
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url },
});
