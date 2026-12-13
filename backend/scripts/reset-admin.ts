import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';
import { BCRYPT_COST } from '../src/middleware/auth';

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

async function main() {
  const username = getArg('--username');
  const email = getArg('--email');
  const password = getArg('--password');
  const displayName = getArg('--name') ?? 'Thamel Lead Operator';

  if (!username || !email || !password) {
    console.error(
      'Usage: npm run admin:recover -- --username <user> --email <email> --password <strongPass>',
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Error: Password must be at least 8 characters.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  const existing = await prisma.operatorUser.findFirst({
    where: {
      OR: [
        { username: { equals: username, mode: 'insensitive' } },
        { email: { equals: email.toLowerCase(), mode: 'insensitive' } },
      ],
    },
  });

  if (existing) {
    await prisma.operatorUser.update({
      where: { id: existing.id },
      data: {
        username,
        email: email.toLowerCase(),
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
    console.log(`ADMIN account "${username}" (${email.toLowerCase()}) updated and unlocked.`);
  } else {
    await prisma.operatorUser.create({
      data: {
        username,
        email: email.toLowerCase(),
        displayName,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
    console.log(`ADMIN account "${username}" (${email.toLowerCase()}) created.`);
  }
}

main()
  .catch((err) => {
    console.error('Admin recovery failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
