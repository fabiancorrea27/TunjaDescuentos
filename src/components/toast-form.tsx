"use client";

import type { ReactNode } from "react";

import { useToast } from "@/components/toast";

export function ToastForm({
  action,
  message,
  children,
  className,
}: {
  action: (formData: FormData) => Promise<void>;
  message: string;
  children: ReactNode;
  className?: string;
}) {
  const toast = useToast();

  return (
    <form
      action={async (formData) => {
        await action(formData);
        toast(message);
      }}
      className={className}
    >
      {children}
    </form>
  );
}
