"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError as NextAuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { getOptionalUser, sanitizeCallbackUrl } from "@/lib/auth-helpers";
import { connectToDatabase } from "@/lib/mongodb";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { User } from "@/models/User";

async function getClientIp(): Promise<string> {
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get("x-forwarded-for");
    if (forwarded) {
      return forwarded.split(",")[0]?.trim() || "unknown";
    }
    return hdrs.get("x-real-ip")?.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

function toPlainObject(input: unknown): Record<string, unknown> {
  if (input instanceof FormData) {
    return Object.fromEntries(input.entries());
  }
  if (typeof input === "object" && input !== null) {
    return input as Record<string, unknown>;
  }
  return {};
}

export async function registerAction(rawInput: unknown): Promise<ActionResult> {
  const existingSession = await getOptionalUser();
  if (existingSession) {
    return {
      success: false,
      message: "You are already signed in.",
    };
  }

  const parsed = registerSchema.safeParse(toPlainObject(rawInput));
  if (!parsed.success) {
    return actionValidationError(parsed.error);
  }

  const clientIp = await getClientIp();
  const rate = checkRateLimit(
    `register:${clientIp}:${parsed.data.email}`,
    5,
    15 * 60_000
  );
  if (!rate.allowed) {
    return {
      success: false,
      message: `Too many registration attempts. Please try again in ${rate.retryAfterSeconds}s.`,
    };
  }

  try {
    await connectToDatabase();

    const existingUser = await User.findOne({ email: parsed.data.email })
      .select("_id")
      .lean();

    if (existingUser) {
      return {
        success: false,
        message: "An account with this email already exists.",
        fieldErrors: {
          email: ["An account with this email already exists."],
        },
      };
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);

    await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      password: hashedPassword,
      role: "USER",
    });

    return actionSuccess("Account created successfully. Please sign in.");
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000
    ) {
      return {
        success: false,
        message: "An account with this email already exists.",
        fieldErrors: {
          email: ["An account with this email already exists."],
        },
      };
    }

    return actionError(error, "Unable to create your account right now.");
  }
}

export async function loginAction(rawInput: unknown): Promise<ActionResult> {
  const existingSession = await getOptionalUser();
  const payload = toPlainObject(rawInput);
  const safeCallbackUrl = sanitizeCallbackUrl(
    typeof payload.callbackUrl === "string" ? payload.callbackUrl : undefined,
    "/"
  );

  if (existingSession) {
    redirect(safeCallbackUrl);
  }

  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return actionValidationError(parsed.error);
  }

  const clientIp = await getClientIp();
  const rate = checkRateLimit(
    `login:${clientIp}:${parsed.data.email}`,
    10,
    15 * 60_000
  );
  if (!rate.allowed) {
    return {
      success: false,
      message: `Too many login attempts. Please try again in ${rate.retryAfterSeconds}s.`,
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof NextAuthError) {
      return {
        success: false,
        message: "Invalid email or password.",
      };
    }

    return actionError(error, "Unable to sign in right now. Please try again.");
  }

  redirect(safeCallbackUrl);
}

export async function logoutAction(): Promise<ActionResult> {
  await getOptionalUser();

  try {
    await signOut({ redirect: false });
  } catch (error) {
    return actionError(error, "Unable to sign out right now. Please try again.");
  }

  redirect("/login");
}
