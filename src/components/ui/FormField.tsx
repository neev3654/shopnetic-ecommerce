import { cloneElement, isValidElement, useId, type ReactElement } from "react";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string | string[];
  className?: string;
  children: ReactElement<{
    id?: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
    hasError?: boolean;
  }>;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = htmlFor ?? generatedId;
  const errorMessage = Array.isArray(error) ? error[0] : error;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = errorMessage ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const enhancedChild = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id ?? fieldId,
        "aria-describedby": describedBy,
        "aria-invalid": errorMessage ? true : undefined,
        ...(typeof children.type === "function"
          ? { hasError: Boolean(errorMessage) }
          : {}),
      })
    : children;

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={children.props.id ?? fieldId} required={required}>
        {label}
      </Label>
      {enhancedChild}
      {hint ? (
        <p id={hintId} className="text-xs text-[var(--ink-subtle)]">
          {hint}
        </p>
      ) : null}
      {errorMessage ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--danger)]"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
