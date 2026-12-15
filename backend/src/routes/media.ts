import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAnyOperator } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

sharp.cache(false);
sharp.concurrency(1);

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_ROOT, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
    files: 12,
  },
});

const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB
    files: 10,
  },
});

function isValidPdfBuffer(buf: Buffer): boolean {
  return Boolean(buf && buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-');
}

function isValidImageBuffer(buf: Buffer): boolean {
  if (!buf || buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  // AVIF: ....ftypavif or ....ftypavis
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') return true;
  }
  return false;
}

function resolveLocalUploadPath(imageUrl: string): string | null {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return null;
  const rel = imageUrl.slice('/uploads/'.length).replace(/^\/+/, '');
  const resolved = path.resolve(UPLOADS_ROOT, rel);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) return null;
  return resolved;
}

async function isUploadStillReferenced(imageUrl: string): Promise<boolean> {
  if (!imageUrl.startsWith('/uploads/')) return true;
  const [exps, posts, sections] = await Promise.all([
    prisma.expedition.findMany({
      select: { heroImage: true, gallery: true, guide: true },
    }),
    prisma.journalPost.findMany({ select: { heroImage: true } }),
    prisma.siteSection.findMany({ select: { data: true } }),
  ]);

  for (const e of exps) {
    if (e.heroImage === imageUrl) return true;
    if (JSON.stringify(e.gallery ?? []).includes(imageUrl)) return true;
    if (JSON.stringify(e.guide ?? {}).includes(imageUrl)) return true;
  }
  for (const p of posts) {
    if (p.heroImage === imageUrl) return true;
  }
  for (const s of sections) {
    if (JSON.stringify(s.data ?? {}).includes(imageUrl)) return true;
  }
  return false;
}

async function unlinkIfUnused(imageUrl?: string | null): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const targetPath = resolveLocalUploadPath(imageUrl);
  if (!targetPath) return;
  const stillUsed = await isUploadStillReferenced(imageUrl);
  if (stillUsed) return;
  try {
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } catch {
    // ignore unlink failure
  }
}

const deleteMediaSchema = z.object({
  imageUrl: z.string().min(1).max(500),
});

const slotPatchSchema = z.object({
  targetType: z.enum([
    'expedition_hero',
    'expedition_gallery',
    'expedition_guide',
    'site_section',
    'journal_post',
    'gallery_archive',
  ]),
  targetId: z.string().min(1).max(160),
  action: z.enum(['set', 'append', 'remove', 'reorder']).default('set'),
  imageUrl: z.string().max(1000).optional(),
  galleryUrls: z.array(z.string().max(1000)).optional(),
  fieldKey: z.string().max(120).optional(),
  captionEn: z.string().max(300).optional(),
  captionJa: z.string().max(300).optional(),
  regionId: z.string().max(60).optional(),
});

export const mediaRouter = Router();

mediaRouter.post('/upload', requireAnyOperator, (req, res) => {
  upload.array('files', 12)(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'Image exceeds 15 MB limit.' });
        return;
      }
      res.status(400).json({ error: err.message || 'Image upload failed.' });
      return;
    }

    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: 'No image files provided.' });
      return;
    }

    const slotKind = String(req.body?.slotKind ?? req.query?.slotKind ?? 'gallery');
    const maxWidth = slotKind === 'card' || slotKind === 'avatar' ? 1600 : 2400;

    const now = new Date();
    const yyyyMm = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const folder = path.join(UPLOADS_ROOT, yyyyMm);
    fs.mkdirSync(folder, { recursive: true });

    const uploaded: Array<{
      url: string;
      width: number;
      height: number;
      bytes: number;
      originalName: string;
    }> = [];

    for (const file of files) {
      if (!isValidImageBuffer(file.buffer)) {
        res.status(400).json({
          error: `File "${file.originalname}" is not a valid JPEG, PNG, WEBP, or AVIF image.`,
        });
        return;
      }

      const filename = `${crypto.randomUUID()}.webp`;
      const outPath = path.join(folder, filename);
      try {
        const info = await sharp(file.buffer)
          .rotate()
          .resize({ width: maxWidth, withoutEnlargement: true })
          .webp({ quality: 92, smartSubsample: false })
          .toFile(outPath);

        uploaded.push({
          url: `/uploads/${yyyyMm}/${filename}`,
          width: info.width,
          height: info.height,
          bytes: info.size,
          originalName: file.originalname,
        });
      } catch {
        res.status(400).json({
          error: `File "${file.originalname}" could not be decoded as a valid image.`,
        });
        return;
      }
    }

    res.status(201).json({
      files: uploaded,
      url: uploaded[0]?.url,
    });
  });
});

