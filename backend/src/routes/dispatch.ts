import type { InquiryStatus, ReviewStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  sendBookingStatusUpdateEmail,
  sendOperatorPasswordResetEmail,
} from '../lib/emailService';
import { upsertExpeditionFromDto } from '../lib/expeditionUpsert';
import { mapExpeditionToDto, mapInquiryToRecord, mapReviewToStory } from '../lib/mappers';
import type { ParsedExpeditionDto } from '../lib/pdfExpeditionParser';
import { prisma } from '../lib/prisma';
import {
  type AuthenticatedRequest,
  BCRYPT_COST,
  requireAdmin,
  requireAuth,
  signOperatorToken,
} from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes.' },
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(160),
  password: z.string().min(1).max(200),
});

const updateCredentialsSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  username: z.string().trim().min(3).max(60).optional(),
  email: z.string().trim().email().max(160).optional(),
  newPassword: z.string().min(8).max(200).optional(),
});

const createStaffSchema = z.object({
  username: z.string().trim().min(3).max(60),
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(200),
  role: z.enum(['ADMIN', 'STAFF']).default('STAFF'),
});

const updateStaffSchema = z.object({
  role: z.enum(['ADMIN', 'STAFF']).optional(),
  isActive: z.boolean().optional(),
  displayName: z.string().trim().min(1).max(100).optional(),
});

const updateInquirySchema = z.object({
  status: z.enum(['Pending', 'Flight Held', 'Confirmed', 'Cancelled', 'PENDING', 'FLIGHT_HELD', 'CONFIRMED', 'CANCELLED']),
  notes: z.string().max(2000).optional(),
});

const updateReviewSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  quote: z.string().trim().min(5).max(2000).optional(),
});

const updateExpeditionSchema = z.object({
  soloPriceUsd: z.number().int().positive().optional(),
  soloPriceJpy: z.number().int().positive().optional(),
  departureId: z.string().min(1).optional(),
  spotsLeft: z.number().int().min(0).max(50).optional(),
  departures2027: z.array(z.record(z.unknown())).optional(),
  groupTiers: z.array(z.record(z.unknown())).optional(),
  guide: z.record(z.unknown()).optional(),
});

const INQUIRY_STATUS_FROM_UI: Record<string, InquiryStatus> = {
  Pending: 'PENDING',
  'Flight Held': 'FLIGHT_HELD',
  Confirmed: 'CONFIRMED',
  Cancelled: 'CANCELLED',
  PENDING: 'PENDING',
  FLIGHT_HELD: 'FLIGHT_HELD',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
};

