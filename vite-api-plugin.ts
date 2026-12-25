import type { Plugin } from 'vite';

/**
 * Mounts the unified Bilimora Express API application inside Vite dev middleware,
 * guaranteeing identical security controls, validation, and orchestration in dev and prod.
 * Scoped strictly to `serve` with lazy initialization inside `configureServer` so
 * `vite build` never imports server modules, loads .env overrides, or allocates timers.
 */
export function apiPlugin(): Plugin {
  return {
    name: 'bilimora-api-plugin',
    apply: 'serve',
    async configureServer(server) {
      const [{ default: dotenv }, { createApiApp }] = await Promise.all([
        import('dotenv'),
        import('./server/app.ts'),
      ]);
      dotenv.config({ override: true });
      const apiApp = createApiApp();

      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        if (url.startsWith('/api/') || url === '/api' || url === '/healthz' || url === '/readyz') {
          apiApp(req as any, res as any, next);
          return;
        }
        next();
      });
    },
  };
}
