import Link from "next/link";
import { connection } from "next/server";
import { Lock, MessageSquare, ShieldAlert, Star } from "lucide-react";
import { OwnReviewCard } from "@/components/store/OwnReviewCard";
import { ProductReviewsListClient } from "@/components/store/ProductReviewsListClient";
import { ReviewForm } from "@/components/store/ReviewForm";
import { Card, CardContent, StarRating } from "@/components/ui";
import { getOptionalUser } from "@/lib/auth-helpers";
import {
  getCachedProductReviews,
  getCachedReviewBreakdown,
  getUserReviewForProduct,
} from "@/lib/cache/catalog.cache";
import { canUserReview } from "@/lib/services/review.service";

export interface ProductReviewsSectionProps {
  productId: string;
  averageRating: number;
  numReviews: number;
}

const REVIEWS_PAGE_SIZE = 5;

export async function ProductReviewsSection({
  productId,
  averageRating,
  numReviews,
}: ProductReviewsSectionProps) {
  const [reviewsResult, breakdown] = await Promise.all([
    getCachedProductReviews(productId, 1, REVIEWS_PAGE_SIZE),
    getCachedReviewBreakdown(productId),
  ]);

  await connection();
  const user = await getOptionalUser();

  const eligibility = user ? await canUserReview(user.id, productId) : null;
  const ownReview =
    user && eligibility?.alreadyReviewed
      ? await getUserReviewForProduct(user.id, productId)
      : null;

  const loginHref = `/login?callbackUrl=${encodeURIComponent(`/products/${productId}`)}`;

  return (
    <section aria-labelledby="reviews-heading" className="space-y-6">
      <div>
        <h2
          id="reviews-heading"
          className="text-xl font-bold tracking-tight text-[var(--ink)]"
        >
          Customer Reviews
        </h2>
        <p className="mt-0.5 text-sm text-[var(--ink-subtle)]">
          Verified feedback from customers who received this product.
        </p>
      </div>

      {/* Average Rating + 5★ to 1★ Breakdown */}
      <Card>
        <CardContent className="grid gap-6 p-5 sm:grid-cols-12 sm:items-center">
          <div className="space-y-1.5 sm:col-span-4">
            <p className="text-3xl font-bold text-[var(--ink)]">
              {numReviews > 0 ? averageRating.toFixed(1) : "0.0"}
              <span className="text-base font-normal text-[var(--ink-subtle)]">
                {" "}
                / 5
              </span>
            </p>
            <StarRating value={averageRating} size="md" />
            <p className="text-xs text-[var(--ink-subtle)]">
              Based on {numReviews} verified review{numReviews === 1 ? "" : "s"}
            </p>
          </div>

          <div className="space-y-1.5 sm:col-span-8">
            {breakdown.map((row) => {
              const percentage =
                numReviews > 0 ? Math.round((row.count / numReviews) * 100) : 0;
              return (
                <div
                  key={row.stars}
                  className="flex items-center gap-2.5 text-xs text-[var(--ink-muted)]"
                >
                  <span className="flex w-10 shrink-0 items-center justify-end gap-0.5 font-medium">
                    {row.stars}
                    <Star
                      className="h-3 w-3 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right text-[var(--ink-subtle)]">
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Review Form / Buyer Eligibility Status / Own Review */}
      {!user ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-2.5 text-sm text-[var(--ink-muted)]">
              <Lock className="h-4 w-4 shrink-0 text-[var(--ink-subtle)]" aria-hidden="true" />
              <span>Log in to review this product.</span>
            </div>
            <Link
              href={loginHref}
              className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)] transition-colors"
            >
              Log in to review
            </Link>
          </CardContent>
        </Card>
      ) : eligibility?.canReview ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            <h3 className="text-base font-semibold text-[var(--ink)]">
              Write a Review
            </h3>
            <ReviewForm productId={productId} mode="create" />
          </CardContent>
        </Card>
      ) : eligibility?.alreadyReviewed && ownReview ? (
        <div className="space-y-3">
          <p className="text-xs font-medium text-[var(--ink-subtle)]">
            You have already reviewed this product. You can edit or delete your review below.
          </p>
          <OwnReviewCard review={ownReview} />
        </div>
      ) : (
        <Card>
          <CardContent className="flex items-center gap-2.5 p-4 text-sm text-[var(--ink-muted)] sm:p-5">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-[var(--ink-subtle)]"
              aria-hidden="true"
            />
            <span>Only customers who received this product can review it.</span>
          </CardContent>
        </Card>
      )}

      {/* Existing Reviews List */}
      {reviewsResult.total === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <MessageSquare
              className="mb-2 h-8 w-8 text-[var(--ink-subtle)]"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--ink)]">
              No reviews yet
            </p>
            <p className="mt-1 text-xs text-[var(--ink-subtle)]">
              Be the first customer with a delivered order to review this product.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ProductReviewsListClient
          productId={productId}
          initialItems={reviewsResult.items}
          initialPage={reviewsResult.page}
          totalPages={reviewsResult.totalPages}
          limit={REVIEWS_PAGE_SIZE}
          excludeReviewId={ownReview?._id}
        />
      )}
    </section>
  );
}