const fullExpeditionUpsertSchema = z.object({
  slug: z.string().min(2).max(120),
  regionId: z.string().min(2).max(60),
  category: z.string().min(2).max(60).default('trekking'),
  navGroup: z.string().min(2).max(80).default('Trekking in Nepal'),
  categoryLabelEn: z.string().min(1).max(120).optional().default('Himalayan Expedition'),
  categoryLabelJa: z.string().min(1).max(120).optional().default('ヒマラヤ遠征'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
  grade: z.string().min(1).max(20).default('II'),
  maxAltitudeM: z.number().int().nonnegative(),
  durationDays: z.number().int().positive(),
  basePriceUsd: z.number().int().positive(),
  basePriceJpy: z.number().int().positive().optional(),
  coordinates: z.string().optional().default('27°42\'54"N 85°18\'44"E'),
  lat: z.number().optional().default(27.715),
  lng: z.number().optional().default(85.3122),
  heroImage: z.string().default(''),
  gallery: z.array(z.string()).default([]),
  titleEn: z.string().min(1).max(200),
  titleJa: z.string().min(1).max(200).optional(),
  subtitleEn: z.string().min(1).max(500),
  subtitleJa: z.string().min(1).max(500).optional(),
  tategakiJa: z.string().optional().default('ヒマラヤ景色・神々の座へ'),
  summaryEn: z.string().min(1),
  summaryJa: z.string().optional(),
  bestSeasonEn: z.string().optional().default('Mar–May, Oct–Nov'),
  bestSeasonJa: z.string().optional(),
  kigoEn: z.string().optional().default('Spring & Autumn'),
  kigoJa: z.string().optional(),
  atAGlance: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  highlights: z.array(z.unknown()).default([]),
  editorialSections: z.array(z.object({ heading: z.string(), body: z.string() })).default([]),
  elevationProfile: z.array(z.unknown()).default([]),
  itinerary: z.array(z.unknown()).default([]),
  inclusions: z.array(z.unknown()).default([]),
  exclusions: z.array(z.unknown()).default([]),
  packingList: z.array(z.unknown()).default([]),
  packingChecklist: z.array(z.object({ category: z.string(), items: z.string(), detail: z.string().optional() })).default([]),
  packingIntro: z.string().optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  faqs: z.array(z.unknown()).default([]),
  guide: z.record(z.unknown()).default({}),
  departures2027: z.array(z.unknown()).default([]),
  groupTiers: z.array(z.unknown()).default([]),
  addOns: z.array(z.unknown()).default([]),
});

export const dispatchRouter = Router();

dispatchRouter.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) => {
  const { identifier, password } = req.body as z.infer<typeof loginSchema>;
  const cleanId = identifier.toLowerCase();

  const user = await prisma.operatorUser.findFirst({
    where: {
      OR: [
        { username: { equals: cleanId, mode: 'insensitive' } },
        { email: { equals: cleanId, mode: 'insensitive' } },
      ],
    },
  });

  if (!user || !user.isActive) {
    res.status(401).json({ error: 'Invalid operator credentials.' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid operator credentials.' });
    return;
  }

  await prisma.operatorUser.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const token = signOperatorToken({
    sub: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
  });

  res.json({
    token,
    accountId: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    issuedAt: new Date().toISOString(),
  });
});

dispatchRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ authenticated: true, operator: req.operator });
});

const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1).max(160),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(16).max(200),
  newPassword: z.string().min(8).max(200),
});

dispatchRouter.post(
  '/forgot-password',
  loginLimiter,
  validateBody(forgotPasswordSchema),
  async (req, res) => {
    const { identifier } = req.body as z.infer<typeof forgotPasswordSchema>;
    const normalized = identifier.toLowerCase();
    const user = await prisma.operatorUser.findFirst({
      where: {
        isActive: true,
        OR: [{ username: normalized }, { email: normalized }],
      },
    });

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await prisma.operatorUser.update({
        where: { id: user.id },
        data: {
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: expiresAt,
        },
      });

      const primaryFrontend =
        (process.env.FRONTEND_URL ?? 'http://localhost:5173').split(',')[0]?.trim() ||
        'http://localhost:5173';
      const resetUrl = `${primaryFrontend}/thamel-dispatch?resetToken=${rawToken}`;
      void sendOperatorPasswordResetEmail({
        email: user.email,
        username: user.username,
        resetUrl,
      });
    }

    res.json({
      message:
        'If an active operator account matches that identifier, a password reset link has been dispatched.',
    });
  },
);

