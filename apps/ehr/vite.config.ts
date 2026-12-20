import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, '../..'), '');
  const base = env.VITE_EHR_BASE || '/';

  return {
    base,
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    // No manualChunks for chart vendors: a manual chunk also pulls in the small dependencies it
    // shares with the app shell, which made every route (and /login) preload recharts. Chart pages
    // are lazy routes (App.tsx), so Rollup splits recharts and echarts into on-demand chunks.
    server: {
      strictPort: true,
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem,key,db,db-*,sqlite,sqlite3}', '**/.git/**', '**/data/**', '**/backups/**'],
      },
      port: 4000,
      proxy: {
        '/api': { target: `http://127.0.0.1:${process.env.PORT || 5000}`, changeOrigin: true },
      },
    },
  };
});
