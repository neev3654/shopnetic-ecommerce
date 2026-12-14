"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { loginAction } from "@/actions/auth.actions";
import { Button, FormField, Input } from "@/components/ui";
import type { ActionResult } from "@/lib/api-response";
import { sanitizeRelativePath } from "@/lib/utils";
import { loginSchema } from "@/lib/validations/auth";

type LoginField = "email" | "password";
type FieldErrors = Partial<Record<LoginField, string[]>>;

export interface LoginFormProps {
  callbackUrl: string;
  isGoogleEnabled: boolean;
  registered?: boolean;
  urlError?: string | null;
}

function formatUrlErrorMessage(code?: string | null): string | null {
  if (!code) return null;
  if (code === "CredentialsSignin") {
    return "Invalid email or password.";
  }
  return "Sign-in could not be completed. Please try again with your email and password.";
}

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
      {pending ? "Signing in..." : "Sign In"}
    </Button>
  );
}

export function LoginForm({
  callbackUrl,
  isGoogleEnabled,
  registered = false,
  urlError = null,
}: LoginFormProps) {
  const safeCallbackUrl = sanitizeRelativePath(callbackUrl, "/");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientBanner, setClientBanner] = useState<string | null>(null);
  const [editedSinceServer, setEditedSinceServer] = useState<Set<LoginField>>(
    () => new Set()
  );
  const [googlePending, setGooglePending] = useState(false);

  const [serverState, formAction] = useActionState(
    async (
      _prevState: ActionResult | null,
      formData: FormData
    ): Promise<ActionResult> => {
      return loginAction(formData);
    },
    null
  );

  function markEdited(field: LoginField) {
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
    const parsed = loginSchema.safeParse({ email, password });

    if (!parsed.success) {
      event.preventDefault();
      const flattened = parsed.error.flatten().fieldErrors;
      setClientErrors({
        email: flattened.email,
        password: flattened.password,
      });
      setClientBanner("Please enter a valid email address and password.");
      return;
    }

    setClientErrors({});
    setClientBanner(null);
    setEditedSinceServer(new Set());
  }

  async function handleGoogleSignIn() {
    if (!isGoogleEnabled || googlePending) return;
    setGooglePending(true);
    try {
      await signIn("google", { callbackUrl: safeCallbackUrl });
    } catch {
      setClientBanner("Unable to start Google sign-in right now. Please try again.");
      setGooglePending(false);
    }
  }

  function getFieldError(field: LoginField): string | undefined {
    const clientMsg = clientErrors[field]?.[0];
    if (clientMsg) return clientMsg;
    if (editedSinceServer.has(field)) return undefined;
    return serverState?.fieldErrors?.[field]?.[0];
  }

  const serverBanner =
    serverState && !serverState.success ? serverState.message : null;
  const activeErrorBanner =
    clientBanner ?? serverBanner ?? formatUrlErrorMessage(urlError);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
          Sign in to Shopnetic
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Welcome back. Enter your email and password to continue.
        </p>
      </div>

      {registered && !activeErrorBanner ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>Account created successfully. Please sign in to continue.</span>
        </div>
      ) : null}

      {activeErrorBanner ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeErrorBanner}</span>
        </div>
      ) : null}

      <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-4">
        <input type="hidden" name="callbackUrl" value={safeCallbackUrl} />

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
            disabled={googlePending}
          />
        </FormField>

        <FormField label="Password" required error={getFieldError("password")}>
          <Input
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              markEdited("password");
            }}
            disabled={googlePending}
          />
        </FormField>

        <SubmitButton disabled={googlePending} />
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-[var(--border)]" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-[var(--surface-card)] px-2 text-[var(--ink-subtle)]">
            Or continue with
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={!isGoogleEnabled}
          loading={googlePending}
          aria-describedby={!isGoogleEnabled ? "google-disabled-note" : undefined}
          onClick={handleGoogleSignIn}
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
          >
            <path
              d="M21.8 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.48Z"
              fill="#4285F4"
            />
            <path
              d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.92.62-2.09.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.64A10.22 10.22 0 0 0 12 22Z"
              fill="#34A853"
            />
            <path
              d="M6.26 13.73A6.14 6.14 0 0 1 5.94 12c0-.6.11-1.18.32-1.73V7.63H2.85A10.22 10.22 0 0 0 1.78 12c0 1.65.4 3.21 1.07 4.37l3.41-2.64Z"
              fill="#FBBC05"
            />
            <path
              d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 3.01 14.76 2 12 2 8.01 2 4.56 4.29 2.85 7.63l3.41 2.64C7.07 7.85 9.33 6.05 12 6.05Z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </Button>

        {!isGoogleEnabled ? (
          <p
            id="google-disabled-note"
            className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--ink-subtle)]"
          >
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>
              Google sign-in is not configured in this environment yet. Use your email
              and password above to sign in.
            </span>
          </p>
        ) : null}
      </div>

      <p className="text-center text-sm text-[var(--ink-muted)]">
        New here?{" "}
        <Link
          href={
            safeCallbackUrl !== "/"
              ? `/register?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`
              : "/register"
          }
          className="font-semibold text-[var(--primary)] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
