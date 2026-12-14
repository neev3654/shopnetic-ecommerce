import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  totalPages: number;
  buildHref?: (page: number) => string;
  onPageChange?: (page: number) => void;
  className?: string;
}

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function Pagination({
  page,
  totalPages,
  buildHref,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const items = getPageNumbers(page, totalPages);
  const prevPage = Math.max(1, page - 1);
  const nextPage = Math.min(totalPages, page + 1);

  const renderControl = (
    targetPage: number,
    label: string,
    disabled: boolean,
    isCurrent = false,
    content?: React.ReactNode
  ) => {
    const baseClasses = cn(
      "inline-flex h-9 min-w-9 items-center justify-center rounded-[var(--radius-md)] border px-2.5 text-sm font-medium transition-colors",
      isCurrent
        ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]",
      disabled && "pointer-events-none opacity-45"
    );

    if (buildHref && !disabled) {
      return (
        <Link
          href={buildHref(targetPage)}
          aria-label={label}
          aria-current={isCurrent ? "page" : undefined}
          className={baseClasses}
        >
          {content ?? targetPage}
        </Link>
      );
    }

    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-current={isCurrent ? "page" : undefined}
        onClick={() => onPageChange?.(targetPage)}
        className={cn(baseClasses, !disabled && "cursor-pointer")}
      >
        {content ?? targetPage}
      </button>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-wrap items-center justify-center gap-1.5", className)}
    >
      {renderControl(
        prevPage,
        "Previous page",
        page <= 1,
        false,
        <ChevronLeft className="h-4 w-4" />
      )}
      {items.map((item, idx) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${idx}`}
            aria-hidden="true"
            className="px-2 text-sm text-[var(--ink-subtle)]"
          >
            ...
          </span>
        ) : (
          <span key={item}>
            {renderControl(item, `Page ${item}`, false, item === page)}
          </span>
        )
      )}
      {renderControl(
        nextPage,
        "Next page",
        page >= totalPages,
        false,
        <ChevronRight className="h-4 w-4" />
      )}
    </nav>
  );
}
