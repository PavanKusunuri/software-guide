import { defineConfig } from 'vitest/config';
import siteData from './scripts/site-data-plugin.mjs';

export default defineConfig({
  plugins: [siteData()],
  test: { environment: 'node', include: ['src/**/*.test.{js,jsx}'] },
});
