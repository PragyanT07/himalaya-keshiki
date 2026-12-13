import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';
import { seedCatalogCategories } from '../src/lib/seedCategories';
import { BCRYPT_COST } from '../src/middleware/auth';

// Load canonical expedition & story seed data from frontend/src/data/expeditionsData.ts
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const seedSource = require('../../frontend/src/data/expeditionsData') as {
  EXPEDITIONS: Array<{
    slug: string;
    region: string;
    title: { ja: string; en: string };
    subtitle: { ja: string; en: string };
    tategakiPoem: string;
    maxAltitudeM: number;
    durationDays: number;
    grade: string;
    kigoBadge: { ja: string; en: string };
    bestWindows: { ja: string; en: string };
    gpsCoordinates: string;
    lat: number;
    lng: number;
    skylineOrder: number;
    heroImage: string;
    galleryImages: string[];
    overview: { ja: string; en: string };
    highlights: Array<{ ja: string; en: string }>;
    elevationProfile: unknown[];
    itinerary: unknown[];
    gearChecklist: unknown[];
    includes: Array<{ ja: string; en: string }>;
    excludes: Array<{ ja: string; en: string }>;
    leadGuide: unknown;
    departures2027: unknown[];
    pricingTiers: Array<{ groupSize: string; priceUsd: number; priceJpy: number }>;
    privateJapaneseGuideSurchargeUsd: number;
    privateJapaneseGuideSurchargeJpy: number;
  }>;
  GENERAL_FAQS: Array<{
    id: string;
    question: { ja: string; en: string };
    answer: { ja: string; en: string };
  }>;
  JOURNAL_ARTICLES: Array<{
    id: string;
    tag: { ja: string; en: string };
    title: { ja: string; en: string };
    excerpt: { ja: string; en: string };
    readTime: string;
    imageUrl: string;
    targetPath: string;
  }>;
  TREKKER_STORIES: Array<{
    region: string;
    expeditionSlug: string;
    trekkerName: string;
    origin: { ja: string; en: string };
    season: { ja: string; en: string };
    rating: number;
    quote: { ja: string; en: string };
  }>;
};

