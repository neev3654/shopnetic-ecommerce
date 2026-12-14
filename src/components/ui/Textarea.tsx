import type { Ref, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({
  hasError = false,
  className,
  rows = 3,
  ref,
  ...props
}: TextareaProps) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        "flex min-h-[84px] w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] transition-colors disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:opacity-65",
        hasError
          ? "border-[var(--danger)] focus-visible:outline-[var(--danger)]"
          : "border-[var(--border-strong)] hover:border-slate-400",
        className
      )}
      {...props}
    />
  );
}
