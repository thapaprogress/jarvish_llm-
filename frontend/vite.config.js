import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy WebSocket connections so the dev server and backend share
    // the same origin — avoids CORS issues during development.
    proxy: {
      '/ws-proxy': {
        target: 'ws://localhost:8080',
        ws: true,
        rewrite: () => '/',
      },
    },
  },
});
