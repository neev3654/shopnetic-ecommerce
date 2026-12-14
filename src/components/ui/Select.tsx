import type { Ref, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  options?: SelectOption[];
  placeholder?: string;
  ref?: Ref<HTMLSelectElement>;
}

export function Select({
  hasError = false,
  options,
  placeholder,
  className,
  children,
  ref,
  ...props
}: SelectProps) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "flex h-10 w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] transition-colors disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:opacity-65",
        hasError
          ? "border-[var(--danger)] focus-visible:outline-[var(--danger)]"
          : "border-[var(--border-strong)] hover:border-slate-400",
        className
      )}
      {...props}
    >
      {placeholder ? (
        <option value="" disabled={props.required}>
          {placeholder}
        </option>
      ) : null}
      {options
        ? options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))
        : children}
    </select>
  );
}
