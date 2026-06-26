import path from 'node:path';
import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Cast avoids a cosmetic type-identity clash between the hoisted root Vite
  // and the app-local Vite; both resolve to the same runtime instance.
  plugins: [react(), tailwindcss()] as PluginOption[],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
