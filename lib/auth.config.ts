/**
 * lib/auth.config.ts
 *
 * Shared Auth.js configuration that is safe to import from the proxy
 * (formerly middleware). It intentionally contains no database client,
 * password hashing, or provider implementations, so the proxy bundle stays
 * small and Node/edge-safe.
 *
 * The full configuration (Prisma adapter + Credentials provider) lives in
 * lib/auth.ts.
 */

import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  session: { strategy: "jwt" },
  // Trust the request host (localhost:3000, preview URLs, production domain)
  // instead of requiring NEXTAUTH_URL to match the port exactly.
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
