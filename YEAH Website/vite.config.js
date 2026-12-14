import { readFile } from 'node:fs/promises';
import { defineConfig, loadEnv } from 'vite';
import { toNodeHandler } from 'better-auth/node';
import { createAccountService } from './server/accounts.js';
import { createClubHandler, developerAccessPath, meetingPath } from './server/club.js';
import { createLeaderboardHandler, leaderboardPath } from './server/leaderboard.js';
import react from '@vitejs/plugin-react';

const gameDirectory = new URL('../MONEYVERSE Game/', import.meta.url);
const gameFiles = new Map([
  ['index.html', 'text/html'],
  ['favicon.png', 'image/png'],
  ['game.css', 'text/css'],
  ['engine.js', 'text/javascript'],
  ['ranked.js', 'text/javascript'],
  ['town.js', 'text/javascript'],
  ['developer-tools.js', 'text/javascript'],
  ['market-chart.js', 'text/javascript'],
  ['dialogue.js', 'text/javascript'],
  ['guide.js', 'text/javascript'],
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
          response.writeHead(200, { 'Content-Type': contentType.startsWith('text/') ? contentType + '; charset=utf-8' : contentType });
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

function serveApi(env) {
  const accounts = createAccountService(env);
  const handleAccounts = toNodeHandler(accounts.handle);
  const handleClub = toNodeHandler(createClubHandler(env, accounts));
  const handleLeaderboard = toNodeHandler(createLeaderboardHandler(env, accounts));
  function install(server) {
    server.middlewares.use((request, response, next) => {
      const pathname = request.url?.split('?')[0];
      if (pathname === developerAccessPath || pathname === meetingPath) return handleClub(request, response);
      if (pathname === leaderboardPath) return handleLeaderboard(request, response);
      if (!request.url?.startsWith('/api/auth/')) return next();
      request.headers['x-yei-client-ip'] = request.socket.remoteAddress || '127.0.0.1';
      return handleAccounts(request, response);
    });
  }
  return { name: 'yeah-api', configureServer: install, configurePreviewServer: install };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), serveMoneyverse(), serveApi({ ...loadEnv(mode, process.cwd(), ''), ...process.env })],
  build: {
    rollupOptions: {
      output: {
        assetFileNames: ({ originalFileNames }) => originalFileNames.some(name => name.startsWith('src/assets/slides/'))
          ? 'assets/slides/[name][extname]'
          : 'assets/[name]-[hash][extname]',
      },
    },
  },
}));
