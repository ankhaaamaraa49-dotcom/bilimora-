import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApiApp } from './server/app.ts';
import { getPort } from './server/config/env.ts';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = getPort();

const app = createApiApp();

// Serve compiled frontend assets cleanly
const distPath = path.join(__dirname, 'dist');
app.use(
  express.static(distPath, {
    maxAge: '1h',
    etag: true,
  })
);

app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

process.on('SIGTERM', () => {
  console.info('[Lifecycle] SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.info('[Lifecycle] HTTP server closed cleanly.');
    process.exit(0);
  });
});
