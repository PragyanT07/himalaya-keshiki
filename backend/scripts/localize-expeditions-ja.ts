import 'dotenv/config';
import { buildJaFieldsForExpedition } from '../src/lib/jaLocalization';
import { prisma } from '../src/lib/prisma';

async function main() {
  const rows = await prisma.expedition.findMany();
  let updated = 0;

  for (const r of rows) {
    const ja = buildJaFieldsForExpedition({
      slug: r.slug,
      titleEn: r.titleEn,
      regionId: r.regionId,
      category: r.category,
      durationDays: r.durationDays,
      maxAltitudeM: r.maxAltitudeM,
      bestSeasonEn: r.bestSeasonEn,
    });

    const fixedHero = r.heroImage.includes('1516302752625-fcc3c50ae61f')
      ? 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=85'
      : r.heroImage;

    await prisma.expedition.update({
      where: { id: r.id },
      data: {
        titleJa: ja.titleJa,
        subtitleJa: ja.subtitleJa,
        summaryJa: ja.summaryJa,
        bestSeasonJa: ja.bestSeasonJa,
        kigoJa: ja.kigoJa,
        heroImage: fixedHero,
      },
    });
    updated += 1;
  }

  console.log(`Localized ${updated} expeditions to Japanese in PostgreSQL.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
