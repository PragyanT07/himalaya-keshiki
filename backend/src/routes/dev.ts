import bcrypt from 'bcryptjs';
import { type RequestHandler, Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { upsertExpeditionFromDto } from '../lib/expeditionUpsert';
import { mapExpeditionToDto } from '../lib/mappers';
import {
  type ParsedExpeditionDto,
  type SiteContentDraft,
  validateAndParsePdf,
} from '../lib/pdfExpeditionParser';
import { prisma } from '../lib/prisma';
import { type AuthenticatedRequest, requireDevAuth, signDevToken } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const devLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many Dev Studio login attempts.' },
});

const devUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 60 },
});

const devLoginSchema = z.object({
  id: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(200),
});

const commitSchema = z.object({
  expeditions: z.array(z.record(z.unknown())).default([]),
  siteContents: z
    .array(
      z.object({
        targetType: z.enum(['SiteSection', 'JournalPost', 'HomeFaq']),
        keyOrSlug: z.string().min(1),
        title: z.string().min(1),
        summary: z.string().default(''),
        rawText: z.string().min(1),
      }),
    )
    .default([]),
});

export const devRouter = Router();

devRouter.get('/me', requireDevAuth, (req: AuthenticatedRequest, res) => {
  res.json({ authenticated: true, devId: req.devId ?? 'Tool' });
});

devRouter.post('/login', devLoginLimiter, validateBody(devLoginSchema), async (req, res) => {
  const { id, password } = req.body as z.infer<typeof devLoginSchema>;
  const expectedId = process.env.DEV_STUDIO_ID?.trim();
  const expectedHash = process.env.DEV_STUDIO_PASSWORD_HASH?.trim();

  if (!expectedId || !expectedHash) {
    res.status(503).json({ error: 'Dev Studio credentials are not configured on server.' });
    return;
  }

  if (id !== expectedId) {
    res.status(401).json({ error: 'Invalid Dev Studio credentials.' });
    return;
  }

  const valid = await bcrypt.compare(password, expectedHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid Dev Studio credentials.' });
    return;
  }

  const token = signDevToken(expectedId);
  res.json({
    token,
    devId: expectedId,
    issuedAt: new Date().toISOString(),
  });
});

devRouter.post('/bulk-import', requireDevAuth, (req, res) => {
  devUpload.array('files', 60)(req, res, async (uploadErr) => {
    if (uploadErr) {
      console.error('[DevBulkImport] Multer error:', uploadErr);
      if (uploadErr instanceof multer.MulterError) {
        const status = uploadErr.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        res.status(status).json({
          error:
            uploadErr.code === 'LIMIT_FILE_SIZE'
              ? 'One or more PDFs exceed the 25 MB per-file limit.'
              : uploadErr.code === 'LIMIT_FILE_COUNT'
                ? 'Maximum 60 PDFs per batch.'
                : `Upload error: ${uploadErr.message}`,
        });
        return;
      }
      res.status(400).json({ error: uploadErr.message || 'Multipart upload failed.' });
      return;
    }

    try {
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please upload at least one PDF file under field "files".' });
        return;
      }

      const targetCategorySlug =
        typeof req.body?.targetCategorySlug === 'string' && req.body.targetCategorySlug.trim()
          ? req.body.targetCategorySlug.trim()
          : undefined;

      const [existingRows, categories] = await Promise.all([
        prisma.expedition.findMany({ select: { slug: true } }),
        prisma.catalogCategory.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
      ]);
      const existingSlugs = new Set(existingRows.map((r) => r.slug));
      const targetCategory =
        (targetCategorySlug
          ? categories.find((c) => c.slug === targetCategorySlug)
          : undefined) ?? categories[0];

      const parsedAll = await Promise.all(
        files.map(async (file) => {
          try {
            const validated = await validateAndParsePdf(
              file.buffer,
              file.originalname,
              targetCategory
                ? {
                    slug: targetCategory.slug,
                    groupType: targetCategory.groupType,
                    nameEn: targetCategory.nameEn,
                    nameJa: targetCategory.nameJa,
                    heroImage: targetCategory.heroImage,
                  }
                : undefined,
            );
            const slug = validated.expeditionDraft?.slug;
            return {
              ...validated,
              alreadyInDb: Boolean(slug && existingSlugs.has(slug)),
            };
          } catch (err) {
            console.error(`[DevBulkImport] Failed parsing "${file.originalname}":`, err);
            return {
              filename: file.originalname,
              valid: false,
              classification: 'UNRELATED_DOCUMENT' as const,
              errorCode: 'PARSE_ERROR',
              errorMessage:
                err instanceof Error
                  ? `PDF parser error: ${err.message}`
                  : 'Unexpected error parsing PDF.',
              warnings: [],
              alreadyInDb: false,
            };
          }
        }),
      );

      // Deduplicate within the same batch by (slug or titleEn)
      const seenBatchKeys = new Set<string>();
      const results = [];
      let duplicateFilteredCount = 0;

      for (const item of parsedAll) {
        const expSlug =
          'expeditionDraft' in item ? item.expeditionDraft?.slug : undefined;
        const siteKey =
          'siteContentDraft' in item ? item.siteContentDraft?.keyOrSlug : undefined;
        const dedupKey = expSlug
          ? `exp:${expSlug}`
          : siteKey
            ? `site:${siteKey}`
            : `file:${item.filename}`;
        if (seenBatchKeys.has(dedupKey)) {
          duplicateFilteredCount += 1;
          continue;
        }
        seenBatchKeys.add(dedupKey);
        results.push(item);
      }

      res.json({
        total: results.length,
        duplicateFilteredCount,
        validCount: results.filter((r) => r.valid).length,
        rejectedCount: results.filter((r) => !r.valid).length,
        results,
      });
    } catch (err) {
      console.error('[DevBulkImport] Unexpected error:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Bulk PDF import failed unexpectedly.',
      });
    }
  });
});

