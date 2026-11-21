/**
 * scripts/set-password.mjs
 *
 * Sets (or creates) a user's password and makes them an OWNER of the
 * Counter Culture News organization.
 *
 * Usage:
 *   npm run user:password -- eic@rebelrelay.local "a-strong-password"
 *
 * Reads DATABASE_URL from .env.local (via `node --env-file`).
 */

import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error(
    'Usage: npm run user:password -- <email> "<password>"\n' +
      'Example: npm run user:password -- eic@rebelrelay.local "a-strong-password"'
  );
  process.exit(1);
}

if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Add it to .env.local.");
  process.exit(1);
}

const db = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

try {
  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await db.user.upsert({
    where: { email },
    update: { password: hashedPassword },
    create: {
      email,
      name: email.split("@")[0],
      password: hashedPassword,
    },
  });

  const org = await db.organization.upsert({
    where: { slug: "counter-culture-news" },
    update: {},
    create: {
      name: "Counter Culture News",
      slug: "counter-culture-news",
    },
  });

  await db.organizationMember.upsert({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: org.id,
      },
    },
    update: { role: "OWNER" },
    create: {
      userId: user.id,
      organizationId: org.id,
      role: "OWNER",
    },
  });

  console.log(`✓ Password set for ${email}`);
  console.log(`✓ OWNER of ${org.name}`);
} catch (error) {
  console.error("❌ Failed to set password:", error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
