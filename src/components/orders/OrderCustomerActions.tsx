"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, XCircle } from "lucide-react";
import { cancelOrderAction, requestReturnAction } from "@/actions/order.actions";
import { Button, ConfirmDialog, toast } from "@/components/ui";
import { getAllowedTransitions, type OrderStatus } from "@/lib/order-status";

export interface OrderCustomerActionsProps {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  deliveredAt?: string;
  returnDaysRemaining?: number;
}

export function OrderCustomerActions({
  orderId,
  orderNumber,
  status,
  deliveredAt,
  returnDaysRemaining = 0,
}: OrderCustomerActionsProps) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [returnPending, setReturnPending] = useState(false);

  const allowedTransitions = getAllowedTransitions(
    { status, deliveredAt },
    "USER"
  );
  const canCancel = allowedTransitions.includes("CANCELLED");
  const canReturn = allowedTransitions.includes("RETURN_REQUESTED");

  const handleCancelConfirm = async (reason: string) => {
    setCancelPending(true);
    try {
      const res = await cancelOrderAction(orderId, { reason });
      if (!res.success) {
        toast.error(res.message || "Could not cancel order.");
        return;
      }
      toast.success(res.message || `Order ${orderNumber} cancelled.`);
      setCancelOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to cancel this order right now.");
    } finally {
      setCancelPending(false);
    }
  };

  const handleReturnConfirm = async (reason: string) => {
    setReturnPending(true);
    try {
      const res = await requestReturnAction(orderId, { reason });
      if (!res.success) {
        toast.error(res.message || "Could not submit return request.");
        return;
      }
      toast.success(res.message || "Return request submitted.");
      setReturnOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to submit return request right now.");
    } finally {
      setReturnPending(false);
    }
  };

  if (!canCancel && !canReturn && status !== "DELIVERED") {
    return null;
  }

  return (
    <div className="space-y-3">
      {status === "DELIVERED" ? (
        <p className="text-xs text-[var(--ink-subtle)]">
          {canReturn
            ? returnDaysRemaining > 1
              ? `${returnDaysRemaining} days left in your 7-day return window.`
              : returnDaysRemaining === 1
                ? "1 day left in your 7-day return window."
                : "Last hours remaining in your 7-day return window."
            : "The 7-day return window for this delivered order has ended."}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {canCancel ? (
          <Button
            type="button"
            variant="danger"
            onClick={() => setCancelOpen(true)}
            disabled={cancelPending || returnPending}
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Cancel Order
          </Button>
        ) : null}

        {canReturn ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setReturnOpen(true)}
            disabled={cancelPending || returnPending}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Request Return
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelConfirm}
        title={`Cancel Order ${orderNumber}`}
        description="Cancelling immediately restores item stock. Please share a brief reason (minimum 5 characters)."
        confirmLabel="Confirm Cancellation"
        confirmVariant="danger"
        requireReason
        minReasonLength={5}
        reasonLabel="Cancellation Reason"
        reasonPlaceholder="Changed mind / ordered wrong variant..."
        loading={cancelPending}
      />

      <ConfirmDialog
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        onConfirm={handleReturnConfirm}
        title={`Request Return for ${orderNumber}`}
        description="Returns may be requested within 7 days of delivery. Please describe the issue in at least 10 characters."
        confirmLabel="Submit Return Request"
        confirmVariant="primary"
        requireReason
        minReasonLength={10}
        reasonLabel="Return Reason"
        reasonPlaceholder="Describe item condition or reason for return..."
        loading={returnPending}
      />
    </div>
  );
}
