"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function PendingButton({
  children,
  pendingLabel,
  className,
}: {
  children: ReactNode;
  pendingLabel: ReactNode;
  className: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      className={`${className} disabled:opacity-70`}
      disabled={pending}
      type="submit"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
