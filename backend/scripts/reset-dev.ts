import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

async function main() {
  const devId = getArg('--id') || process.env.DEV_STUDIO_ID || 'Tool';
  const password = getArg('--password');

  if (!password || password.length < 6) {
    console.error(
      'Usage: npm run dev:recover -- --id Tool --password <NEW_PASSWORD_MIN_6_CHARS>',
    );
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  const envPath = path.resolve(process.cwd(), '.env');

  if (fs.existsSync(envPath)) {
    let content = fs.readFileSync(envPath, 'utf8');
    if (/^DEV_STUDIO_ID=.*$/m.test(content)) {
      content = content.replace(/^DEV_STUDIO_ID=.*$/m, `DEV_STUDIO_ID="${devId}"`);
    } else {
      content += `\nDEV_STUDIO_ID="${devId}"`;
    }
    if (/^DEV_STUDIO_PASSWORD_HASH=.*$/m.test(content)) {
      content = content.replace(
        /^DEV_STUDIO_PASSWORD_HASH=.*$/m,
        `DEV_STUDIO_PASSWORD_HASH="${hash}"`,
      );
    } else {
      content += `\nDEV_STUDIO_PASSWORD_HASH="${hash}"`;
    }
    fs.writeFileSync(envPath, content, 'utf8');
    console.log(`Updated DEV_STUDIO_ID="${devId}" and DEV_STUDIO_PASSWORD_HASH in backend/.env`);
  } else {
    console.log(`DEV_STUDIO_ID="${devId}"`);
    console.log(`DEV_STUDIO_PASSWORD_HASH="${hash}"`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
