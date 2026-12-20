import type { ReactNode } from "react";

export function AdminRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={`even:bg-ink/5 has-[details[open]]:bg-surface has-[details[open]]:outline-line has-[details[open]]:-outline-offset-1 has-[details[open]]:outline has-[details[open]]:outline-1 px-3 py-4 transition-colors sm:px-4 ${className}`}
    >
      {children}
    </li>
  );
}
