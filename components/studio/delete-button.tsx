"use client";

import { useState, useTransition } from "react";

interface DeleteButtonProps {
  id: string;
  action: (id: string) => Promise<{ error?: string }>;
  confirmLabel?: string;
  label?: string;
  className?: string;
}

const defaultClassName =
  "text-xs tracking-[0.12em] text-ink-faint uppercase transition-colors hover:text-danger disabled:cursor-not-allowed disabled:opacity-60";

export function DeleteButton({
  id,
  action,
  confirmLabel = "Are you sure you want to delete this? This cannot be undone.",
  label = "Delete",
  className,
}: DeleteButtonProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onClick = () => {
    if (typeof window !== "undefined" && !window.confirm(confirmLabel)) return;
    setError(null);
    startTransition(async () => {
      const result = await action(id);
      if (result.error) setError(result.error);
    });
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={onClick} disabled={pending} className={className ?? defaultClassName}>
        {pending ? "Deleting…" : label}
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );
}