mediaRouter.post('/upload-document', requireAnyOperator, (req, res) => {
  docUpload.array('files', 10)(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'Document exceeds 20 MB limit.' });
        return;
      }
      res.status(400).json({ error: err.message || 'Document upload failed.' });
      return;
    }

    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: 'No document files provided.' });
      return;
    }

    const folder = path.join(UPLOADS_ROOT, 'legal-docs');
    fs.mkdirSync(folder, { recursive: true });

    const uploaded: Array<{
      url: string;
      originalName: string;
      mimeType: string;
      bytes: number;
    }> = [];

    for (const file of files) {
      if (isValidPdfBuffer(file.buffer)) {
        const filename = `${crypto.randomUUID()}.pdf`;
        const outPath = path.join(folder, filename);
        fs.writeFileSync(outPath, file.buffer);
        uploaded.push({
          url: `/uploads/legal-docs/${filename}`,
          originalName: file.originalname,
          mimeType: 'application/pdf',
          bytes: file.buffer.length,
        });
      } else if (isValidImageBuffer(file.buffer)) {
        const filename = `${crypto.randomUUID()}.webp`;
        const outPath = path.join(folder, filename);
        try {
          const info = await sharp(file.buffer)
            .rotate()
            .resize({ width: 2400, withoutEnlargement: true })
            .webp({ quality: 88 })
            .toFile(outPath);

          uploaded.push({
            url: `/uploads/legal-docs/${filename}`,
            originalName: file.originalname,
            mimeType: 'image/webp',
            bytes: info.size,
          });
        } catch {
          res.status(400).json({
            error: `File "${file.originalname}" could not be decoded as a valid image.`,
          });
          return;
        }
      } else {
        res.status(400).json({
          error: `File "${file.originalname}" must be a valid PDF or image (JPEG, PNG, WEBP, AVIF).`,
        });
        return;
      }
    }

    res.status(201).json({
      files: uploaded,
      url: uploaded[0]?.url,
    });
  });
});

mediaRouter.delete(
  '/',
  requireAnyOperator,
  validateBody(deleteMediaSchema),
  async (req, res) => {
    const { imageUrl } = req.body as z.infer<typeof deleteMediaSchema>;
    const resolved = resolveLocalUploadPath(imageUrl);
    if (!resolved) {
      res.status(400).json({ error: 'Only local /uploads/ media files can be deleted from disk.' });
      return;
    }
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    res.json({ deleted: true, imageUrl });
  },
);

