import crypto from 'crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  sendBookingConfirmationEmail,
  sendDispatchNewInquiryEmail,
  sendNewsletterWelcomeEmail,
  sendReviewModerationAlertEmail,
} from '../lib/emailService';
import { mapExpeditionToDto, mapInquiryToRecord, mapReviewToStory } from '../lib/mappers';
import { prisma } from '../lib/prisma';
import { seedCatalogCategories } from '../lib/seedCategories';
import { type AuthenticatedRequest, optionalOperatorOrDev } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';

const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please wait a few minutes and try again.' },
});

const expeditionQuerySchema = z.object({
  regionId: z.string().min(1).max(40).optional(),
});

const reviewQuerySchema = z.object({
  regionId: z.string().min(1).max(40).optional(),
  expeditionSlug: z.string().min(1).max(120).optional(),
});

const createInquirySchema = z.object({
  expeditionSlug: z.string().min(2).max(120),
  departureId: z.string().max(80).optional().default(''),
  departureDate: z.string().max(40).optional(),
  groupSize: z.union([z.string(), z.number()]).transform((v) => String(v)),
  discountPct: z.number().int().min(0).max(50).optional(),
  discountPercent: z.number().int().min(0).max(50).optional(),
  addOns: z.array(z.string()).optional(),
  selectedAddOns: z.array(z.string()).optional(),
  privateJapaneseGuide: z.boolean().optional(),
  currency: z.enum(['JPY', 'USD']),
  estimatedTotal: z.number().int().nonnegative().optional(),
  totalAmount: z.number().int().nonnegative().optional(),
  guestName: z.string().trim().min(1).max(120).optional(),
  guestEmail: z.string().trim().email().max(180).optional(),
  guestPhone: z.string().trim().max(50).optional().default(''),
  guestNotes: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(2000).optional(),
});

const createReviewSchema = z.object({
  expeditionSlug: z.string().min(2).max(120),
  authorName: z.string().trim().min(1).max(100),
  origin: z.string().trim().min(1).max(100),
  dateLabel: z.string().trim().min(1).max(60),
  rating: z.number().int().min(1).max(5),
  quote: z.string().trim().min(5).max(2000),
});

const newsletterSchema = z.object({
  email: z.string().trim().email().max(180),
  locale: z.enum(['ja', 'en']).optional().default('en'),
});

export const publicRouter = Router();

publicRouter.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

publicRouter.get('/expeditions', validateQuery(expeditionQuerySchema), async (req, res) => {
  const regionId = typeof req.query.regionId === 'string' ? req.query.regionId : undefined;
  const rows = await prisma.expedition.findMany({
    where: {
      status: 'PUBLISHED',
      ...(regionId ? { regionId } : {}),
    },
    orderBy: { sortOrder: 'asc' },
  });
  res.json(rows.map(mapExpeditionToDto));
});

publicRouter.get('/expeditions/:slug', optionalOperatorOrDev, async (req: AuthenticatedRequest, res) => {
  const row = await prisma.expedition.findFirst({
    where: {
      slug: String(req.params.slug),
      ...(req.canViewDrafts ? {} : { status: 'PUBLISHED' }),
    },
  });
  if (!row) {
    res.status(404).json({ error: 'Expedition not found' });
    return;
  }
  res.json(mapExpeditionToDto(row));
});

