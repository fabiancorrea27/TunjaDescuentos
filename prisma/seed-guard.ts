// Local development and the Neon preview branch both carry the demo catalogue.
// Production does not: it holds the real offers, and the seed upserts the
// fixture on every run, so a stray DATABASE_URL would write demo rows over live
// data. The allowlist is explicit rather than "anything but production" so a new
// host has to be added on purpose.
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|::1|\[::1\])$/;

export const PREVIEW_HOST =
  "ep-restless-truth-bb88xjxb.c-15.us-east-1.aws.neon.tech";

export function assertSeedable(url: string | undefined): void {
  if (url === undefined || url === "") {
    throw new Error("DATABASE_URL is not set; refusing to seed.");
  }

  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error("DATABASE_URL is not a valid URL; refusing to seed.");
  }

  if (LOCAL_HOST.test(host) || host === PREVIEW_HOST) {
    return;
  }

  throw new Error(
    `Refusing to seed ${host}: this script only writes to a local database or the Neon preview branch.`,
  );
}
