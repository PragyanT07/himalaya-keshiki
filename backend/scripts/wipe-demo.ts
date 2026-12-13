import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { prisma } from '../src/lib/prisma';

function cleanUploadsDir(dir: string): number {
  if (!fs.existsSync(dir)) return 0;
  let removed = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.gitkeep') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      removed += cleanUploadsDir(fullPath);
      try {
        if (fs.readdirSync(fullPath).length === 0) {
          fs.rmdirSync(fullPath);
        }
      } catch {
        // ignore
      }
    } else {
      fs.unlinkSync(fullPath);
      removed += 1;
    }
  }
  return removed;
}

async function main() {
  const hasConfirm = process.argv.includes('--confirm');

  if (!hasConfirm) {
    console.error(
      'REFUSED: Clean boot wipe requires explicit confirmation.\n' +
        'Run: npm run db:wipe -- --confirm',
    );
    process.exit(1);
  }

  const [
    deletedInquiries,
    deletedReviews,
    deletedSubscribers,
    deletedExpeditions,
    deletedJournal,
    deletedFaqs,
  ] = await Promise.all([
    prisma.bookingInquiry.deleteMany(),
    prisma.trekkerReview.deleteMany(),
    prisma.newsletterSubscriber.deleteMany(),
    prisma.expedition.deleteMany(),
    prisma.journalPost.deleteMany(),
    prisma.homeFaq.deleteMany(),
  ]);

  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const gitkeepPath = path.join(uploadsDir, '.gitkeep');
  if (!fs.existsSync(gitkeepPath)) {
    fs.writeFileSync(gitkeepPath, '', 'utf8');
  }
  const removedFiles = cleanUploadsDir(uploadsDir);

  const [operatorCount, siteSectionCount] = await Promise.all([
    prisma.operatorUser.count(),
    prisma.siteSection.count(),
  ]);

  console.log(
    `Clean boot wipe complete:\n` +
      `  - Removed ${deletedInquiries.count} BookingInquiry\n` +
      `  - Removed ${deletedReviews.count} TrekkerReview\n` +
      `  - Removed ${deletedSubscribers.count} NewsletterSubscriber\n` +
      `  - Removed ${deletedExpeditions.count} Expedition\n` +
      `  - Removed ${deletedJournal.count} JournalPost\n` +
      `  - Removed ${deletedFaqs.count} HomeFaq\n` +
      `  - Removed ${removedFiles} temporary upload file(s) (preserved .gitkeep)\n` +
      `  - Preserved ${operatorCount} OperatorUser account(s) & ${siteSectionCount} SiteSection block(s)`,
  );
}

main()
  .catch((err) => {
    console.error('Wipe failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
