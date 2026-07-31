export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-xs tracking-[0.14em] text-ink-muted uppercase">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-faint">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none";

export const textareaClass = `${inputClass} min-h-28 resize-y`;

export const selectClass = inputClass;

export const checkboxRowClass = "flex items-center gap-2.5 text-sm text-ink";
