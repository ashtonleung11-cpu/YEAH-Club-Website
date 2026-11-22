import { readFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const gameDirectory = new URL('../MONEYVERSE Game/', import.meta.url);
const gameFiles = new Map([
  ['index.html', 'text/html'],
  ['game.css', 'text/css'],
  ['engine.js', 'text/javascript'],
  ['town.js', 'text/javascript'],
  ['market-chart.js', 'text/javascript'],
  ['game.js', 'text/javascript'],
]);

function serveMoneyverse() {
  return {
    name: 'moneyverse',
    configureServer(server) {
      const mount = server.config.base + 'moneyverse';
      server.middlewares.use(mount, async (request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') return next();

        const filename = request.url.split('?')[0].slice(1);
        if (!filename) {
          response.writeHead(302, { Location: mount + '/index.html' });
          response.end();
          return;
        }

        const contentType = gameFiles.get(filename);
        if (!contentType) {
          response.writeHead(404);
          response.end();
          return;
        }

        try {
          const source = await readFile(new URL(filename, gameDirectory));
          response.writeHead(200, { 'Content-Type': contentType + '; charset=utf-8' });
          response.end(request.method === 'HEAD' ? undefined : source);
        } catch (error) {
          next(error);
        }
      });
    },
    async generateBundle() {
      for (const filename of gameFiles.keys()) {
        const source = await readFile(new URL(filename, gameDirectory));
        this.emitFile({ type: 'asset', fileName: 'moneyverse/' + filename, source });
      }
    },
  };
}

export default defineConfig({ plugins: [react(), serveMoneyverse()] });
