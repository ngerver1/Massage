import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site at /Massage/ (matches the repo name, case-sensitive).
export default defineConfig({
  base: '/Massage/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
