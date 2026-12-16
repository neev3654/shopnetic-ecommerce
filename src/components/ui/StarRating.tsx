"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StarRatingProps {
  value: number;
  max?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  count?: number;
  className?: string;
  "aria-describedby"?: string;
}

const iconSizes = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export function StarRating({
  value,
  max = 5,
  interactive = false,
  onChange,
  size = "md",
  showValue = false,
  count,
  className,
  "aria-describedby": ariaDescribedBy,
}: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue ?? value;

  if (interactive) {
    return (
      <div
        role="radiogroup"
        aria-label="Rating"
        aria-describedby={ariaDescribedBy}
        className={cn("inline-flex items-center gap-1", className)}
        onMouseLeave={() => setHoverValue(null)}
      >
        {Array.from({ length: max }, (_, index) => {
          const starNumber = index + 1;
          const active = starNumber <= displayValue;
          return (
            <button
              key={starNumber}
              type="button"
              role="radio"
              aria-checked={value === starNumber}
              aria-label={`Rate ${starNumber} out of ${max} stars`}
              onMouseEnter={() => setHoverValue(starNumber)}
              onClick={() => onChange?.(starNumber)}
              className="rounded p-0.5 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
            >
              <Star
                className={cn(
                  iconSizes[size],
                  active
                    ? "fill-amber-400 text-amber-400"
                    : "fill-transparent text-slate-300"
                )}
              />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`Rated ${value.toFixed(1)} out of ${max} stars`}
    >
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: max }, (_, index) => {
          const starNumber = index + 1;
          const filled = value >= starNumber - 0.25;
          return (
            <Star
              key={starNumber}
              className={cn(
                iconSizes[size],
                filled
                  ? "fill-amber-400 text-amber-400"
                  : "fill-transparent text-slate-300"
              )}
            />
          );
        })}
      </div>
      {showValue ? (
        <span className="ml-1 text-xs font-medium text-[var(--ink-muted)]">
          {value.toFixed(1)}
        </span>
      ) : null}
      {count !== undefined ? (
        <span className="text-xs text-[var(--ink-subtle)]">({count})</span>
      ) : null}
    </div>
  );
}
