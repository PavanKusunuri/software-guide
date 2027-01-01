import { defineConfig } from 'vitest/config';
import siteData from './scripts/site-data-plugin.mjs';

export default defineConfig({
  plugins: [siteData()],
  esbuild: { jsx: 'automatic' }, // so tests can render components, as the app build does
  test: { environment: 'node', include: ['src/**/*.test.{js,jsx}'] },
});
