import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset URLs: the build works from any sub-path or static host.
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        // Long-lived vendor chunks, cached independently from app code.
        manualChunks: { three: ['three'], gsap: ['gsap', 'lenis'] },
      },
    },
  },
});
