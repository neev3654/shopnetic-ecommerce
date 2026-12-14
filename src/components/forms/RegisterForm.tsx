"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { registerAction } from "@/actions/auth.actions";
import { Button, FormField, Input, toast } from "@/components/ui";
import type { ActionResult } from "@/lib/api-response";
import { sanitizeRelativePath } from "@/lib/utils";
import { registerSchema } from "@/lib/validations/auth";

type RegisterField = "name" | "email" | "password" | "confirmPassword";
type FieldErrors = Partial<Record<RegisterField, string[]>>;

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="primary"
      size="lg"
      loading={pending || disabled}
      className="w-full"
    >
      {pending ? "Creating account..." : "Create Account"}
    </Button>
  );
}

interface RegisterFormProps {
  callbackUrl?: string;
}

export function RegisterForm({ callbackUrl = "/" }: RegisterFormProps) {
  const router = useRouter();
  const safeCallbackUrl = sanitizeRelativePath(callbackUrl, "/");
  const loginAfterRegisterHref =
    safeCallbackUrl !== "/"
      ? `/login?registered=1&callbackUrl=${encodeURIComponent(safeCallbackUrl)}`
      : "/login?registered=1";
  const loginHref =
    safeCallbackUrl !== "/"
      ? `/login?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`
      : "/login";
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handledSuccessRef = useRef(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientBanner, setClientBanner] = useState<string | null>(null);
  const [editedSinceServer, setEditedSinceServer] = useState<Set<RegisterField>>(
    () => new Set()
  );
  const [isRedirecting, setIsRedirecting] = useState(false);

  const [serverState, formAction] = useActionState(
    async (
      _prevState: ActionResult | null,
      formData: FormData
    ): Promise<ActionResult> => {
      return registerAction(formData);
    },
    null
  );

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (serverState?.success && !handledSuccessRef.current) {
      handledSuccessRef.current = true;
      setIsRedirecting(true);
      toast.success(
        serverState.message || "Account created! Redirecting to login..."
      );
      redirectTimerRef.current = setTimeout(() => {
        router.push(loginAfterRegisterHref);
      }, 900);
    }
  }, [serverState, router, loginAfterRegisterHref]);

  function markEdited(field: RegisterField) {
    if (clientBanner) {
      setClientBanner(null);
    }
    if (clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setEditedSinceServer((prev) => {
      if (prev.has(field)) return prev;
      const next = new Set(prev);
      next.add(field);
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const parsed = registerSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      event.preventDefault();
      const flattened = parsed.error.flatten().fieldErrors;
      setClientErrors({
        name: flattened.name,
        email: flattened.email,
        password: flattened.password,
        confirmPassword: flattened.confirmPassword,
      });
      setClientBanner("Please fix the highlighted fields below.");
      return;
    }

    setClientErrors({});
    setClientBanner(null);
    setEditedSinceServer(new Set());
  }

  function getFieldError(field: RegisterField): string | undefined {
    const clientMsg = clientErrors[field]?.[0];
    if (clientMsg) return clientMsg;
    if (editedSinceServer.has(field)) return undefined;
    return serverState?.fieldErrors?.[field]?.[0];
  }

  const serverErrorBanner =
    serverState && !serverState.success ? serverState.message : null;
  const activeBannerError = clientBanner ?? serverErrorBanner;
  const isSuccess = Boolean(serverState?.success);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Join Shopnetic to sync your cart, place COD orders, and track deliveries.
        </p>
      </div>

      {isSuccess ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <div>
            <p className="font-medium">
              {serverState?.message || "Account created successfully."}
            </p>
            <p className="mt-0.5 text-xs text-emerald-800">
              Redirecting you to sign in...{" "}
              <Link href={loginAfterRegisterHref} className="font-semibold underline">
                Go to login now
              </Link>
            </p>
          </div>
        </div>
      ) : null}

      {activeBannerError && !isSuccess ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeBannerError}</span>
        </div>
      ) : null}

      <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="Full Name" required error={getFieldError("name")}>
          <Input
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Sharma"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              markEdited("name");
            }}
            disabled={isSuccess || isRedirecting}
          />
        </FormField>

        <FormField label="Email Address" required error={getFieldError("email")}>
          <Input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              markEdited("email");
            }}
            disabled={isSuccess || isRedirecting}
          />
        </FormField>

        <FormField
          label="Password"
          required
          hint="At least 8 characters, including uppercase, lowercase, and a number."
          error={getFieldError("password")}
        >
          <Input
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              markEdited("password");
            }}
            disabled={isSuccess || isRedirecting}
          />
        </FormField>

        <FormField
          label="Confirm Password"
          required
          error={getFieldError("confirmPassword")}
        >
          <Input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              markEdited("confirmPassword");
            }}
            disabled={isSuccess || isRedirecting}
          />
        </FormField>

        <SubmitButton disabled={isSuccess || isRedirecting} />
      </form>

      <p className="text-center text-sm text-[var(--ink-muted)]">
        Already have an account?{" "}
        <Link href={loginHref} className="font-semibold text-[var(--primary)] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
