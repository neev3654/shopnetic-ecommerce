import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { MessageSquare } from "lucide-react";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { AdminReviewDeleteButton } from "@/components/admin/AdminReviewDeleteButton";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import {
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Skeleton,
  StarRating,
} from "@/components/ui";
import { listAdminReviews } from "@/lib/services/review.service";
import { firstQueryParam, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin Reviews",
};

function buildAdminReviewsHref(page: number): string {
  return page > 1 ? `/admin/reviews?page=${page}` : "/admin/reviews";
}

function AdminReviewsFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-52" />
      <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function AdminReviewsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [guard, rawParams] = await Promise.all([
    guardAdminSection("/admin/reviews"),
    searchParams,
  ]);
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  const rawPage = Number(firstQueryParam(rawParams.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const reviewsResult = await listAdminReviews({ page, limit: 20 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            Reviews Moderation
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Deleting a review recalculates the product rating and review count automatically.
          </p>
        </div>

        <p className="text-sm text-[var(--ink-subtle)]">
          Showing{" "}
          <strong className="text-[var(--ink)]">
            {reviewsResult.items.length}
          </strong>{" "}
          of{" "}
          <strong className="text-[var(--ink)]">{reviewsResult.total}</strong>{" "}
          reviews
        </p>
      </div>

      {reviewsResult.items.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
          title="No reviews submitted yet"
          description="Verified buyer reviews will appear here for moderation."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-subtle)]">
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Rating</th>
                    <th className="px-4 py-3 font-medium">Comment</th>
                    <th className="px-4 py-3 font-medium">Submitted</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {reviewsResult.items.map((review) => (
                    <tr
                      key={review._id}
                      className="transition-colors hover:bg-[var(--surface-muted)]/60"
                    >
                      <td className="px-4 py-3.5 align-top">
                        {review.product._id ? (
                          <Link
                            href={`/products/${review.product._id}`}
                            className="font-semibold text-cyan-700 hover:underline"
                          >
                            {review.product.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-[var(--ink-muted)]">
                            {review.product.name}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[var(--ink)]">
                          {review.user.name}
                        </p>
                        {review.user.email ? (
                          <p className="text-xs text-[var(--ink-subtle)]">
                            {review.user.email}
                          </p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top">
                        <StarRating value={review.rating} size="sm" />
                      </td>
                      <td className="max-w-md px-4 py-3.5 align-top text-[var(--ink-muted)]">
                        <p className="line-clamp-3">{review.comment}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-[var(--ink-subtle)]">
                        {formatDateTime(review.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                        <AdminReviewDeleteButton
                          reviewId={review._id}
                          productName={review.product.name}
                          reviewerName={review.user.name}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Pagination
        page={reviewsResult.page}
        totalPages={reviewsResult.totalPages}
        buildHref={(targetPage) => buildAdminReviewsHref(targetPage)}
      />
    </div>
  );
}

export default function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminReviewsFallback />}>
      <AdminReviewsContent searchParams={searchParams} />
    </Suspense>
  );
}
