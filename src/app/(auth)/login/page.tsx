import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { LoginForm } from "@/components/forms/LoginForm";
import { Skeleton } from "@/components/ui";
import { sanitizeCallbackUrl } from "@/lib/auth-helpers";
import { firstQueryParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Login",
};

interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    registered?: string | string[];
    error?: string | string[];
  }>;
}

function LoginFormFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-64" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

async function LoginContent({ searchParams }: LoginPageProps) {
  await connection();
  const params = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(firstQueryParam(params.callbackUrl), "/");
  const registered = firstQueryParam(params.registered) === "1";
  const urlError = firstQueryParam(params.error) ?? null;
  const isGoogleEnabled = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );

  return (
    <LoginForm
      callbackUrl={callbackUrl}
      isGoogleEnabled={isGoogleEnabled}
      registered={registered}
      urlError={urlError}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<LoginFormFallback />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
