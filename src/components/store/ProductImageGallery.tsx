"use client";

import { useState } from "react";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductImageGalleryProps {
  images: string[];
  name: string;
}

export function ProductImageGallery({ images, name }: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeImages = images.filter((src) => Boolean(src?.trim()));
  const selectedSrc = safeImages[activeIndex] ?? safeImages[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-muted)]">
        {selectedSrc ? (
          <Image
            src={selectedSrc}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
            <ShoppingBag className="h-14 w-14" aria-hidden="true" />
          </div>
        )}
      </div>

      {safeImages.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {safeImages.map((src, index) => {
            const active = index === activeIndex;
            return (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View image ${index + 1} of ${safeImages.length}`}
                aria-pressed={active}
                className={cn(
                  "relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border-2 bg-[var(--surface-muted)] transition-colors cursor-pointer",
                  active
                    ? "border-[var(--primary)]"
                    : "border-[var(--border)] hover:border-[var(--border-strong)]"
                )}
              >
                <Image
                  src={src}
                  alt={`${name} thumbnail ${index + 1}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
