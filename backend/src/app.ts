import { Prisma } from '@prisma/client';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import helmet from 'helmet';
import multer from 'multer';
import path from 'path';
import { ZodError } from 'zod';
import { prisma } from './lib/prisma';
import { devRouter } from './routes/dev';
import { dispatchRouter } from './routes/dispatch';
import { mediaRouter } from './routes/media';
import { publicRouter } from './routes/public';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const allowedOrigins = (process.env.FRONTEND_URL ?? 'http://localhost:5173,http://localhost:5188')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          // Allow server-to-server / curl / health probes
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/uploads', (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  });
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.use('/api', generalLimiter);
  app.use('/api', publicRouter);
  app.use('/api/dispatch', dispatchRouter);
  app.use('/api/dev', devRouter);
  app.use('/api/media', mediaRouter);

  // SEO: robots.txt & dynamic XML sitemap
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      (process.env.FRONTEND_URL ?? `${req.protocol}://${req.get('host')}`).split(',')[0]?.trim() ||
      'http://localhost:5173';
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /thamel-dispatch',
        'Disallow: /dev-studio',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n'),
    );
  });

  app.get('/sitemap.xml', async (req, res, next) => {
    try {
      const baseUrl =
        (process.env.FRONTEND_URL ?? `${req.protocol}://${req.get('host')}`).split(',')[0]?.trim() ||
        'http://localhost:5173';
      const [expeditions, posts] = await Promise.all([
        prisma.expedition.findMany({
          where: { status: 'PUBLISHED' },
          select: { slug: true, updatedAt: true },
        }),
        prisma.journalPost.findMany({
          where: { status: 'PUBLISHED' },
          select: { slug: true, updatedAt: true },
        }),
      ]);

      const urls = [
        `<url><loc>${baseUrl}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        ...expeditions.map(
          (e) =>
            `<url><loc>${baseUrl}/trek/${e.slug}</loc><lastmod>${e.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
        ),
        ...posts.map(
          (p) =>
            `<url><loc>${baseUrl}/#travel-journal</loc><lastmod>${p.updatedAt.toISOString()}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
        ),
      ];

      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch (err) {
      next(err);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const frontendDist = path.resolve(process.cwd(), '../frontend/dist');
    if (fs.existsSync(frontendDist)) {
      app.use(express.static(frontendDist));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
          next();
          return;
        }
        res.sendFile(path.join(frontendDist, 'index.html'));
      });
    }
  }

  app.use((err: Error & { status?: number; type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[GlobalErrorHandler]', err);
    if (err.message?.includes('not allowed by CORS')) {
      res.status(403).json({ error: 'CORS origin denied' });
      return;
    }
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      res.status(status).json({ error: `Upload error: ${err.message}`, details: err.code });
      return;
    }
    if (err.type === 'entity.too.large' || err.status === 413) {
      res.status(413).json({ error: 'Request payload exceeds 50 MB limit.' });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.flatten() });
      return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2002') {
        res.status(409).json({ error: 'Duplicate record conflict', details: err.meta });
        return;
      }
      if (err.code === 'P2025') {
        res.status(404).json({ error: 'Requested record not found', details: err.meta });
        return;
      }
    }
    res.status(err.status ?? 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}