publicRouter.post(
  '/inquiries',
  submissionLimiter,
  validateBody(createInquirySchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof createInquirySchema>;
    const expedition = await prisma.expedition.findUnique({
      where: { slug: body.expeditionSlug },
    });

    if (!expedition) {
      res.status(404).json({ error: 'Expedition not found' });
      return;
    }

    const departures = Array.isArray(expedition.departures2027)
      ? (expedition.departures2027 as Array<{ id?: string; startDate?: string }>)
      : [];
    const matchedDeparture = departures.find((d) => d.id === body.departureId);
    const departureDate = body.departureDate || matchedDeparture?.startDate || 'Flexible';

    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceCode = `HK-2027-${suffix}`;

    const selectedAddOns =
      body.selectedAddOns ??
      body.addOns ??
      (body.privateJapaneseGuide ? ['japanese_guide'] : []);

    const created = await prisma.bookingInquiry.create({
      data: {
        referenceCode,
        expeditionId: expedition.id,
        expeditionSlug: expedition.slug,
        departureId: body.departureId,
        departureDate,
        groupSize: body.groupSize,
        discountPercent: body.discountPercent ?? body.discountPct ?? 0,
        selectedAddOns,
        currency: body.currency,
        totalAmount: body.totalAmount ?? body.estimatedTotal ?? 0,
        guestName: body.guestName || 'Guest Inquiry',
        guestEmail: body.guestEmail || 'pending@himalayakeshiki.com',
        guestPhone: body.guestPhone || '',
        notes: body.notes ?? body.guestNotes ?? null,
        status: 'PENDING',
      },
      include: { expedition: { select: { titleEn: true } } },
    });

    void sendBookingConfirmationEmail({
      guestEmail: created.guestEmail,
      guestName: created.guestName,
      referenceCode: created.referenceCode,
      expeditionTitle: created.expedition?.titleEn ?? expedition.titleEn,
      departureDate: created.departureDate,
      groupSize: created.groupSize,
      currency: created.currency,
      totalAmount: created.totalAmount,
    });
    void sendDispatchNewInquiryEmail({
      referenceCode: created.referenceCode,
      expeditionTitle: created.expedition?.titleEn ?? expedition.titleEn,
      guestName: created.guestName,
      guestEmail: created.guestEmail,
      departureDate: created.departureDate,
      groupSize: created.groupSize,
    });

    res.status(201).json({
      referenceId: created.referenceCode,
      receivedAt: created.createdAt.toISOString(),
      inquiry: mapInquiryToRecord(created),
    });
  },
);

publicRouter.get('/reviews', validateQuery(reviewQuerySchema), async (req, res) => {
  const regionId = typeof req.query.regionId === 'string' ? req.query.regionId : undefined;
  const expeditionSlug =
    typeof req.query.expeditionSlug === 'string' ? req.query.expeditionSlug : undefined;

  const [reviews, expeditions] = await Promise.all([
    prisma.trekkerReview.findMany({
      where: {
        status: 'APPROVED',
        ...(regionId ? { regionId } : {}),
        ...(expeditionSlug ? { expeditionSlug } : {}),
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.expedition.findMany(),
  ]);

  const expMap = new Map(expeditions.map((e) => [e.slug, e]));
  res.json(reviews.map((r) => mapReviewToStory(r, expMap)));
});

publicRouter.post(
  '/reviews',
  submissionLimiter,
  validateBody(createReviewSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof createReviewSchema>;
    const expedition = await prisma.expedition.findUnique({
      where: { slug: body.expeditionSlug },
    });

    if (!expedition) {
      res.status(404).json({ error: 'Expedition not found' });
      return;
    }

    const created = await prisma.trekkerReview.create({
      data: {
        expeditionSlug: expedition.slug,
        regionId: expedition.regionId,
        authorName: body.authorName,
        origin: body.origin,
        dateLabel: body.dateLabel,
        rating: body.rating,
        quote: body.quote,
        status: 'PENDING',
      },
    });

    void sendReviewModerationAlertEmail({
      expeditionSlug: expedition.slug,
      authorName: created.authorName,
      rating: created.rating,
      quote: created.quote,
    });

    const expMap = new Map([[expedition.slug, expedition]]);
    res.status(201).json(mapReviewToStory(created, expMap));
  },
);

publicRouter.post(
  '/newsletter',
  submissionLimiter,
  validateBody(newsletterSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof newsletterSchema>;
    const cleanEmail = body.email.toLowerCase();

    const record = await prisma.newsletterSubscriber.upsert({
      where: { email: cleanEmail },
      update: { locale: body.locale },
      create: { email: cleanEmail, locale: body.locale },
    });

    void sendNewsletterWelcomeEmail(record.email);

    res.status(201).json({
      id: record.id,
      email: record.email,
      locale: record.locale,
      subscribedAt: record.createdAt.toISOString(),
    });
  },
);

publicRouter.get('/categories', async (_req, res) => {
  let rows = await prisma.catalogCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  if (rows.length === 0) {
    await seedCatalogCategories();
    rows = await prisma.catalogCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }
  res.json(rows);
});

publicRouter.get('/settings', async (_req, res) => {
  const settings = await prisma.siteSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default', defaultLocale: 'ja', defaultCurrency: 'JPY' },
  });
  res.json({
    defaultLocale: settings.defaultLocale === 'en' ? 'en' : 'ja',
    defaultCurrency: settings.defaultCurrency === 'USD' ? 'USD' : 'JPY',
  });
});

publicRouter.get('/site-content', async (_req, res) => {
  const [sectionRows, journalPosts, faqs, settings] = await Promise.all([
    prisma.siteSection.findMany(),
    prisma.journalPost.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.homeFaq.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default', defaultLocale: 'ja', defaultCurrency: 'JPY' },
    }),
  ]);

  const sections: Record<string, Record<string, unknown>> = {};
  for (const row of sectionRows) {
    sections[row.key] = (row.data as Record<string, unknown>) ?? {};
  }

  res.json({
    sections,
    journalPosts,
    faqs,
    settings: {
      defaultLocale: settings.defaultLocale === 'en' ? 'en' : 'ja',
      defaultCurrency: settings.defaultCurrency === 'USD' ? 'USD' : 'JPY',
    },
  });
});

