"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { deleteReviewAction } from "@/actions/review.actions";
import { ReviewCardBody } from "@/components/store/ReviewCardBody";
import { ReviewForm } from "@/components/store/ReviewForm";
import { Button, Card, CardContent, ConfirmDialog, toast } from "@/components/ui";
import type { SerializedReview } from "@/lib/services/review.service";

export interface OwnReviewCardProps {
  review: SerializedReview;
}

export function OwnReviewCard({ review }: OwnReviewCardProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      const res = await deleteReviewAction(review._id);
      if (!res.success) {
        toast.error(res.message || "Could not delete review.");
        return;
      }
      toast.success(res.message || "Review deleted.");
      setDeleteOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to delete your review right now.");
    } finally {
      setDeleting(false);
    }
  };

  if (editing) {
    return (
      <Card className="border-indigo-200">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <p className="text-sm font-semibold text-[var(--ink)]">
            Edit Your Review
          </p>
          <ReviewForm
            productId={review.product}
            mode="edit"
            reviewId={review._id}
            initialRating={review.rating}
            initialComment={review.comment}
            onCancel={() => setEditing(false)}
            onSuccess={() => setEditing(false)}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <ReviewCardBody
        review={review}
        badgeText="Your Review"
        className="border-indigo-200 bg-indigo-50/20"
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditing(true)}
              aria-label="Edit your review"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              aria-label="Delete your review"
              className="text-[var(--danger)] hover:bg-red-50 hover:text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </Button>
          </div>
        }
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete your review?"
        description="This will remove your review and update the product's average rating."
        confirmLabel="Delete Review"
        confirmVariant="danger"
        requireReason={false}
        loading={deleting}
      />
    </>
  );
}
