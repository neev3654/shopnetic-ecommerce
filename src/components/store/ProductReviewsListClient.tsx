"use client";

import { useState } from "react";
import { ReviewCardBody } from "@/components/store/ReviewCardBody";
import { Button, toast } from "@/components/ui";
import type { SerializedReview } from "@/lib/services/review.service";

export interface ProductReviewsListClientProps {
  productId: string;
  initialItems: SerializedReview[];
  initialPage: number;
  totalPages: number;
  limit: number;
  excludeReviewId?: string;
}

export function ProductReviewsListClient({
  productId,
  initialItems,
  initialPage,
  totalPages,
  limit,
  excludeReviewId,
}: ProductReviewsListClientProps) {
  const syncSignature = `${initialItems.map((r) => `${r._id}:${r.updatedAt}`).join("|")}::${totalPages}`;

  const [state, setState] = useState<{
    signature: string;
    items: SerializedReview[];
    page: number;
    maxPages: number;
  }>({
    signature: syncSignature,
    items: initialItems,
    page: initialPage,
    maxPages: totalPages,
  });
  const [loadingMore, setLoadingMore] = useState(false);

  if (state.signature !== syncSignature) {
    setState({
      signature: syncSignature,
      items: initialItems,
      page: initialPage,
      maxPages: totalPages,
    });
  }

  const visibleItems = excludeReviewId
    ? state.items.filter((item) => item._id !== excludeReviewId)
    : state.items;

  const hasMore = state.page < state.maxPages;

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);

    try {
      const nextPage = state.page + 1;
      const response = await fetch(
        `/api/products/${encodeURIComponent(productId)}/reviews?page=${nextPage}&limit=${limit}`,
        { cache: "no-store" }
      );

      if (!response.ok) {
        toast.error("Unable to load more reviews right now.");
        return;
      }

      const payload = (await response.json()) as {
        items?: SerializedReview[];
        page?: number;
        totalPages?: number;
      };

      const incoming = payload?.items ?? [];
      setState((prev) => {
        const seen = new Set(prev.items.map((r) => r._id));
        const merged = [...prev.items];
        for (const item of incoming) {
          if (!seen.has(item._id)) {
            seen.add(item._id);
            merged.push(item);
          }
        }
        return {
          signature: prev.signature,
          items: merged,
          page: payload?.page ?? nextPage,
          maxPages: payload?.totalPages ?? prev.maxPages,
        };
      });
    } catch {
      toast.error("Network error loading reviews.");
    } finally {
      setLoadingMore(false);
    }
  };

  if (visibleItems.length === 0 && !hasMore) {
    return null;
  }

  return (
    <div className="space-y-3">
      {visibleItems.map((review) => (
        <ReviewCardBody key={review._id} review={review} />
      ))}

      {hasMore ? (
        <div className="pt-2 text-center">
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={loadingMore}
            onClick={() => void handleLoadMore()}
          >
            {loadingMore ? "Loading..." : "Load more reviews"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
