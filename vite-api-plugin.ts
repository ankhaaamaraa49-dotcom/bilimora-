import type { Plugin } from 'vite';
import dotenv from 'dotenv';
import { createApiApp } from './server/app.ts';

dotenv.config({ override: true });

/**
 * Mounts the unified Bilimora Express API application inside Vite dev middleware,
 * guaranteeing identical security controls, validation, and orchestration in dev and prod.
 */
export function apiPlugin(): Plugin {
  const apiApp = createApiApp();

  return {
    name: 'bilimora-api-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        if (url.startsWith('/api/') || url === '/api' || url === '/healthz') {
          apiApp(req as any, res as any, next);
          return;
        }
        next();
      });
    },
  };
}
