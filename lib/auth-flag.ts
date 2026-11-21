/**
 * lib/auth-flag.ts
 *
 * Tiny, dependency-free auth flag so the proxy can read it without pulling
 * Prisma or bcrypt into the proxy bundle.
 */

export const AUTH_DISABLED = process.env.AUTH_DISABLED === "true";
