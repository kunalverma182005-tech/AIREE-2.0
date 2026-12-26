import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const cloudMode = process.env.AIREE_CLOUD_MODE === 'true';

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    host: '127.0.0.1',
    port: 5173,

    proxy: {
      '/api': {
        target: process.env.BACKEND_URL || 'http://127.0.0.1:56716',
        changeOrigin: true,

        rewrite: (path) =>
          cloudMode ? path : path.replace(/^\/api/, ''),
      },
    },
  },

  build: {
    chunkSizeWarningLimit: 1200,

    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          motion: ['framer-motion'],
          markdown: ['react-markdown', 'remark-gfm'],
        },
      },
    },
  },
});