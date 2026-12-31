import express from 'express';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { app, withPreview } from './app.js';

/* Runs FUNPIES on your computer (npm run dev) or on any ordinary Node host (npm start). Vercel uses api/index.js instead. */
const PORT = Number(process.env.PORT) || 5173;
const server = createServer(app);
if (process.env.NODE_ENV === 'production') {
  app.use('/assets', express.static('dist/assets', { immutable: true, maxAge: '1y' }));
  app.use(express.static('dist', { index: false }));
  const html = readFileSync('dist/index.html', 'utf8');
  app.use(async (req, res) => res.type('html').send(await withPreview(html, req.path)));
} else {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({ appType: 'custom', server: { middlewareMode: true, hmr: { server } } });
  app.use(vite.middlewares);
  app.use(async (req, res) => {
    const html = await vite.transformIndexHtml(req.originalUrl, readFileSync('index.html', 'utf8'));
    res.type('html').send(await withPreview(html, req.path));
  });
}
server.listen(PORT, () => console.log(`FUNPIES is ready at http://localhost:${PORT}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
