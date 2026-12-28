import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/* One stylesheet: sections share classes (playbook.css is reused everywhere), so keep load order fixed. */
export default defineConfig({ plugins: [react()], build: { cssCodeSplit: false } });
