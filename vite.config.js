import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import lightTheme from './theme/postcss-light.js';
import siteData from './scripts/site-data-plugin.mjs';

export default defineConfig({
  plugins: [react(), siteData()],
  // One stylesheet: sections share class names, so the rule order must not depend on which one was opened first.
  build: { cssCodeSplit: false, manifest: true },
  css: { postcss: { plugins: [lightTheme({ src: fileURLToPath(new URL('./src', import.meta.url)) })] } },
});