let cachedUsdToJpy: { rate: number; updatedAt: string; expiresAt: number } | null = null;

publicRouter.get('/exchange-rate', async (_req, res) => {
  const now = Date.now();
  if (cachedUsdToJpy && now < cachedUsdToJpy.expiresAt) {
    res.json({
      base: 'USD',
      target: 'JPY',
      rate: cachedUsdToJpy.rate,
      updatedAt: cachedUsdToJpy.updatedAt,
      source: 'cache',
    });
    return;
  }

  const fetchWithTimeout = async (url: string): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      return await fetch(url, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  let liveRate: number | null = null;
  try {
    const resp = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD');
    if (resp.ok) {
      const json = (await resp.json()) as { rates?: { JPY?: number } };
      const jpy = Number(json?.rates?.JPY);
      if (Number.isFinite(jpy) && jpy > 50 && jpy < 500) {
        liveRate = jpy;
      }
    }
  } catch {
    // try secondary provider
  }

  if (liveRate === null) {
    try {
      const resp = await fetchWithTimeout('https://api.frankfurter.app/latest?from=USD&to=JPY');
      if (resp.ok) {
        const json = (await resp.json()) as { rates?: { JPY?: number } };
        const jpy = Number(json?.rates?.JPY);
        if (Number.isFinite(jpy) && jpy > 50 && jpy < 500) {
          liveRate = jpy;
        }
      }
    } catch {
      // ignore and fall back
    }
  }

  if (liveRate !== null) {
    const updatedAt = new Date().toISOString();
    cachedUsdToJpy = {
      rate: liveRate,
      updatedAt,
      expiresAt: now + 60 * 60 * 1000, // 1 hour cache
    };
    res.json({
      base: 'USD',
      target: 'JPY',
      rate: liveRate,
      updatedAt,
      source: 'live',
    });
    return;
  }

  res.json({
    base: 'USD',
    target: 'JPY',
    rate: cachedUsdToJpy?.rate ?? 154,
    updatedAt: cachedUsdToJpy?.updatedAt ?? new Date().toISOString(),
    source: 'fallback',
  });
});
