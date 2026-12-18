"use client";

import { useLinkStatus } from "next/link";

// `useLinkStatus` only reports from a descendant of the <Link>, so this has to
// live inside the Link rather than next to it.
export function LinkPending({ label }: { label: string }) {
  const { pending } = useLinkStatus();

  if (!pending) {
    return null;
  }

  return <progress aria-label={label} className="loading-spinner ml-1.5" />;
}
