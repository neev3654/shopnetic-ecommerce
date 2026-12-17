"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { adminDeleteReviewAction } from "@/actions/review.actions";
import { Button, ConfirmDialog, toast } from "@/components/ui";

export interface AdminReviewDeleteButtonProps {
  reviewId: string;
  productName: string;
  reviewerName: string;
}

export function AdminReviewDeleteButton({
  reviewId,
  productName,
  reviewerName,
}: AdminReviewDeleteButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const handleConfirm = async () => {
    if (pending) return;
    setPending(true);
    try {
      const result = await adminDeleteReviewAction(reviewId);
      if (!result.success) {
        toast.error(result.message || "Could not remove review.");
        setOpen(false);
        return;
      }

      toast.success(result.message || "Review deleted and product rating updated.");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to delete this review right now.");
      setOpen(false);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="danger"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={`Delete review by ${reviewerName} for ${productName}`}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        Delete
      </Button>

      <ConfirmDialog
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        onConfirm={() => handleConfirm()}
        title={`Remove review by ${reviewerName}?`}
        description={`Deleting this review for "${productName}" permanently removes it and automatically recalculates the product's average rating and review count.`}
        confirmLabel="Remove Review"
        confirmVariant="danger"
        requireReason={false}
        loading={pending}
      />
    </>
  );
}
