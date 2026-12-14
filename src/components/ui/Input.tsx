import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function Input({
  hasError = false,
  className,
  type = "text",
  ref,
  ...props
}: InputProps) {
  return (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError || undefined}
      className={cn(
        "flex h-10 w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] transition-colors disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:opacity-65",
        hasError
          ? "border-[var(--danger)] focus-visible:outline-[var(--danger)]"
          : "border-[var(--border-strong)] hover:border-slate-400",
        className
      )}
      {...props}
    />
  );
}
