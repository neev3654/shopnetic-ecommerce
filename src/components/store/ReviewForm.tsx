"use client";

import { useActionState, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { addReviewAction, updateReviewAction } from "@/actions/review.actions";
import { Button, FormField, StarRating, Textarea, toast } from "@/components/ui";
import type { ActionResult } from "@/lib/api-response";
import type { SerializedReview } from "@/lib/services/review.service";
import { reviewSchema } from "@/lib/validations/review";

type ReviewField = "rating" | "comment";
type FieldErrors = Partial<Record<ReviewField, string[]>>;

export interface ReviewFormProps {
  productId: string;
  mode?: "create" | "edit";
  reviewId?: string;
  initialRating?: number;
  initialComment?: string;
  onCancel?: () => void;
  onSuccess?: () => void;
}

function SubmitReviewButton({ mode }: { mode: "create" | "edit" }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" size="md" loading={pending}>
      {pending
        ? mode === "edit"
          ? "Updating..."
          : "Submitting..."
        : mode === "edit"
          ? "Save Changes"
          : "Submit Review"}
    </Button>
  );
}

export function ReviewForm({
  productId,
  mode = "create",
  reviewId,
  initialRating = 0,
  initialComment = "",
  onCancel,
  onSuccess,
}: ReviewFormProps) {
  const router = useRouter();
  const ratingErrorId = useId();

  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientBanner, setClientBanner] = useState<string | null>(null);
  const [editedFields, setEditedFields] = useState<Set<ReviewField>>(
    () => new Set()
  );

  const [serverState, formAction] = useActionState(
    async (
      _prev: ActionResult<SerializedReview> | null,
      formData: FormData
    ): Promise<ActionResult<SerializedReview>> => {
      const payload = {
        rating: Number(formData.get("rating") ?? 0),
        comment: String(formData.get("comment") ?? ""),
      };

      const res =
        mode === "edit" && reviewId
          ? await updateReviewAction(reviewId, payload)
          : await addReviewAction(productId, payload);

      if (res.success) {
        toast.success(
          res.message ||
            (mode === "edit" ? "Review updated!" : "Review submitted!")
        );
        if (mode === "create") {
          setRating(0);
          setComment("");
        }
        router.refresh();
        onSuccess?.();
      } else {
        toast.error(res.message || "Could not save review.");
      }

      return res;
    },
    null
  );

  function markEdited(field: ReviewField) {
    if (clientBanner) setClientBanner(null);
    if (clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setEditedFields((prev) => {
      if (prev.has(field)) return prev;
      const next = new Set(prev);
      next.add(field);
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const parsed = reviewSchema.safeParse({ rating, comment });
    if (!parsed.success) {
      event.preventDefault();
      const flattened = parsed.error.flatten().fieldErrors;
      setClientErrors({
        rating: flattened.rating,
        comment: flattened.comment,
      });
      setClientBanner("Please select a star rating and enter your review.");
      return;
    }

    setClientErrors({});
    setClientBanner(null);
    setEditedFields(new Set());
  }

  function getFieldError(field: ReviewField): string | undefined {
    const clientMsg = clientErrors[field]?.[0];
    if (clientMsg) return clientMsg;
    if (editedFields.has(field)) return undefined;
    return serverState?.fieldErrors?.[field]?.[0];
  }

  const ratingError = getFieldError("rating");
  const commentError = getFieldError("comment");
  const serverBanner =
    serverState && !serverState.success ? serverState.message : null;
  const activeErrorBanner = clientBanner ?? serverBanner;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverState?.success ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{serverState.message}</span>
        </div>
      ) : null}

      {activeErrorBanner ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeErrorBanner}</span>
        </div>
      ) : null}

      <input type="hidden" name="rating" value={rating} />

      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-[var(--ink)]">
          Rating <span className="text-[var(--danger)]">*</span>
        </span>
        <div className="flex items-center gap-3">
          <StarRating
            value={rating}
            interactive
            size="lg"
            onChange={(val) => {
              setRating(val);
              markEdited("rating");
            }}
            aria-describedby={ratingError ? ratingErrorId : undefined}
          />
          <span className="text-xs text-[var(--ink-subtle)]">
            {rating > 0 ? `${rating} out of 5 stars` : "Select stars"}
          </span>
        </div>
        {ratingError ? (
          <p
            id={ratingErrorId}
            role="alert"
            className="text-xs font-medium text-[var(--danger)]"
          >
            {ratingError}
          </p>
        ) : null}
      </div>

      <FormField
        label="Your Review"
        required
        hint="Share product quality, fit, or experience (5–1000 characters)."
        error={commentError}
      >
        <Textarea
          name="comment"
          rows={3}
          placeholder="Write your honest feedback..."
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            markEdited("comment");
          }}
        />
      </FormField>

      <div className="flex flex-wrap items-center gap-2.5">
        <SubmitReviewButton mode={mode} />
        {onCancel ? (
          <Button type="button" variant="outline" size="md" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
