"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "primary" | "danger";
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  minReasonLength?: number;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "danger",
  requireReason = true,
  reasonLabel = "Reason",
  reasonPlaceholder = "Please provide a clear reason...",
  minReasonLength = 5,
  loading = false,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleClose = () => {
    setReason("");
    setError(undefined);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = reason.trim();
    if (requireReason && trimmed.length < minReasonLength) {
      setError(`Reason must be at least ${minReasonLength} characters.`);
      return;
    }

    setError(undefined);
    await onConfirm(trimmed);
    setReason("");
  };

  return (
    <Modal open={open} onClose={handleClose} title={title} description={description} size="sm">
      <div className="space-y-4">
        {requireReason ? (
          <FormField
            label={reasonLabel}
            required
            error={error}
          >
            <Textarea
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (error) setError(undefined);
              }}
              placeholder={reasonPlaceholder}
              rows={3}
              disabled={loading}
            />
          </FormField>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            loading={loading}
            onClick={() => void handleSubmit()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
