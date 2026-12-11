import fs from 'node:fs';
import path from 'node:path';
import express, { type Request } from 'express';
import dotenv from 'dotenv';
import { sameOriginOnly } from './server/auth';
import { listCategories, listProducts } from './server/catalog';
import { ah, errorHandler } from './server/http';
import { adminRouter } from './server/routes-admin';
import { publicRouter } from './server/routes-public';

dotenv.config({ quiet: true });

const app = express();
// Behind Vercel's (or any) reverse proxy: needed for real visitor IPs and secure cookies.
app.set('trust proxy', process.env.VERCEL || process.env.TRUST_PROXY === 'true' ? 1 : false);
app.disable('x-powered-by');
const PORT = Number(process.env.PORT || 3000);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api', express.json({ limit: '4mb', strict: true }));
app.use('/api', sameOriginOnly);
app.use('/api/admin', adminRouter);
app.use('/api', publicRouter);
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------
function baseUrl(req: Request): string {
  if (process.env.APP_URL?.trim()) return process.env.APP_URL.trim().replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `${req.protocol}://${req.get('host')}`;
}

app.get('/robots.txt', (req, res) => {
  res
    .type('text/plain')
    .send(`User-agent: *\nAllow: /\nDisallow: /control-panel\nDisallow: /api/\nDisallow: /checkout\nDisallow: /cart\nSitemap: ${baseUrl(req)}/sitemap.xml\n`);
});

app.get('/sitemap.xml', ah(async (req, res) => {
  const base = baseUrl(req);
  const [categories, products] = await Promise.all([listCategories(false), listProducts({ admin: false })]);
  const urls = [
    '/', '/shop', '/about', '/contact', '/privacy', '/cancellation-refund',
    ...categories.map((c) => `/category/${encodeURIComponent(c.slug)}`),
    ...products.map((p) => `/product/${encodeURIComponent(p.slug)}`),
  ];
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>`);
}));

app.use(errorHandler);

// ---------------------------------------------------------------------------
// Local development / self-hosting. On Vercel the CDN serves the static files
// and this file is bundled into api/index.js as a serverless function.
// ---------------------------------------------------------------------------
async function startServer() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distDir, 'index.html'));
  app.get(['/admin', '/admin/*'], (_req, res) => res.redirect(302, '/control-panel'));

  if (isProd) {
    app.use(express.static(distDir, { index: false }));
    app.get(['/control-panel', '/control-panel/*'], (_req, res) => {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.sendFile(path.join(distDir, 'admin.html'));
    });
    app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
    app.use(vite.middlewares);
    const serveHtml = (file: string) =>
      ah(async (req, res) => {
        const html = await vite.transformIndexHtml(req.originalUrl, fs.readFileSync(path.resolve(file), 'utf8'));
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      });
    app.get(['/control-panel', '/control-panel/*'], serveHtml('admin.html'));
    app.get('*', serveHtml('index.html'));
    app.use(errorHandler);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ABHEE PRODUCTS running on http://localhost:${PORT}  (admin: http://localhost:${PORT}/control-panel)`);
  });
}

if (!process.env.VERCEL) {
  void startServer();
}

export default app;
