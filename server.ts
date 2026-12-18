import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApiApp } from './server/app.ts';
import { getPort, validateProductionEnv } from './server/config/env.ts';
import { cleanupOrphanTempFiles, flushAllPendingStores } from './server/utils/atomicStore.ts';
import { markShuttingDown, structuredLog } from './server/utils/observability.ts';

dotenv.config({ override: process.env.NODE_ENV !== 'production' });

const envCheck = validateProductionEnv();
for (const warn of envCheck.warnings) {
  console.warn(`[Production Env Warning] ${warn}`);
}
if (!envCheck.valid) {
  for (const err of envCheck.errors) {
    console.warn(`[Production Env Warning] ${err} Safe runtime fallback applied (weak secrets ignored).`);
  }
}

const orphansCleaned = cleanupOrphanTempFiles();
if (orphansCleaned > 0) {
  structuredLog('info', 'startup.cleanup_orphan_temps', { count: orphansCleaned });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = getPort();

const app = createApiApp();

// Serve compiled frontend assets cleanly
const distPath = path.join(__dirname, 'dist');
app.use(
  express.static(distPath, {
    index: false,
    etag: true,
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
    },
  })
);

app.get('/assets/*', (_req, res) => {
  res.status(404).type('text/plain').send('Asset not found');
});

app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.sendFile(path.join(distPath, 'index.html'));
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

let shutdownInitiated = false;
function handleGracefulShutdown(signal: string): void {
  if (shutdownInitiated) return;
  shutdownInitiated = true;
  markShuttingDown(true);
  structuredLog('info', 'lifecycle.shutdown.start', { signal });

  const flushed = flushAllPendingStores();
  structuredLog('info', 'lifecycle.shutdown.stores_flushed', { flushed });

  const forceTimer = setTimeout(() => {
    flushAllPendingStores();
    structuredLog('warn', 'lifecycle.shutdown.force_exit', { signal });
    process.exit(0);
  }, 8000);
  forceTimer.unref();

  server.close(() => {
    clearTimeout(forceTimer);
    flushAllPendingStores();
    structuredLog('info', 'lifecycle.shutdown.complete', { signal });
    process.exit(0);
  });
}

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
