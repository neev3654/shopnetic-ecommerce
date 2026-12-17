"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteProductAction } from "@/actions/product.actions";
import { Button, ConfirmDialog, toast } from "@/components/ui";

export interface AdminProductDeleteButtonProps {
  productId: string;
  productName: string;
}

export function AdminProductDeleteButton({
  productId,
  productName,
}: AdminProductDeleteButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const handleConfirm = async () => {
    if (pending) return;
    setPending(true);
    try {
      const result = await deleteProductAction(productId);
      if (!result.success) {
        toast.error(result.message || "Could not delete product.");
        setOpen(false);
        return;
      }

      toast.success(result.message);
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Unable to delete this product right now.");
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
        aria-label={`Delete ${productName}`}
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
        title={`Delete "${productName}"?`}
        description="Products referenced by existing orders are deactivated (soft deleted) and hidden from the storefront instead of being permanently removed. Products without order history are permanently deleted."
        confirmLabel="Delete Product"
        confirmVariant="danger"
        requireReason={false}
        loading={pending}
      />
    </>
  );
}
