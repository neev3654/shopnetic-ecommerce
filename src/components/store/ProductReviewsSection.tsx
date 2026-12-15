import { CheckCircle2, MessageSquare } from "lucide-react";
import { Badge, Card, CardContent, StarRating } from "@/components/ui";
import { getCachedProductReviews } from "@/lib/cache/catalog.cache";
import { formatDate } from "@/lib/utils";

export interface ProductReviewsSectionProps {
  productId: string;
  averageRating: number;
  numReviews: number;
}

export async function ProductReviewsSection({
  productId,
  averageRating,
  numReviews,
}: ProductReviewsSectionProps) {
  const result = await getCachedProductReviews(productId, 1, 10);

  return (
    <section aria-labelledby="reviews-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="reviews-heading"
            className="text-xl font-bold tracking-tight text-[var(--ink)]"
          >
            Customer Reviews
          </h2>
          <p className="mt-0.5 text-sm text-[var(--ink-subtle)]">
            Reviews can only be submitted by customers after an order is delivered.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <StarRating value={averageRating} showValue count={numReviews} />
        </div>
      </div>

      {result.items.length === 0 ? (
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
              Verified buyers can leave a review from their delivered order page.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {result.items.map((review) => (
            <Card key={review._id}>
              <CardContent className="space-y-2 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--ink)]">
                      {review.user.name}
                    </span>
                    {review.verifiedPurchase ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Verified Purchase
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-xs text-[var(--ink-subtle)]">
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                <StarRating value={review.rating} size="sm" />
                <p className="text-sm leading-6 text-[var(--ink-muted)]">
                  {review.comment}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
