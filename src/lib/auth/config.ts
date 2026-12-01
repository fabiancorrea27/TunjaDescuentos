import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { prisma } from "@/lib/db";
import { env } from "@/lib/env";

// One administrator, created by `npm run db:admin`. Sign-up stays closed, so
// the auth endpoints can never mint a second account.
export const auth = betterAuth({
  baseURL: env.NEXT_PUBLIC_SITE_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  // Database storage, not memory: Vercel runs more than one instance, so an
  // in-memory counter would let a caller double their attempts by landing on
  // another one. Five tries per ten minutes is plenty for one administrator.
  rateLimit: {
    enabled: true,
    storage: "database",
    modelName: "rateLimit",
    window: 600,
    max: 5,
  },
  advanced: {
    // Local dev serves over http; production is the case that needs the flag.
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  // Must stay last: it turns the Set-Cookie headers into cookies for server
  // actions, which cannot write response headers themselves.
  plugins: [nextCookies()],
});