mediaRouter.patch(
  '/slot',
  requireAnyOperator,
  validateBody(slotPatchSchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof slotPatchSchema>;
    const { targetType, targetId, action, imageUrl, galleryUrls, fieldKey } = body;

    if (targetType === 'expedition_hero') {
      const exp = await prisma.expedition.findFirst({
        where: { OR: [{ slug: targetId }, { id: targetId }] },
      });
      if (!exp) {
        res.status(404).json({ error: 'Expedition not found' });
        return;
      }
      const prevUrl = exp.heroImage;
      const currentGallery = Array.isArray(exp.gallery) ? (exp.gallery as string[]) : [];
      const nextUrl =
        action === 'remove'
          ? currentGallery.find((u) => u !== prevUrl) ?? ''
          : imageUrl ?? prevUrl;
      const updated = await prisma.expedition.update({
        where: { id: exp.id },
        data: { heroImage: nextUrl },
      });
      res.json({ ok: true, heroImage: updated.heroImage });
      if (prevUrl !== nextUrl && prevUrl.startsWith('/uploads/')) {
        void unlinkIfUnused(prevUrl).catch(() => {});
      }
      return;
    }

    if (targetType === 'expedition_gallery') {
      const exp = await prisma.expedition.findFirst({
        where: { OR: [{ slug: targetId }, { id: targetId }] },
      });
      if (!exp) {
        res.status(404).json({ error: 'Expedition not found' });
        return;
      }
      const currentGallery = Array.isArray(exp.gallery) ? (exp.gallery as string[]) : [];
      let nextGallery = [...currentGallery];
      let removedUrl: string | undefined;

      if (action === 'set') {
        nextGallery = galleryUrls ?? (imageUrl ? [imageUrl] : currentGallery);
      } else if (action === 'append') {
        const toAdd = galleryUrls ?? (imageUrl ? [imageUrl] : []);
        for (const u of toAdd) {
          if (u && !nextGallery.includes(u)) nextGallery.push(u);
        }
      } else if (action === 'remove' && imageUrl) {
        removedUrl = imageUrl;
        nextGallery = nextGallery.filter((u) => u !== imageUrl);
      } else if (action === 'reorder' && galleryUrls) {
        nextGallery = galleryUrls;
      }

      const nextHero =
        action === 'remove' && exp.heroImage === removedUrl
          ? nextGallery[0] ?? exp.heroImage
          : exp.heroImage;

      const updated = await prisma.expedition.update({
        where: { id: exp.id },
        data: {
          gallery: nextGallery as object,
          heroImage: nextHero,
        },
      });
      if (removedUrl) {
        await unlinkIfUnused(removedUrl);
      }
      res.json({ ok: true, gallery: updated.gallery, heroImage: updated.heroImage });
      return;
    }

    if (targetType === 'expedition_guide') {
      const exp = await prisma.expedition.findFirst({
        where: { OR: [{ slug: targetId }, { id: targetId }] },
      });
      if (!exp) {
        res.status(404).json({ error: 'Expedition not found' });
        return;
      }
      const guideObj =
        exp.guide && typeof exp.guide === 'object' ? { ...(exp.guide as Record<string, unknown>) } : {};
      const prevUrl = typeof guideObj.photoUrl === 'string' ? guideObj.photoUrl : undefined;
      const nextUrl = action === 'remove' ? '' : imageUrl ?? prevUrl ?? '';
      guideObj.photoUrl = nextUrl;

      await prisma.expedition.update({
        where: { id: exp.id },
        data: { guide: guideObj as object },
      });
      if (prevUrl && prevUrl !== nextUrl) {
        await unlinkIfUnused(prevUrl);
      }
      res.json({ ok: true, photoUrl: nextUrl });
      return;
    }

    if (targetType === 'journal_post') {
      const post = await prisma.journalPost.findFirst({
        where: { OR: [{ id: targetId }, { slug: targetId }] },
      });
      if (!post) {
        res.status(404).json({ error: 'Journal post not found' });
        return;
      }
      const prevUrl = post.heroImage;
      const nextUrl = action === 'remove' ? '' : imageUrl ?? prevUrl;
      await prisma.journalPost.update({
        where: { id: post.id },
        data: { heroImage: nextUrl },
      });
      if (prevUrl && prevUrl !== nextUrl) {
        await unlinkIfUnused(prevUrl);
      }
      res.json({ ok: true, heroImage: nextUrl });
      return;
    }

    if (targetType === 'site_section') {
      const existing = await prisma.siteSection.findUnique({ where: { key: targetId } });
      const dataObj =
        existing?.data && typeof existing.data === 'object'
          ? { ...(existing.data as Record<string, unknown>) }
          : {};
      const key = fieldKey || 'imageUrl';
      let prevUrl: string | undefined;

      if (key.startsWith('regionImages.')) {
        const regionKey = key.slice('regionImages.'.length);
        const regionMap =
          dataObj.regionImages && typeof dataObj.regionImages === 'object'
            ? { ...(dataObj.regionImages as Record<string, string>) }
            : {};
        prevUrl = regionMap[regionKey];
        if (action === 'remove') {
          delete regionMap[regionKey];
        } else if (imageUrl) {
          regionMap[regionKey] = imageUrl;
        }
        dataObj.regionImages = regionMap;
      } else {
        prevUrl = typeof dataObj[key] === 'string' ? (dataObj[key] as string) : undefined;
        dataObj[key] = action === 'remove' ? '' : imageUrl ?? prevUrl ?? '';
      }

      const nextUrl = action === 'remove' ? '' : imageUrl ?? prevUrl ?? '';
      await prisma.siteSection.upsert({
        where: { key: targetId },
        update: { data: dataObj as object },
        create: { key: targetId, label: targetId, data: dataObj as object },
      });
      if (prevUrl && prevUrl !== nextUrl) {
        await unlinkIfUnused(prevUrl);
      }
      res.json({ ok: true, data: dataObj });
      return;
    }

    if (targetType === 'gallery_archive') {
      const existing = await prisma.siteSection.findUnique({ where: { key: 'gallery_archive' } });
      const dataObj =
        existing?.data && typeof existing.data === 'object'
          ? { ...(existing.data as Record<string, unknown>) }
          : {};
      const currentAlbums = Array.isArray(dataObj.albums)
        ? [...(dataObj.albums as Array<Record<string, unknown>>)]
        : [];

      let removedUrl: string | undefined;
      let nextAlbums = [...currentAlbums];

      if (action === 'set') {
        const idx = nextAlbums.findIndex((a) => String(a.id) === targetId);
        if (idx >= 0 && imageUrl) {
          removedUrl = typeof nextAlbums[idx].imageUrl === 'string' ? (nextAlbums[idx].imageUrl as string) : undefined;
          nextAlbums[idx] = { ...nextAlbums[idx], imageUrl };
        } else if (imageUrl) {
          nextAlbums.push({
            id: targetId,
            regionId: body.regionId ?? 'everest',
            title: { ja: body.captionJa || 'ヒマラヤ記録', en: body.captionEn || 'Himalayan Plate' },
            caption: { ja: body.captionJa || '現地撮影アーカイブ', en: body.captionEn || 'Field archive photograph' },
            imageUrl,
          });
        }
      } else if (action === 'append' && imageUrl) {
        nextAlbums.push({
          id: targetId || `plate-${Date.now()}`,
          regionId: body.regionId ?? 'everest',
          title: { ja: body.captionJa || 'ヒマラヤ記録', en: body.captionEn || 'Himalayan Plate' },
          caption: { ja: body.captionJa || '現地撮影アーカイブ', en: body.captionEn || 'Field archive photograph' },
          imageUrl,
        });
      } else if (action === 'remove') {
        const idx = nextAlbums.findIndex((a) => String(a.id) === targetId);
        if (idx >= 0) {
          removedUrl = typeof nextAlbums[idx].imageUrl === 'string' ? (nextAlbums[idx].imageUrl as string) : undefined;
          nextAlbums.splice(idx, 1);
        } else if (imageUrl) {
          removedUrl = imageUrl;
          nextAlbums = nextAlbums.filter((a) => a.imageUrl !== imageUrl);
        }
      } else if (action === 'reorder' && galleryUrls) {
        const byUrl = new Map(nextAlbums.map((a) => [String(a.imageUrl), a]));
        const reordered: Array<Record<string, unknown>> = [];
        for (const u of galleryUrls) {
          const found = byUrl.get(u);
          if (found) reordered.push(found);
        }
        nextAlbums = reordered.length > 0 ? reordered : nextAlbums;
      }

      dataObj.albums = nextAlbums;
      await prisma.siteSection.upsert({
        where: { key: 'gallery_archive' },
        update: { data: dataObj as object },
        create: { key: 'gallery_archive', label: 'Photographic Archive Plates', data: dataObj as object },
      });
      if (removedUrl) {
        await unlinkIfUnused(removedUrl);
      }
      res.json({ ok: true, albums: nextAlbums });
      return;
    }

    res.status(400).json({ error: 'Unsupported targetType' });
  },
);
