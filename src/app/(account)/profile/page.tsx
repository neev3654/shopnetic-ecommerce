import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Mail, User } from "lucide-react";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/components/ui";
import { requireUser } from "@/lib/auth-helpers";

export const metadata: Metadata = {
  title: "Profile",
};

function ProfileFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

async function ProfileContent() {
  await connection();
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Profile" }]} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Account details associated with your Shopnetic login.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-lg">Account Information</CardTitle>
          <Badge variant={user.role === "ADMIN" ? "primary" : "outline"}>
            {user.role}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                Full Name
              </p>
              <p className="mt-1 text-base font-semibold text-[var(--ink)]">
                {user.name}
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Email Address
              </p>
              <p className="mt-1 text-base font-semibold text-[var(--ink)]">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/orders"
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)] transition-colors"
            >
              View My Orders
            </Link>
            <Link
              href="/cart"
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              Go to Cart
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileFallback />}>
      <ProfileContent />
    </Suspense>
  );
}
