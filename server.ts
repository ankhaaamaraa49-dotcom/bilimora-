import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { createApiApp } from './server/app.ts';
import { getAppBaseUrl, getPort, validateProductionEnv } from './server/config/env.ts';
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

// Lightweight zero-dependency gzip compression for HTML, JS, CSS, JSON, and SVG payloads
const COMPRESSIBLE_CONTENT_TYPE =
  /^(text\/|application\/(json|javascript|xml|manifest\+json)|image\/svg\+xml)/i;

app.use((req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/i.test(acceptEncoding) || req.method === 'HEAD' || req.path.includes('/stream')) {
    next();
    return;
  }

  const origSend = res.send.bind(res);
  res.send = function (body?: any): express.Response {
    if (res.headersSent || res.getHeader('Content-Encoding')) {
      return origSend(body);
    }
    const contentType = String(res.getHeader('Content-Type') || '');
    if (!contentType || !COMPRESSIBLE_CONTENT_TYPE.test(contentType)) {
      return origSend(body);
    }
    const buf =
      Buffer.isBuffer(body)
        ? body
        : typeof body === 'string'
        ? Buffer.from(body, 'utf-8')
        : null;
    if (!buf || buf.length < 1024) {
      return origSend(body);
    }
    try {
      const zipped = zlib.gzipSync(buf, { level: 6 });
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.removeHeader('Content-Length');
      res.end(zipped);
      return res;
    } catch {
      return origSend(body);
    }
  };
  next();
});

// Resolve public origin safely for custom domains (APP_BASE_URL takes priority)
function resolvePublicOrigin(req: express.Request): string {
  const configured = getAppBaseUrl();
  if (configured) return configured;
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : '';
  if (!safeHost) return 'https://bilimora.ai.studio';
  const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const proto = protoHeader === 'http' && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(safeHost)
    ? 'http'
    : 'https';
  return `${proto}://${safeHost}`;
}

let cachedIndexTemplate: string | null = null;
function getIndexTemplate(distPath: string): string {
  if (cachedIndexTemplate && process.env.NODE_ENV === 'production') {
    return cachedIndexTemplate;
  }
  const raw = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
  if (process.env.NODE_ENV === 'production') {
    cachedIndexTemplate = raw;
  }
  return raw;
}

// Serve compiled frontend assets cleanly
const distPath = path.join(__dirname, 'dist');

app.get('/robots.txt', (req, res) => {
  const origin = resolvePublicOrigin(req);
  res
    .type('text/plain; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=3600')
    .send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = resolvePublicOrigin(req);
  const today = new Date().toISOString().slice(0, 10);
  res
    .type('application/xml; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=3600')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${origin}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
    );
});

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

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const indexPath = path.join(distPath, 'index.html');
  if (!fs.existsSync(indexPath)) {
    res.status(503).type('text/plain; charset=utf-8').send('Frontend bundle is building. Please refresh shortly.');
    return;
  }
  try {
    const origin = resolvePublicOrigin(req);
    const html = getIndexTemplate(distPath).replaceAll('https://bilimora.ai.studio', origin);
    res.type('text/html; charset=utf-8').send(html);
  } catch {
    res.sendFile(indexPath);
  }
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
