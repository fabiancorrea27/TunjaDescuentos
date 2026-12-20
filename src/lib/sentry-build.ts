export type SentryUploadSettings = {
  org: string;
  project: string;
  authToken: string;
};

export type SentryBuildSettings = {
  release: string;
  uploads: SentryUploadSettings | null;
};

// Release names identify a single build: an explicit SENTRY_RELEASE wins, then
// the Vercel commit that produced the deployment, then a local fallback.
export function sentryBuildSettings(
  env: Record<string, string | undefined>,
): SentryBuildSettings {
  const release =
    env.SENTRY_RELEASE?.trim() ||
    env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    "local";

  const org = env.SENTRY_ORG?.trim();
  const project = env.SENTRY_PROJECT?.trim();
  const authToken = env.SENTRY_AUTH_TOKEN?.trim();

  if (org && project && authToken) {
    return { release, uploads: { org, project, authToken } };
  }

  return { release, uploads: null };
}
