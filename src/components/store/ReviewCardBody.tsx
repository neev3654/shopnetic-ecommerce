import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Badge, Card, CardContent, StarRating } from "@/components/ui";
import type { SerializedReview } from "@/lib/services/review.service";
import { formatDate } from "@/lib/utils";

export interface ReviewCardBodyProps {
  review: SerializedReview;
  badgeText?: string;
  actions?: ReactNode;
  className?: string;
}

export function ReviewCardBody({
  review,
  badgeText,
  actions,
  className,
}: ReviewCardBodyProps) {
  return (
    <Card className={className}>
      <CardContent className="space-y-2.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[var(--ink)]">
              {review.user.name}
            </span>
            {badgeText ? <Badge variant="primary">{badgeText}</Badge> : null}
            {review.verifiedPurchase ? (
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Verified purchase
              </Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[var(--ink-subtle)]">
              {formatDate(review.createdAt)}
            </span>
            {actions}
          </div>
        </div>

        <StarRating value={review.rating} size="sm" />

        <p className="text-sm leading-6 text-[var(--ink-muted)] whitespace-pre-line">
          {review.comment}
        </p>
      </CardContent>
    </Card>
  );
}
