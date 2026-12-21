import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ command }) => ({
  // Сборка для GitHub Pages живёт в подпапке /goalie-stats-pro/ (см. README → Деплой).
  // В dev-режиме — корень, чтобы http://localhost:5173 работал как раньше.
  base: command === 'build' ? '/goalie-stats-pro/' : '/',
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  // Порт и host задаются через CLI: npm run dev -- --host 0.0.0.0 --port 7100
  server: { open: false },
}));
