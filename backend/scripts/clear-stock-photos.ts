import 'dotenv/config';
import { prisma } from '../src/lib/prisma';

async function main() {
  const exps = await prisma.expedition.findMany();
  let expCount = 0;

  for (const e of exps) {
    const cleanHero = e.heroImage.includes('images.unsplash.com') ? '' : e.heroImage;
    const cleanGallery = Array.isArray(e.gallery)
      ? (e.gallery as string[]).filter((u) => !u.includes('images.unsplash.com'))
      : [];
    const guideObj =
      e.guide && typeof e.guide === 'object' ? { ...(e.guide as Record<string, unknown>) } : {};
    if (
      typeof guideObj.portraitUrl === 'string' &&
      guideObj.portraitUrl.includes('images.unsplash.com')
    ) {
      guideObj.portraitUrl = '';
    }
    if (
      typeof guideObj.photoUrl === 'string' &&
      guideObj.photoUrl.includes('images.unsplash.com')
    ) {
      guideObj.photoUrl = '';
    }

    await prisma.expedition.update({
      where: { id: e.id },
      data: {
        heroImage: cleanHero,
        gallery: cleanGallery as object,
        guide: guideObj as object,
      },
    });
    expCount += 1;
  }

  await prisma.catalogCategory.updateMany({
    where: { heroImage: { contains: 'images.unsplash.com' } },
    data: { heroImage: '' },
  });
  await prisma.journalPost.updateMany({
    where: { heroImage: { contains: 'images.unsplash.com' } },
    data: { heroImage: '' },
  });

  const secs = await prisma.siteSection.findMany();
  for (const s of secs) {
    if (s.data && typeof s.data === 'object') {
      const d = { ...(s.data as Record<string, unknown>) };
      let changed = false;
      for (const k of Object.keys(d)) {
        if (typeof d[k] === 'string' && (d[k] as string).includes('images.unsplash.com')) {
          d[k] = '';
          changed = true;
        }
      }
      if (changed) {
        await prisma.siteSection.update({
          where: { id: s.id },
          data: { data: d as object },
        });
      }
    }
  }

  console.log(`Cleared stock Unsplash URLs across ${expCount} expeditions, categories, sections, and journal posts.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
