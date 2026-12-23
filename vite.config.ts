import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { lanSyncPlugin } from './vite-lan-sync.mjs';

export default defineConfig(({ command }) => ({
  plugins: [react(), ...(command === 'serve' ? [lanSyncPlugin()] : [])],
  base: './',
  define: {
    __LAN_SYNC_AVAILABLE__: JSON.stringify(command === 'serve'),
  },
}));
