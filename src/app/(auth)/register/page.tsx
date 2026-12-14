import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { RegisterForm } from "@/components/forms/RegisterForm";
import { Skeleton } from "@/components/ui";
import { sanitizeCallbackUrl } from "@/lib/auth-helpers";
import { firstQueryParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Register",
};

interface RegisterPageProps {
  searchParams: Promise<{
    callbackUrl?: string | string[];
  }>;
}

function RegisterFormFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-64" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

async function RegisterContent({ searchParams }: RegisterPageProps) {
  await connection();
  const params = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(firstQueryParam(params.callbackUrl), "/");

  return <RegisterForm callbackUrl={callbackUrl} />;
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <Suspense fallback={<RegisterFormFallback />}>
      <RegisterContent searchParams={searchParams} />
    </Suspense>
  );
}
