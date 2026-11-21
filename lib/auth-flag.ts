/**
 * lib/auth-flag.ts
 *
 * Tiny, dependency-free auth flag so the proxy can read it without pulling
 * Prisma or bcrypt into the proxy bundle.
 */

const authDisabled = process.env.AUTH_DISABLED === "true";

if (authDisabled && process.env.NODE_ENV === "production") {
  throw new Error("AUTH_DISABLED cannot be enabled in production. Remove it to protect newsroom routes.");
}

export const AUTH_DISABLED = authDisabled;
