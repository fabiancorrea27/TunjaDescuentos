import type { ReactNode } from "react";

export type StatusTone = "success" | "warning" | "danger" | "neutral";

const toneClass: Record<StatusTone, string> = {
  success: "bg-accent/10 text-accent-strong",
  warning: "bg-urgent/10 text-urgent",
  danger: "bg-danger/10 text-danger",
  neutral: "bg-ink/5 text-ink",
};

export function StatusPill({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${toneClass[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
