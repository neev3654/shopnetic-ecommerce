import { Badge, type BadgeProps } from "@/components/ui/Badge";
import { getStatusLabel, type OrderStatus } from "@/lib/order-status";

export interface StatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

const statusVariants: Record<OrderStatus, BadgeProps["variant"]> = {
  PENDING: "warning",
  CONFIRMED: "primary",
  SHIPPED: "primary",
  DELIVERED: "success",
  CANCELLED: "default",
  REJECTED: "danger",
  RETURN_REQUESTED: "warning",
  RETURNED: "outline",
  RETURN_REJECTED: "danger",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge variant={statusVariants[status]} className={className}>
      {getStatusLabel(status)}
    </Badge>
  );
}