dispatchRouter.post(
  '/reset-password',
  loginLimiter,
  validateBody(resetPasswordSchema),
  async (req, res) => {
    const { token, newPassword } = req.body as z.infer<typeof resetPasswordSchema>;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.operatorUser.findFirst({
      where: {
        isActive: true,
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      res.status(400).json({ error: 'Invalid or expired password reset token.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    await prisma.operatorUser.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
      },
    });

    res.json({ updated: true, username: user.username });
  },
);

dispatchRouter.patch(
  '/me/credentials',
  requireAuth,
  validateBody(updateCredentialsSchema),
  async (req: AuthenticatedRequest, res) => {
    if (!req.operator) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const body = req.body as z.infer<typeof updateCredentialsSchema>;
    const current = await prisma.operatorUser.findUnique({
      where: { id: req.operator.id },
    });

    if (!current) {
      res.status(404).json({ error: 'Operator not found' });
      return;
    }

    const passwordMatches = await bcrypt.compare(body.currentPassword, current.passwordHash);
    if (!passwordMatches) {
      res.status(403).json({ error: 'Current password is incorrect.' });
      return;
    }

    const passwordHash = body.newPassword
      ? await bcrypt.hash(body.newPassword, BCRYPT_COST)
      : current.passwordHash;

    const updated = await prisma.operatorUser.update({
      where: { id: current.id },
      data: {
        username: body.username ?? current.username,
        email: body.email?.toLowerCase() ?? current.email,
        passwordHash,
      },
    });

    const token = signOperatorToken({
      sub: updated.id,
      username: updated.username,
      email: updated.email,
      role: updated.role,
    });

    res.json({
      token,
      accountId: updated.id,
      username: updated.username,
      email: updated.email,
      displayName: updated.displayName,
      role: updated.role,
      issuedAt: new Date().toISOString(),
    });
  },
);

dispatchRouter.get('/staff', requireAuth, requireAdmin, async (_req, res) => {
  const users = await prisma.operatorUser.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      username: true,
      email: true,
      displayName: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
  res.json(users);
});

dispatchRouter.post(
  '/staff',
  requireAuth,
  requireAdmin,
  validateBody(createStaffSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof createStaffSchema>;
    const passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);

    const created = await prisma.operatorUser.create({
      data: {
        username: body.username,
        email: body.email.toLowerCase(),
        displayName: body.displayName,
        passwordHash,
        role: body.role,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    res.status(201).json(created);
  },
);

dispatchRouter.patch(
  '/staff/:id',
  requireAuth,
  requireAdmin,
  validateBody(updateStaffSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof updateStaffSchema>;
    const updated = await prisma.operatorUser.update({
      where: { id: req.params.id },
      data: {
        ...(body.role !== undefined ? { role: body.role } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
      },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
      },
    });
    res.json(updated);
  },
);

dispatchRouter.get('/inquiries', requireAuth, async (_req, res) => {
  const rows = await prisma.bookingInquiry.findMany({
    orderBy: { createdAt: 'desc' },
    include: { expedition: { select: { titleEn: true } } },
  });
  res.json(rows.map(mapInquiryToRecord));
});

dispatchRouter.patch(
  '/inquiries/:id',
  requireAuth,
  validateBody(updateInquirySchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof updateInquirySchema>;
    const mappedStatus = INQUIRY_STATUS_FROM_UI[body.status];

    const updated = await prisma.bookingInquiry.update({
      where: { id: req.params.id },
      data: {
        status: mappedStatus,
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
      },
      include: { expedition: { select: { titleEn: true } } },
    });

    if (mappedStatus === 'FLIGHT_HELD' || mappedStatus === 'CONFIRMED') {
      void sendBookingStatusUpdateEmail({
        guestEmail: updated.guestEmail,
        guestName: updated.guestName,
        referenceCode: updated.referenceCode,
        expeditionTitle: updated.expedition?.titleEn ?? updated.expeditionSlug,
        status: mappedStatus,
      });
    }

    res.json(mapInquiryToRecord(updated));
  },
);

dispatchRouter.get('/reviews', requireAuth, async (_req, res) => {
  const [reviews, expeditions] = await Promise.all([
    prisma.trekkerReview.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.expedition.findMany(),
  ]);
  const expMap = new Map(expeditions.map((e) => [e.slug, e]));
  res.json(reviews.map((r) => mapReviewToStory(r, expMap)));
});

dispatchRouter.patch(
  '/reviews/:id',
  requireAuth,
  validateBody(updateReviewSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof updateReviewSchema>;
    const updated = await prisma.trekkerReview.update({
      where: { id: req.params.id },
      data: {
        ...(body.status !== undefined ? { status: body.status as ReviewStatus } : {}),
        ...(body.quote !== undefined ? { quote: body.quote } : {}),
      },
    });
    const exp = await prisma.expedition.findUnique({
      where: { slug: updated.expeditionSlug },
    });
    const expMap = exp ? new Map([[exp.slug, exp]]) : undefined;
    res.json(mapReviewToStory(updated, expMap));
  },
);

dispatchRouter.patch(
  '/expeditions/:slug',
  requireAuth,
  validateBody(updateExpeditionSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof updateExpeditionSchema>;
    const current = await prisma.expedition.findUnique({
      where: { slug: req.params.slug },
    });

    if (!current) {
      res.status(404).json({ error: 'Expedition not found' });
      return;
    }

    let nextGroupTiers = body.groupTiers ?? current.groupTiers;
    if (body.soloPriceUsd && body.soloPriceJpy && Array.isArray(current.groupTiers)) {
      const tiers = current.groupTiers as Array<{
        groupSize: string;
        label: unknown;
        priceUsd: number;
        priceJpy: number;
        discountPct?: number;
      }>;
      nextGroupTiers = tiers.map((tier) => {
        if (tier.groupSize === '1') {
          return { ...tier, priceUsd: body.soloPriceUsd!, priceJpy: body.soloPriceJpy! };
        }
        const factor =
          tier.groupSize === '2' ? 0.92 : tier.groupSize === '4' ? 0.85 : 0.78;
        return {
          ...tier,
          priceUsd: Math.round(body.soloPriceUsd! * factor),
          priceJpy: Math.round((body.soloPriceJpy! * factor) / 1000) * 1000,
        };
      });
    }

    let nextDepartures = body.departures2027 ?? current.departures2027;
    if (
      body.departureId &&
      body.spotsLeft !== undefined &&
      Array.isArray(current.departures2027)
    ) {
      const deps = current.departures2027 as Array<Record<string, unknown>>;
      nextDepartures = deps.map((dep) =>
        dep.id === body.departureId ? { ...dep, spotsLeft: body.spotsLeft } : dep,
      );
    }

    const nextGuide = body.guide
      ? { ...(current.guide as Record<string, unknown>), ...body.guide }
      : current.guide;

    const updated = await prisma.expedition.update({
      where: { slug: req.params.slug },
      data: {
        ...(body.soloPriceUsd !== undefined ? { basePriceUsd: body.soloPriceUsd } : {}),
        ...(body.soloPriceJpy !== undefined ? { basePriceJpy: body.soloPriceJpy } : {}),
        groupTiers: nextGroupTiers as object,
        departures2027: nextDepartures as object,
        guide: nextGuide as object,
      },
    });

    res.json(mapExpeditionToDto(updated));
  },
);

dispatchRouter.get('/expeditions', requireAuth, async (_req, res) => {
  const rows = await prisma.expedition.findMany({
    orderBy: { sortOrder: 'asc' },
  });
  res.json(rows.map(mapExpeditionToDto));
});

dispatchRouter.post(
  '/expeditions',
  requireAuth,
  validateBody(fullExpeditionUpsertSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof fullExpeditionUpsertSchema>;
    const basePriceJpy =
      body.basePriceJpy ?? Math.round((body.basePriceUsd * 152) / 1000) * 1000;

    const groupTiers =
      body.groupTiers.length > 0
        ? body.groupTiers
        : [
            {
              groupSize: '1',
              label: { ja: '1名様 (個人)', en: '1 Trekker (Solo)' },
              priceUsd: body.basePriceUsd,
              priceJpy: basePriceJpy,
            },
            {
              groupSize: '2',
              label: { ja: '2–3名様', en: '2–3 Trekkers' },
              priceUsd: Math.round(body.basePriceUsd * 0.92),
              priceJpy: Math.round((basePriceJpy * 0.92) / 1000) * 1000,
              discountPct: 8,
            },
            {
              groupSize: '4',
              label: { ja: '4–7名様', en: '4–7 Trekkers' },
              priceUsd: Math.round(body.basePriceUsd * 0.85),
              priceJpy: Math.round((basePriceJpy * 0.85) / 1000) * 1000,
              discountPct: 15,
            },
            {
              groupSize: '8+',
              label: { ja: '8名様以上', en: '8+ Group' },
              priceUsd: Math.round(body.basePriceUsd * 0.78),
              priceJpy: Math.round((basePriceJpy * 0.78) / 1000) * 1000,
              discountPct: 22,
            },
          ];

    const dto: ParsedExpeditionDto = {
      ...(body as unknown as ParsedExpeditionDto),
      basePriceJpy,
      titleJa: body.titleJa ?? body.titleEn,
      subtitleJa: body.subtitleJa ?? body.subtitleEn,
      summaryJa: body.summaryJa ?? body.summaryEn,
      bestSeasonJa: body.bestSeasonJa ?? body.bestSeasonEn,
      kigoJa: body.kigoJa ?? body.kigoEn,
      groupTiers: groupTiers as ParsedExpeditionDto['groupTiers'],
    };

    const saved = await upsertExpeditionFromDto(dto);
    res.status(201).json(mapExpeditionToDto(saved));
  },
);

dispatchRouter.put(
  '/expeditions/:id',
  requireAuth,
  validateBody(fullExpeditionUpsertSchema.partial()),
  async (req, res) => {
    const body = req.body as Partial<z.infer<typeof fullExpeditionUpsertSchema>>;
    const current = await prisma.expedition.findFirst({
      where: { OR: [{ id: req.params.id }, { slug: req.params.id }] },
    });

    if (!current) {
      res.status(404).json({ error: 'Expedition not found' });
      return;
    }

    const nextUsd = body.basePriceUsd ?? current.basePriceUsd;
    const nextJpy =
      body.basePriceJpy ??
      (body.basePriceUsd
        ? Math.round((body.basePriceUsd * 152) / 1000) * 1000
        : current.basePriceJpy);

    let nextGroupTiers = body.groupTiers ?? current.groupTiers;
    if (body.basePriceUsd && !body.groupTiers && Array.isArray(current.groupTiers)) {
      const tiers = current.groupTiers as Array<Record<string, unknown>>;
      nextGroupTiers = tiers.map((tier) => {
        const gs = String(tier.groupSize ?? '1');
        const factor = gs === '1' ? 1 : gs === '2' ? 0.92 : gs === '4' ? 0.85 : 0.78;
        return {
          ...tier,
          priceUsd: Math.round(nextUsd * factor),
          priceJpy: Math.round((nextJpy * factor) / 1000) * 1000,
        };
      });
    }

    const updated = await prisma.expedition.update({
      where: { id: current.id },
      data: {
        ...(body.slug !== undefined ? { slug: body.slug } : {}),
        ...(body.regionId !== undefined ? { regionId: body.regionId } : {}),
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.navGroup !== undefined ? { navGroup: body.navGroup } : {}),
        ...(body.categoryLabelEn !== undefined ? { categoryLabelEn: body.categoryLabelEn } : {}),
        ...(body.categoryLabelJa !== undefined ? { categoryLabelJa: body.categoryLabelJa } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.grade !== undefined ? { grade: body.grade } : {}),
        ...(body.maxAltitudeM !== undefined ? { maxAltitudeM: body.maxAltitudeM } : {}),
        ...(body.durationDays !== undefined ? { durationDays: body.durationDays } : {}),
        basePriceUsd: nextUsd,
        basePriceJpy: nextJpy,
        ...(body.heroImage !== undefined ? { heroImage: body.heroImage } : {}),
        ...(body.gallery !== undefined ? { gallery: body.gallery as object } : {}),
        ...(body.titleEn !== undefined ? { titleEn: body.titleEn } : {}),
        ...(body.titleJa !== undefined ? { titleJa: body.titleJa } : {}),
        ...(body.subtitleEn !== undefined ? { subtitleEn: body.subtitleEn } : {}),
        ...(body.subtitleJa !== undefined ? { subtitleJa: body.subtitleJa } : {}),
        ...(body.summaryEn !== undefined ? { summaryEn: body.summaryEn } : {}),
        ...(body.summaryJa !== undefined ? { summaryJa: body.summaryJa } : {}),
        ...(body.atAGlance !== undefined ? { atAGlance: body.atAGlance as object } : {}),
        ...(body.highlights !== undefined ? { highlights: body.highlights as object } : {}),
        ...(body.editorialSections !== undefined
          ? { editorialSections: body.editorialSections as object }
          : {}),
        ...(body.itinerary !== undefined ? { itinerary: body.itinerary as object } : {}),
        ...(body.inclusions !== undefined ? { inclusions: body.inclusions as object } : {}),
        ...(body.exclusions !== undefined ? { exclusions: body.exclusions as object } : {}),
        ...(body.packingList !== undefined ? { packingList: body.packingList as object } : {}),
        ...(body.packingChecklist !== undefined
          ? {
              packingChecklist: (body.packingIntro
                ? [{ category: '__INTRO__', items: body.packingIntro }, ...body.packingChecklist]
                : body.packingChecklist) as object,
            }
          : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        ...(body.faqs !== undefined ? { faqs: body.faqs as object } : {}),
        ...(body.departures2027 !== undefined
          ? { departures2027: body.departures2027 as object }
          : {}),
        groupTiers: nextGroupTiers as object,
      },
    });

    res.json(mapExpeditionToDto(updated));
  },
);

dispatchRouter.post('/expeditions/:id/duplicate', requireAuth, async (req, res) => {
  const source = await prisma.expedition.findUnique({
    where: { id: req.params.id },
  });
  if (!source) {
    res.status(404).json({ error: 'Expedition not found' });
    return;
  }

  let candidateSlug = `${source.slug}-copy`;
  let suffix = 2;
  while (await prisma.expedition.findUnique({ where: { slug: candidateSlug } })) {
    candidateSlug = `${source.slug}-copy-${suffix}`;
    suffix += 1;
  }

  const cloned = await prisma.expedition.create({
    data: {
      slug: candidateSlug,
      regionId: source.regionId,
      category: source.category,
      navGroup: source.navGroup,
      categoryLabelEn: source.categoryLabelEn,
      categoryLabelJa: source.categoryLabelJa,
      grade: source.grade,
      maxAltitudeM: source.maxAltitudeM,
      durationDays: source.durationDays,
      basePriceUsd: source.basePriceUsd,
      basePriceJpy: source.basePriceJpy,
      coordinates: source.coordinates,
      lat: source.lat,
      lng: source.lng,
      heroImage: source.heroImage,
      gallery: source.gallery as object,
      titleJa: `${source.titleJa} (コピー)`,
      titleEn: `${source.titleEn} (Copy)`,
      subtitleJa: source.subtitleJa,
      subtitleEn: source.subtitleEn,
      tategakiJa: source.tategakiJa,
      summaryJa: source.summaryJa,
      summaryEn: source.summaryEn,
      bestSeasonJa: source.bestSeasonJa,
      bestSeasonEn: source.bestSeasonEn,
      kigoJa: source.kigoJa,
      kigoEn: source.kigoEn,
      atAGlance: source.atAGlance as object,
      highlights: source.highlights as object,
      editorialSections: source.editorialSections as object,
      elevationProfile: source.elevationProfile as object,
      itinerary: source.itinerary as object,
      inclusions: source.inclusions as object,
      exclusions: source.exclusions as object,
      packingList: source.packingList as object,
      packingChecklist: source.packingChecklist as object,
      guide: source.guide as object,
      departures2027: source.departures2027 as object,
      faqs: source.faqs as object,
      groupTiers: source.groupTiers as object,
      addOns: source.addOns as object,
      isFeatured: false,
      sortOrder: source.sortOrder + 1,
      status: 'DRAFT',
    },
  });

  res.status(201).json(mapExpeditionToDto(cloned));
});

dispatchRouter.delete('/expeditions/:id', requireAuth, async (req, res) => {
  await prisma.expedition.delete({ where: { id: req.params.id } });
  res.json({ deleted: true, id: req.params.id });
});

dispatchRouter.delete('/reviews/:id', requireAuth, async (req, res) => {
  await prisma.trekkerReview.delete({ where: { id: req.params.id } });
  res.json({ deleted: true, id: req.params.id });
});

// ============================================================
// Site Sections, Himalayan Journal (Blogs) & Home FAQs CMS
// ============================================================

const siteSectionUpdateSchema = z.object({
  key: z.string().min(1).max(60),
  label: z.string().min(1).max(160).optional(),
  data: z.record(z.unknown()),
});

dispatchRouter.get('/site-sections', requireAuth, async (_req, res) => {
  const rows = await prisma.siteSection.findMany({ orderBy: { key: 'asc' } });
  res.json(rows);
});

dispatchRouter.put(
  '/site-sections',
  requireAuth,
  validateBody(siteSectionUpdateSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof siteSectionUpdateSchema>;
    const updated = await prisma.siteSection.upsert({
      where: { key: body.key },
      update: {
        ...(body.label ? { label: body.label } : {}),
        data: body.data as object,
      },
      create: {
        key: body.key,
        label: body.label ?? body.key,
        data: body.data as object,
      },
    });
    res.json(updated);
  },
);

const journalSchema = z.object({
  slug: z.string().trim().min(2).max(120),
  category: z.string().trim().min(1).max(80),
  titleEn: z.string().trim().min(1).max(200),
  titleJa: z.string().trim().min(1).max(200),
  excerptEn: z.string().trim().min(1).max(600),
  excerptJa: z.string().trim().min(1).max(600),
  bodyEn: z.string().trim().min(1),
  bodyJa: z.string().trim().min(1),
  readTime: z.string().trim().min(1).max(40).default('5 MIN READ'),
  heroImage: z.string().trim().min(1),
  relatedExpeditionSlug: z.string().trim().nullable().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
  sortOrder: z.number().int().default(0),
});

dispatchRouter.get('/journal', requireAuth, async (_req, res) => {
  const rows = await prisma.journalPost.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json(rows);
});

dispatchRouter.post(
  '/journal',
  requireAuth,
  validateBody(journalSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof journalSchema>;
    const created = await prisma.journalPost.create({
      data: {
        ...body,
        relatedExpeditionSlug: body.relatedExpeditionSlug ?? null,
      },
    });
    res.status(201).json(created);
  },
);

dispatchRouter.put(
  '/journal/:id',
  requireAuth,
  validateBody(journalSchema.partial()),
  async (req, res) => {
    const body = req.body as Partial<z.infer<typeof journalSchema>>;
    const updated = await prisma.journalPost.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json(updated);
  },
);

dispatchRouter.delete('/journal/:id', requireAuth, async (req, res) => {
  await prisma.journalPost.delete({ where: { id: req.params.id } });
  res.json({ deleted: true, id: req.params.id });
});

const homeFaqSchema = z.object({
  questionEn: z.string().trim().min(1).max(300),
  questionJa: z.string().trim().min(1).max(300),
  answerEn: z.string().trim().min(1),
  answerJa: z.string().trim().min(1),
  sortOrder: z.number().int().default(0),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
});

dispatchRouter.get('/faqs', requireAuth, async (_req, res) => {
  const rows = await prisma.homeFaq.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json(rows);
});

dispatchRouter.post(
  '/faqs',
  requireAuth,
  validateBody(homeFaqSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof homeFaqSchema>;
    const created = await prisma.homeFaq.create({ data: body });
    res.status(201).json(created);
  },
);

dispatchRouter.put(
  '/faqs/:id',
  requireAuth,
  validateBody(homeFaqSchema.partial()),
  async (req, res) => {
    const body = req.body as Partial<z.infer<typeof homeFaqSchema>>;
    const updated = await prisma.homeFaq.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json(updated);
  },
);

dispatchRouter.delete('/faqs/:id', requireAuth, async (req, res) => {
  await prisma.homeFaq.delete({ where: { id: req.params.id } });
  res.json({ deleted: true, id: req.params.id });
});

dispatchRouter.get('/email-logs', requireAuth, async (_req, res) => {
  const logs = await prisma.emailNotificationLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json(logs);
});

const siteSettingsSchema = z.object({
  defaultLocale: z.enum(['ja', 'en']),
  defaultCurrency: z.enum(['JPY', 'USD']),
});

dispatchRouter.get('/settings', requireAuth, async (_req, res) => {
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

dispatchRouter.put(
  '/settings',
  requireAuth,
  validateBody(siteSettingsSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof siteSettingsSchema>;
    const updated = await prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: {
        defaultLocale: body.defaultLocale,
        defaultCurrency: body.defaultCurrency,
      },
      create: {
        id: 'default',
        defaultLocale: body.defaultLocale,
        defaultCurrency: body.defaultCurrency,
      },
    });
    res.json({
      defaultLocale: updated.defaultLocale,
      defaultCurrency: updated.defaultCurrency,
    });
  },
);

// ============================================================
// Dynamic Catalog Categories & Massifs CRUD
// ============================================================

const catalogCategorySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only'),
  groupType: z.enum(['trekking-massif', 'activity-category']).default('trekking-massif'),
  nameEn: z.string().trim().min(1).max(120),
  nameJa: z.string().trim().min(1).max(120),
  subtitleEn: z.string().trim().max(160).optional().default(''),
  subtitleJa: z.string().trim().max(160).optional().default(''),
  descriptionEn: z.string().trim().max(400).optional().default(''),
  heroImage: z.string().trim().max(600).optional().default(''),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

dispatchRouter.get('/categories', requireAuth, async (_req, res) => {
  const rows = await prisma.catalogCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  res.json(rows);
});

dispatchRouter.post(
  '/categories',
  requireAuth,
  validateBody(catalogCategorySchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof catalogCategorySchema>;
    const created = await prisma.catalogCategory.create({ data: body });
    res.status(201).json(created);
  },
);

dispatchRouter.put(
  '/categories/:id',
  requireAuth,
  validateBody(catalogCategorySchema.partial()),
  async (req, res) => {
    const body = req.body as Partial<z.infer<typeof catalogCategorySchema>>;
    const existing = await prisma.catalogCategory.findUnique({
      where: { id: String(req.params.id) },
    });
    if (!existing) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }

    const updated = await prisma.catalogCategory.update({
      where: { id: existing.id },
      data: body,
    });

    // If slug changed, keep linked expeditions synchronized
    if (body.slug && body.slug !== existing.slug) {
      await prisma.expedition.updateMany({
        where: { regionId: existing.slug },
        data: { regionId: body.slug },
      });
      await prisma.expedition.updateMany({
        where: { category: existing.slug },
        data: { category: body.slug },
      });
    }

    res.json(updated);
  },
);

dispatchRouter.delete('/categories/:id', requireAuth, async (req, res) => {
  const existing = await prisma.catalogCategory.findUnique({
    where: { id: String(req.params.id) },
  });
  if (!existing) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  const reassignToSlug =
    typeof req.query.reassignToSlug === 'string' && req.query.reassignToSlug.trim()
      ? req.query.reassignToSlug.trim()
      : undefined;

  const linkedCount = await prisma.expedition.count({
    where: {
      OR: [{ regionId: existing.slug }, { category: existing.slug }],
    },
  });

  if (linkedCount > 0 && !reassignToSlug) {
    res.status(409).json({
      error: `Cannot delete "${existing.nameEn}" because ${linkedCount} expedition(s) are linked to it. Choose a category to reassign them first.`,
      linkedCount,
    });
    return;
  }

  if (linkedCount > 0 && reassignToSlug) {
    const target = await prisma.catalogCategory.findUnique({
      where: { slug: reassignToSlug },
    });
    if (!target) {
      res.status(400).json({ error: 'Reassignment target category not found' });
      return;
    }
    await prisma.expedition.updateMany({
      where: { regionId: existing.slug },
      data: {
        regionId: target.slug,
        ...(target.groupType === 'activity-category'
          ? { category: target.slug, navGroup: target.nameEn }
          : { category: 'trekking', navGroup: 'Trekking in Nepal' }),
      },
    });
    await prisma.expedition.updateMany({
      where: { category: existing.slug },
      data: {
        category: target.slug,
        navGroup:
          target.groupType === 'activity-category' ? target.nameEn : 'Trekking in Nepal',
      },
    });
  }

  await prisma.catalogCategory.delete({ where: { id: existing.id } });
  res.json({ deleted: true, id: existing.id, reassigned: linkedCount });
});

dispatchRouter.get('/export-backup', requireAuth, async (_req, res) => {
  const [expeditions, siteSections, journalPosts, faqs] = await Promise.all([
    prisma.expedition.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.siteSection.findMany({ orderBy: { key: 'asc' } }),
    prisma.journalPost.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.homeFaq.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    version: '1.0',
    counts: {
      expeditions: expeditions.length,
      siteSections: siteSections.length,
      journalPosts: journalPosts.length,
      faqs: faqs.length,
    },
    expeditions: expeditions.map(mapExpeditionToDto),
    siteSections,
    journalPosts,
    faqs,
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="himalaya-keshiki-backup.json"');
  res.send(JSON.stringify(payload, null, 2));
});
