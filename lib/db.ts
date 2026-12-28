/**
 * lib/db.ts
 *
 * Prisma client singleton using the Neon serverless adapter for hosted
 * databases and Prisma's native client for local PostgreSQL.
 *
 * PrismaNeon uses Neon's serverless HTTP transport — no persistent TCP
 * connections, compatible with Next.js App Router Server Components, API
 * routes, and serverless environments (Vercel, etc.).
 *
 * In development, the singleton pattern prevents multiple Prisma client
 * instances from being created on hot-reload.
 */

import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL environment variable is not set. " +
        "Add it to .env.local for local development."
    );
  }

  const hostname = new URL(connectionString).hostname;
  if (["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    return new PrismaClient();
  }

  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

// In development, preserve the client across HMR hot-reloads
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
