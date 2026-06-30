import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { codechefApiPlugin } from './src/server/codechefApiPlugin.js';

export default defineConfig({
  plugins: [react(), codechefApiPlugin()],
});