const handleCommit: RequestHandler = async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof commitSchema>;
    const savedExpeditions: string[] = [];
    const savedSiteItems: string[] = [];

    for (const rawExp of body.expeditions) {
      const saved = await upsertExpeditionFromDto(rawExp as unknown as ParsedExpeditionDto);
      savedExpeditions.push(saved.slug);
    }

    for (const item of body.siteContents as SiteContentDraft[]) {
      if (item.targetType === 'JournalPost') {
        await prisma.journalPost.upsert({
          where: { slug: item.keyOrSlug },
          update: {
            titleEn: item.title,
            titleJa: item.title,
            excerptEn: item.summary || item.rawText.slice(0, 180),
            excerptJa: item.summary || item.rawText.slice(0, 180),
            bodyEn: item.rawText,
            bodyJa: item.rawText,
          },
          create: {
            slug: item.keyOrSlug,
            category: 'FIELD DISPATCH',
            titleEn: item.title,
            titleJa: item.title,
            excerptEn: item.summary || item.rawText.slice(0, 180),
            excerptJa: item.summary || item.rawText.slice(0, 180),
            bodyEn: item.rawText,
            bodyJa: item.rawText,
            heroImage:
              'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&w=1000&q=80',
            status: 'PUBLISHED',
          },
        });
        savedSiteItems.push(`journal:${item.keyOrSlug}`);
      } else if (item.targetType === 'HomeFaq') {
        await prisma.homeFaq.create({
          data: {
            questionEn: item.title,
            questionJa: item.title,
            answerEn: item.rawText,
            answerJa: item.rawText,
            status: 'PUBLISHED',
          },
        });
        savedSiteItems.push(`faq:${item.title}`);
      } else {
        const existing = await prisma.siteSection.findUnique({
          where: { key: item.keyOrSlug },
        });
        const prevData = (existing?.data as Record<string, unknown> | undefined) ?? {};
        await prisma.siteSection.upsert({
          where: { key: item.keyOrSlug },
          update: {
            data: {
              ...prevData,
              titleEn: item.title,
              bodyEn: item.rawText,
            } as object,
          },
          create: {
            key: item.keyOrSlug,
            label: `Site Section (${item.keyOrSlug})`,
            data: {
              titleEn: item.title,
              bodyEn: item.rawText,
            } as object,
          },
        });
        savedSiteItems.push(`section:${item.keyOrSlug}`);
      }
    }

    res.status(201).json({
      savedExpeditions,
      savedSiteItems,
    });
  } catch (err) {
    next(err);
  }
};

devRouter.post('/commit', requireDevAuth, validateBody(commitSchema), handleCommit);
devRouter.post('/bulk-commit', requireDevAuth, validateBody(commitSchema), handleCommit);

devRouter.get('/expeditions', requireDevAuth, async (_req, res) => {
  const rows = await prisma.expedition.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json(rows.map(mapExpeditionToDto));
});

devRouter.delete('/expeditions/:id', requireDevAuth, async (req, res) => {
  await prisma.expedition.delete({ where: { id: String(req.params.id) } });
  res.json({ deleted: true, id: req.params.id });
});
