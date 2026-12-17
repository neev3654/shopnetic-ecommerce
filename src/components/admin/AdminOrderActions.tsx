"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  PackageCheck,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";
import { adminUpdateOrderStatusAction } from "@/actions/order.actions";
import { Button, ConfirmDialog, toast } from "@/components/ui";
import {
  getAllowedTransitions,
  isTerminalStatus,
  requiresReason,
  restoresStock,
  type OrderStatus,
} from "@/lib/order-status";

export interface AdminOrderActionsProps {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  deliveredAt?: string;
}

interface ActionMeta {
  label: string;
  variant: "primary" | "secondary" | "outline" | "danger";
  dialogTitle?: string;
  dialogDescription?: string;
  confirmLabel?: string;
  confirmVariant?: "primary" | "danger";
  reasonLabel?: string;
  reasonPlaceholder?: string;
  icon: typeof CheckCircle2;
}

const TRANSITION_META: Partial<Record<OrderStatus, ActionMeta>> = {
  CONFIRMED: {
    label: "Confirm Order",
    variant: "primary",
    icon: CheckCircle2,
  },
  SHIPPED: {
    label: "Mark Shipped",
    variant: "primary",
    icon: Truck,
  },
  DELIVERED: {
    label: "Mark Delivered",
    variant: "primary",
    icon: PackageCheck,
  },
  REJECTED: {
    label: "Reject Order",
    variant: "danger",
    dialogTitle: "Reject Order",
    dialogDescription:
      "Rejecting this order restores all reserved product stock. A clear reason is required for the audit log.",
    confirmLabel: "Reject Order",
    confirmVariant: "danger",
    reasonLabel: "Rejection Reason",
    reasonPlaceholder: "e.g., Unserviceable PIN code or suspected duplicate COD order...",
    icon: XCircle,
  },
  CANCELLED: {
    label: "Cancel Order",
    variant: "outline",
    dialogTitle: "Cancel Order (Admin)",
    dialogDescription:
      "Cancelling this order restores product stock back to inventory. Please document why it was cancelled.",
    confirmLabel: "Cancel Order",
    confirmVariant: "danger",
    reasonLabel: "Cancellation Reason",
    reasonPlaceholder: "e.g., Customer requested cancellation via support...",
    icon: Ban,
  },
  RETURNED: {
    label: "Approve Return",
    variant: "primary",
    dialogTitle: "Approve Return & Refund",
    dialogDescription:
      "Approving this return restores product stock and records a negative REFUND entry in the revenue ledger.",
    confirmLabel: "Approve Return",
    confirmVariant: "primary",
    reasonLabel: "Approval Note",
    reasonPlaceholder: "e.g., Returned item inspected and received in good condition...",
    icon: RotateCcw,
  },
  RETURN_REJECTED: {
    label: "Reject Return",
    variant: "danger",
    dialogTitle: "Reject Return Request",
    dialogDescription:
      "The return request will be closed without restoring stock or issuing a refund.",
    confirmLabel: "Reject Return",
    confirmVariant: "danger",
    reasonLabel: "Rejection Reason",
    reasonPlaceholder: "e.g., Item damaged by misuse or missing accessories...",
    icon: XCircle,
  },
};

export function AdminOrderActions({
  orderId,
  orderNumber,
  status,
  deliveredAt,
}: AdminOrderActionsProps) {
  const router = useRouter();
  const [pendingTarget, setPendingTarget] = useState<OrderStatus | null>(null);
  const [dialogTarget, setDialogTarget] = useState<OrderStatus | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const allowedTransitions = getAllowedTransitions(
    { status, deliveredAt },
    "ADMIN"
  );

  const submitTransition = async (to: OrderStatus, reason?: string) => {
    if (pendingTarget) return;

    setPendingTarget(to);
    setActionError(null);

    try {
      const result = await adminUpdateOrderStatusAction(orderId, {
        status: to,
        ...(reason ? { reason } : {}),
      });

      if (!result.success) {
        const message =
          result.fieldErrors?.reason?.[0] ||
          result.message ||
          "Order status could not be updated.";
        setActionError(message);
        toast.error(message);
        setDialogTarget(null);
        router.refresh();
        return;
      }

      toast.success(
        result.message || `Order ${orderNumber} updated successfully.`
      );
      setDialogTarget(null);
      router.refresh();
    } catch {
      const fallback = "Unable to update order status right now. Please try again.";
      setActionError(fallback);
      toast.error(fallback);
      setDialogTarget(null);
      router.refresh();
    } finally {
      setPendingTarget(null);
    }
  };

  const activeDialogMeta = dialogTarget ? TRANSITION_META[dialogTarget] : undefined;

  return (
    <div className="space-y-3">
      {allowedTransitions.length === 0 ? (
        <p className="text-xs font-medium text-[var(--ink-subtle)]">
          {isTerminalStatus(status)
            ? "This order is in a terminal status. No further actions are available."
            : status === "DELIVERED"
              ? "Delivered. Only the customer can initiate a return within 7 days of delivery."
              : "No admin status actions are currently available."}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          {allowedTransitions.map((nextStatus) => {
            const meta = TRANSITION_META[nextStatus];
            if (!meta) return null;

            const Icon = meta.icon;
            const needsDialog = requiresReason(nextStatus);
            const isBusy = pendingTarget !== null;

            return (
              <Button
                key={nextStatus}
                type="button"
                variant={meta.variant}
                size="sm"
                loading={pendingTarget === nextStatus}
                disabled={isBusy}
                onClick={() => {
                  if (needsDialog) {
                    setActionError(null);
                    setDialogTarget(nextStatus);
                  } else {
                    void submitTransition(nextStatus);
                  }
                }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {meta.label}
              </Button>
            );
          })}
        </div>
      )}

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {dialogTarget && activeDialogMeta ? (
        <ConfirmDialog
          open={true}
          onClose={() => {
            if (!pendingTarget) setDialogTarget(null);
          }}
          onConfirm={(reason) => submitTransition(dialogTarget, reason)}
          title={`${activeDialogMeta.dialogTitle ?? activeDialogMeta.label} (${orderNumber})`}
          description={
            activeDialogMeta.dialogDescription ??
            (restoresStock(dialogTarget)
              ? "This action restores inventory stock and requires a reason."
              : "A clear reason is required.")
          }
          confirmLabel={activeDialogMeta.confirmLabel ?? "Confirm"}
          confirmVariant={activeDialogMeta.confirmVariant ?? "danger"}
          requireReason={true}
          minReasonLength={5}
          reasonLabel={activeDialogMeta.reasonLabel ?? "Reason"}
          reasonPlaceholder={
            activeDialogMeta.reasonPlaceholder ?? "Enter a reason (min 5 characters)..."
          }
          loading={pendingTarget === dialogTarget}
        />
      ) : null}
    </div>
  );
}
