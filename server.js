import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const PORT = Number(process.env.PORT) || 10000;
const HOST = '0.0.0.0';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, 'dist');

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Lightweight health endpoint for Render and future uptime checks.
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'parakh-ai',
    timestamp: new Date().toISOString(),
  });
});

// Serve the Vite production build.
app.use(express.static(distPath, {
  index: false,
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  },
}));

// React Router fallback: keep API/health paths out of the SPA fallback.
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path === '/health') {
    return next();
  }
  res.sendFile(path.join(distPath, 'index.html'), (error) => {
    if (error) next(error);
  });
});

app.use((err, _req, res, _next) => {
  console.error('[PARAKH AI] Request error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, HOST, () => {
  console.log(`PARAKH AI server listening on http://${HOST}:${PORT}`);
});
