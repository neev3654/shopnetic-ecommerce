import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { z, ZodError, type ZodType } from "zod";
import { AuthError } from "@/lib/auth-helpers";

export type FieldErrors = Record<string, string[]>;

export interface ActionResult<T = void> {
  success: boolean;
  message: string;
  fieldErrors?: FieldErrors;
  data?: T;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly fieldErrors?: FieldErrors;

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    fieldErrors?: FieldErrors
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export class MalformedJsonError extends AppError {
  constructor(message = "Malformed JSON request body") {
    super(message, 400, "MALFORMED_JSON");
    this.name = "MalformedJsonError";
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", fieldErrors?: FieldErrors) {
    super(message, 400, "VALIDATION_ERROR", fieldErrors);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "NOT_FOUND");
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists") {
    super(message, 409, "CONFLICT");
    this.name = "ConflictError";
  }
}

export function extractFieldErrors(error: ZodError): FieldErrors {
  const flattened = z.flattenError(error);
  const result: FieldErrors = {};

  for (const [key, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages;
    }
  }

  if (flattened.formErrors.length > 0) {
    result._form = flattened.formErrors;
  }

  return result;
}

/**
 * Parses and Zod-validates a JSON request body, separating malformed JSON (400)
 * from schema validation errors (400 with fieldErrors).
 */
export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new MalformedJsonError();
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError(
      "Validation failed",
      extractFieldErrors(parsed.error)
    );
  }

  return parsed.data;
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function created<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 });
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function apiError(
  message: string,
  status = 400,
  code = "ERROR",
  fieldErrors?: FieldErrors
): NextResponse {
  return NextResponse.json(
    {
      error: message,
      code,
      ...(fieldErrors && Object.keys(fieldErrors).length > 0
        ? { fieldErrors }
        : {}),
    },
    { status }
  );
}

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function isMongooseCastError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "CastError"
  );
}

export function handleApiError(error: unknown): NextResponse {
  unstable_rethrow(error);

  if (error instanceof AuthError) {
    return apiError(error.message, error.statusCode, error.code);
  }

  if (error instanceof AppError) {
    return apiError(
      error.message,
      error.statusCode,
      error.code,
      error.fieldErrors
    );
  }

  if (error instanceof ZodError) {
    return apiError(
      "Validation failed",
      400,
      "VALIDATION_ERROR",
      extractFieldErrors(error)
    );
  }

  if (isMongoDuplicateKeyError(error)) {
    return apiError("Resource already exists", 409, "CONFLICT");
  }

  if (isMongooseCastError(error)) {
    return apiError("Invalid identifier", 400, "BAD_REQUEST");
  }

  console.error("Unhandled API error:", error);
  return apiError("Internal server error", 500, "INTERNAL_ERROR");
}

export function actionSuccess<T = void>(
  message: string,
  data?: T
): ActionResult<T> {
  return data === undefined
    ? { success: true, message }
    : { success: true, message, data };
}

export function actionValidationError(
  error: ZodError,
  message = "Please check the highlighted fields"
): ActionResult<never> {
  return {
    success: false,
    message,
    fieldErrors: extractFieldErrors(error),
  };
}

export function actionError(
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again."
): ActionResult<never> {
  unstable_rethrow(error);

  if (error instanceof AuthError || error instanceof AppError) {
    return {
      success: false,
      message: error.message,
      ...(error instanceof AppError && error.fieldErrors
        ? { fieldErrors: error.fieldErrors }
        : {}),
    };
  }

  if (error instanceof ZodError) {
    return actionValidationError(error);
  }

  if (isMongoDuplicateKeyError(error)) {
    return {
      success: false,
      message: "A record with this value already exists.",
    };
  }

  if (isMongooseCastError(error)) {
    return {
      success: false,
      message: "Invalid identifier provided.",
    };
  }

  console.error("Unhandled server action error:", error);
  return {
    success: false,
    message: fallbackMessage,
  };
}
