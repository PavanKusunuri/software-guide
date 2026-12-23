import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import lightTheme from './theme/postcss-light.js';

export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [lightTheme({ src: fileURLToPath(new URL('./src', import.meta.url)) })] } },
});