async function main() {
  console.log('Seeding Himalaya Keshiki PostgreSQL database...');

  for (let i = 0; i < seedSource.EXPEDITIONS.length; i += 1) {
    const exp = seedSource.EXPEDITIONS[i];
    const soloTier =
      exp.pricingTiers.find((t) => t.groupSize === '1') ?? exp.pricingTiers[0];

    await prisma.expedition.upsert({
      where: { slug: exp.slug },
      update: {
        regionId: exp.region,
        grade: exp.grade,
        maxAltitudeM: exp.maxAltitudeM,
        durationDays: exp.durationDays,
        basePriceUsd: soloTier.priceUsd,
        basePriceJpy: soloTier.priceJpy,
        coordinates: exp.gpsCoordinates,
        lat: exp.lat,
        lng: exp.lng,
        skylineOrder: exp.skylineOrder,
        heroImage: exp.heroImage,
        gallery: exp.galleryImages as object,
        titleJa: exp.title.ja,
        titleEn: exp.title.en,
        subtitleJa: exp.subtitle.ja,
        subtitleEn: exp.subtitle.en,
        tategakiJa: exp.tategakiPoem,
        summaryJa: exp.overview.ja,
        summaryEn: exp.overview.en,
        highlights: exp.highlights as object,
        bestSeasonJa: exp.bestWindows.ja,
        bestSeasonEn: exp.bestWindows.en,
        kigoJa: exp.kigoBadge.ja,
        kigoEn: exp.kigoBadge.en,
        elevationProfile: exp.elevationProfile as object,
        itinerary: exp.itinerary as object,
        inclusions: exp.includes as object,
        exclusions: exp.excludes as object,
        packingList: exp.gearChecklist as object,
        guide: exp.leadGuide as object,
        departures2027: exp.departures2027 as object,
        faqs: seedSource.GENERAL_FAQS as object,
        groupTiers: exp.pricingTiers as object,
        addOns: [
          { id: 'japanese_guide', priceUsd: 140, priceJpy: 21000 },
          { id: 'heritage_hotel', priceUsd: 120, priceJpy: 18000 },
          { id: 'heli_return', priceUsd: 450, priceJpy: 68000 },
        ] as object,
        privateGuideSurchargeUsd: exp.privateJapaneseGuideSurchargeUsd,
        privateGuideSurchargeJpy: exp.privateJapaneseGuideSurchargeJpy,
        sortOrder: i + 1,
      },
      create: {
        slug: exp.slug,
        regionId: exp.region,
        grade: exp.grade,
        maxAltitudeM: exp.maxAltitudeM,
        durationDays: exp.durationDays,
        basePriceUsd: soloTier.priceUsd,
        basePriceJpy: soloTier.priceJpy,
        coordinates: exp.gpsCoordinates,
        lat: exp.lat,
        lng: exp.lng,
        skylineOrder: exp.skylineOrder,
        heroImage: exp.heroImage,
        gallery: exp.galleryImages as object,
        titleJa: exp.title.ja,
        titleEn: exp.title.en,
        subtitleJa: exp.subtitle.ja,
        subtitleEn: exp.subtitle.en,
        tategakiJa: exp.tategakiPoem,
        summaryJa: exp.overview.ja,
        summaryEn: exp.overview.en,
        highlights: exp.highlights as object,
        bestSeasonJa: exp.bestWindows.ja,
        bestSeasonEn: exp.bestWindows.en,
        kigoJa: exp.kigoBadge.ja,
        kigoEn: exp.kigoBadge.en,
        elevationProfile: exp.elevationProfile as object,
        itinerary: exp.itinerary as object,
        inclusions: exp.includes as object,
        exclusions: exp.excludes as object,
        packingList: exp.gearChecklist as object,
        guide: exp.leadGuide as object,
        departures2027: exp.departures2027 as object,
        faqs: seedSource.GENERAL_FAQS as object,
        groupTiers: exp.pricingTiers as object,
        addOns: [
          { id: 'japanese_guide', priceUsd: 140, priceJpy: 21000 },
          { id: 'heritage_hotel', priceUsd: 120, priceJpy: 18000 },
          { id: 'heli_return', priceUsd: 450, priceJpy: 68000 },
        ] as object,
        privateGuideSurchargeUsd: exp.privateJapaneseGuideSurchargeUsd,
        privateGuideSurchargeJpy: exp.privateJapaneseGuideSurchargeJpy,
        isFeatured: true,
        sortOrder: i + 1,
      },
    });
  }
  console.log(`Seeded ${seedSource.EXPEDITIONS.length} Himalayan expeditions.`);

  const existingReviews = await prisma.trekkerReview.count();
  if (existingReviews === 0) {
    for (const story of seedSource.TREKKER_STORIES) {
      await prisma.trekkerReview.create({
        data: {
          expeditionSlug: story.expeditionSlug,
          regionId: story.region,
          authorName: story.trekkerName,
          origin: story.origin.en,
          dateLabel: story.season.en,
          rating: Math.round(story.rating),
          quote: story.quote.en,
          status: 'APPROVED',
        },
      });
    }
    console.log(`Seeded ${seedSource.TREKKER_STORIES.length} approved trekker reviews.`);
  } else {
    console.log(`Skipped reviews seed (${existingReviews} already present).`);
  }

  const adminUser = process.env.INITIAL_ADMIN_USERNAME?.trim();
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPass = process.env.INITIAL_ADMIN_PASSWORD?.trim();

  if (adminUser && adminEmail && adminPass) {
    const passwordHash = await bcrypt.hash(adminPass, BCRYPT_COST);
    await prisma.operatorUser.upsert({
      where: { username: adminUser },
      update: {},
      create: {
        username: adminUser,
        email: adminEmail,
        displayName: 'Thamel Lead Operator',
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
    console.log(`Bootstrapped initial ADMIN operator "${adminUser}" from environment.`);
  } else {
    console.log('No INITIAL_ADMIN_* env vars set; skipping ADMIN bootstrap.');
  }

  // Seed SiteSection defaults
  const defaultSections = [
    {
      key: 'hero',
      label: 'Hero Headline, Subtitle & Search Defaults (Homepage Top)',
      data: {
        eyebrowEn: 'Kathmandu · Thamel Expedition House',
        eyebrowJa: 'カトマンズ・タメル山岳案内所',
        headlineLine1En: 'Where the Himalaya',
        headlineLine2En: 'Meets Japanese Precision.',
        headlineLine1Ja: '白き神々の座へ、',
        headlineLine2Ja: '静謐なる高みへ。',
        subtitleEn:
          'Private & small-group Himalayan trekking, overland jeep journeys, and scenic flights led by NMA-certified Sherpa guides fluent in Japanese and English.',
        subtitleJa:
          '日本語・英語対応のNMA公認シェルパガイドと歩む、少人数制ヒマラヤ遠征・4WD周遊・遊覧フライト。',
      },
    },
    {
      key: 'about_us',
      label: 'About Us Story, Heritage & Metrics (Homepage #about-khumbu)',
      data: {
        eyebrowEn: 'BORN IN THE KHUMBU · EST. 2009',
        eyebrowJa: 'クンブ山群に創業 · 2009年',
        titleEn: 'Guided by Sherpa Heritage, Calibrated for Calm Ascents',
        titleJa: 'シェルパの誇りと、日本式のおもてなしが融合する山旅',
        bodyEn:
          'Founded by Solukhumbu climbing leaders and Japanese mountain coordinators in Thamel, Kathmandu, Himalaya Keshiki pairs unhurried physiological pacing with handpicked wooden teahouses and transparent local crew welfare.',
        bodyJa:
          'クンブ出身の公認山岳ガイドと日本人コーディネーターがカトマンズ・タメルに設立。無理のない高所順応ペースと清潔な山小屋、適正な現地スタッフ待遇を徹底しています。',
        yearsBadge: '17+ Years',
        imageUrl:
          'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=85',
        metric1Value: '99.2%',
        metric1LabelEn: 'Summit & Pass Success',
        metric1LabelJa: '安全登頂・踏破率',
        metric2Value: '1 : 4',
        metric2LabelEn: 'Sherpa-to-Trekker Ratio',
        metric2LabelJa: 'NMA公認ガイド比率',
        metric3Value: '100%',
        metric3LabelEn: 'Insured Local Crew',
        metric3LabelJa: '現地スタッフ完全保険',
      },
    },
    {
      key: 'field_standards',
      label: 'Field Standards & Safety Protocols (Homepage #field-standards)',
      data: {
        eyebrowEn: 'FIELD STANDARDS & ETHICS',
        eyebrowJa: '安全基準と倫理規定',
        titleEn: 'Alpine Discipline Meets Japanese Omotenashi.',
        titleJa: '高所の安全規律と、日本の細やかな気配り。',
        subtitleEn:
          'We measure success not by speed, but by safe returns and unhurried clarity.',
        subtitleJa:
          '私たちが測るのは登頂の速さではなく、全員が笑顔で安全に下山できる確率です。',
      },
    },
    {
      key: 'custom_banner',
      label: 'Custom & Private Expedition Banner (Homepage #private-expeditions)',
      data: {
        eyebrowEn: 'PRIVATE & BESPOKE EXPEDITIONS',
        eyebrowJa: 'プライベート・カスタム遠征',
        titleEn: 'Planning a Private Group, Heli-Return, or Custom Dates?',
        titleJa: '貸切グループ・ヘリ下山・カスタム日程のご相談',
        bodyEn:
          'Tailored departure dates, dedicated Japanese-speaking Sherpa leaders, or helicopter extraction from Gorakshep—our Thamel dispatch desk crafts custom itineraries within 24 hours.',
        bodyJa:
          'ご希望の出発日、日本語専属ガイドの確約、ゴラクシェプからのヘリコプター帰還など、タメル拠点のシェルパ・デスクが24時間以内に特別行程をご提案します。',
        ctaTextEn: 'Plan Custom Trek on WhatsApp',
        ctaTextJa: 'WhatsAppでカスタム相談',
      },
    },
    {
      key: 'footer_contact',
      label: 'Footer Office Address, Coordinates & Phone (Global Footer)',
      data: {
        addressEn: 'Kwabahal, Thamel Marg, Ward 26, Kathmandu 44600, Nepal',
        addressJa: 'ネパール連邦民主共和国 カトマンズ市 タメル地区 26区',
        coordinates: '27°42\'54"N 85°18\'44"E',
        phone: '+977 985-1184920',
        email: 'dispatch@himalayakeshiki.com',
        whatsappNumber: '9779851184920',
        lineHandle: '@himalayakeshiki',
      },
    },
  ];

  for (const sec of defaultSections) {
    await prisma.siteSection.upsert({
      where: { key: sec.key },
      update: {},
      create: {
        key: sec.key,
        label: sec.label,
        data: sec.data as object,
      },
    });
  }
  console.log(`Seeded ${defaultSections.length} SiteSection blocks.`);

  const existingPosts = await prisma.journalPost.count();
  if (existingPosts === 0) {
    for (let i = 0; i < seedSource.JOURNAL_ARTICLES.length; i += 1) {
      const art = seedSource.JOURNAL_ARTICLES[i];
      await prisma.journalPost.create({
        data: {
          slug: art.id,
          category: art.tag.en,
          titleEn: art.title.en,
          titleJa: art.title.ja,
          excerptEn: art.excerpt.en,
          excerptJa: art.excerpt.ja,
          bodyEn: `${art.excerpt.en}\n\nPrepared by our Kathmandu Sherpa dispatch team for 2027 Himalayan expeditions. Always prioritize gradual elevation gain, 3.5–4.5L daily hydration, and twice-daily SpO2 monitoring above 3,000 meters.`,
          bodyJa: `${art.excerpt.ja}\n\nカトマンズのシェルパ・デスクによる2027年ヒマラヤ遠征向け実践ガイドです。標高3,000m以上では無理のない高度順応、1日3.5〜4.5Lの水分補給、朝夕2回のSpO2測定を徹底しています。`,
          readTime: art.readTime,
          heroImage: art.imageUrl,
          relatedExpeditionSlug: 'everest-base-camp-kala-patthar',
          status: 'PUBLISHED',
          sortOrder: i + 1,
        },
      });
    }
    console.log(`Seeded ${seedSource.JOURNAL_ARTICLES.length} JournalPost articles.`);
  }

  const existingFaqs = await prisma.homeFaq.count();
  if (existingFaqs === 0) {
    for (let i = 0; i < seedSource.GENERAL_FAQS.length; i += 1) {
      const faq = seedSource.GENERAL_FAQS[i];
      await prisma.homeFaq.create({
        data: {
          questionEn: faq.question.en,
          questionJa: faq.question.ja,
          answerEn: faq.answer.en,
          answerJa: faq.answer.ja,
          sortOrder: i + 1,
          status: 'PUBLISHED',
        },
      });
    }
    console.log(`Seeded ${seedSource.GENERAL_FAQS.length} HomeFaq items.`);
  }

  const catCount = await seedCatalogCategories();
  console.log(`Ensured ${catCount} CatalogCategory items.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
