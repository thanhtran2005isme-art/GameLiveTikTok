import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const ZORO_ASSET_FILES = [
  'Hero_69.json', 'Hero_69.atlas.atlas', 'Hero_69.png',
  'Hero_692.png', 'Hero_693.png', 'Hero_694.png',
] as const;

function zoroSpineAssetsPlugin(): Plugin {
  return {
    name: 'zoro-spine-3-8-assets',
    configureServer(server) {
      server.middlewares.use('/assets/zoro', async (request, response, next) => {
        const fileName = decodeURIComponent((request.url ?? '/').split('?')[0]).replace(/^\/+/, '');
        if (!ZORO_ASSET_FILES.includes(fileName as (typeof ZORO_ASSET_FILES)[number])) { next(); return; }
        try {
          const file = await readFile(resolve(process.cwd(), '69', fileName));
          response.statusCode = 200;
          response.setHeader('Content-Type', fileName.endsWith('.png') ? 'image/png' : fileName.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8');
          response.setHeader('Cache-Control', 'no-cache');
          response.end(file);
        } catch (error) { next(error as Error); }
      });
    },
    async buildStart() {
      for (const fileName of ZORO_ASSET_FILES) {
        const source = await readFile(resolve(process.cwd(), '69', fileName));
        this.emitFile({ type: 'asset', fileName: 'assets/zoro/' + fileName, source });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), zoroSpineAssetsPlugin()],
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/*.sqlite*', '**/*.db', '**/*.db-wal', '**/*.db-shm'] },
    proxy: {
      '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true },
      '/socket.io': { target: 'http://127.0.0.1:3001', changeOrigin: true, ws: true },
    },
  },
});