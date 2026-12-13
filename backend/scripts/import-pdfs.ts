import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { upsertExpeditionFromDto } from '../src/lib/expeditionUpsert';
import { parseExpeditionPdf } from '../src/lib/pdfExpeditionParser';
import { prisma } from '../src/lib/prisma';

function getDirArg(): string | undefined {
  const idx = process.argv.indexOf('--dir');
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

async function main() {
  const dirArg = getDirArg();
  if (!dirArg) {
    console.error('Usage: npm run db:import-pdfs -- --dir "<path-to-folder-of-pdfs>"');
    process.exit(1);
  }

  const targetDir = path.resolve(dirArg);
  if (!fs.existsSync(targetDir)) {
    console.error(`Directory not found: ${targetDir}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(targetDir)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .sort();

  if (files.length === 0) {
    console.log(`No .pdf files found in ${targetDir}`);
    return;
  }

  console.log(`Found ${files.length} PDF files in ${targetDir}. Importing...`);
  let successCount = 0;
  const failures: Array<{ file: string; error: string }> = [];

  for (const file of files) {
    const fullPath = path.join(targetDir, file);
    try {
      const buffer = fs.readFileSync(fullPath);
      const parsed = await parseExpeditionPdf(buffer, file);
      const saved = await upsertExpeditionFromDto(parsed);
      successCount += 1;
      console.log(
        `[OK] ${file} -> ${saved.slug} (${saved.category} | ${saved.navGroup} | ${saved.durationDays}d | ${saved.maxAltitudeM}m | ${parsed.itinerary.length} itinerary items)`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failures.push({ file, error: msg });
      console.error(`[FAIL] ${file}: ${msg}`);
    }
  }

  console.log(`\nImport Summary: ${successCount} succeeded, ${failures.length} failed.`);
  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error('Batch PDF import crashed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
