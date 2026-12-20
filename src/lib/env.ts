import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  NEXT_PUBLIC_SITE_URL: z.url({ protocol: /^https?$/ }),
  BETTER_AUTH_SECRET: z.string().min(32),
  INGEST_TOKEN: z.string().min(32),
  // Optional on purpose: with no DSN the SDK stays silent, so a local checkout and
  // every test need nothing extra. Empty counts as absent, since .env.example
  // ships it blank and z.url() rejects "".
  NEXT_PUBLIC_SENTRY_DSN: z.url().optional().or(z.literal("")),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse({
    DATABASE_URL: source.DATABASE_URL,
    NEXT_PUBLIC_SITE_URL: source.NEXT_PUBLIC_SITE_URL,
    BETTER_AUTH_SECRET: source.BETTER_AUTH_SECRET,
    INGEST_TOKEN: source.INGEST_TOKEN,
    NEXT_PUBLIC_SENTRY_DSN: source.NEXT_PUBLIC_SENTRY_DSN,
  });

  if (!parsed.success) {
    const problems = parsed.error.issues.map(
      (issue) => `${issue.path.join(".")}: ${issue.message}`,
    );

    throw new Error(
      `Invalid environment, check .env.example:\n${problems.join("\n")}`,
    );
  }

  if (
    source.VERCEL_ENV === "production" &&
    new URL(parsed.data.NEXT_PUBLIC_SITE_URL).protocol !== "https:"
  ) {
    throw new Error(
      "Invalid environment, check .env.example:\nNEXT_PUBLIC_SITE_URL: must use https in production",
    );
  }

  return parsed.data;
}

export const env = parseEnv(process.env);
