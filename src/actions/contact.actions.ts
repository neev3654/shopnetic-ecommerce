"use server";

import crypto from "node:crypto";
import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { contactSchema } from "@/lib/validations/contact";

function toPlainContactInput(rawInput: unknown): unknown {
  if (rawInput instanceof FormData) {
    return {
      name: String(rawInput.get("name") ?? ""),
      email: String(rawInput.get("email") ?? ""),
      subject: String(rawInput.get("subject") ?? ""),
      message: String(rawInput.get("message") ?? ""),
    };
  }
  return rawInput;
}

/**
 * Validates customer support inquiries on the server and returns a simulated
 * confirmation reference without requiring external email service credentials.
 */
export async function submitContactAction(
  rawInput: unknown
): Promise<ActionResult<{ referenceId: string }>> {
  try {
    const parsed = contactSchema.safeParse(toPlainContactInput(rawInput));
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    const referenceId = `INQ-${suffix}`;

    return actionSuccess(
      `Thanks, ${parsed.data.name}! Your inquiry has been received (Reference ${referenceId}).`,
      { referenceId }
    );
  } catch (error) {
    return actionError(error, "Unable to send your message right now.");
  }
}
