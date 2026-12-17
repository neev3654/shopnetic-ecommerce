import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AccountSidebar } from "@/components/layout/AccountSidebar";
import { Skeleton } from "@/components/ui/Skeleton";
import { getOptionalUser } from "@/lib/auth-helpers";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

async function AccountAuthGuard({ children }: { children: ReactNode }) {
  await connection();
  const user = await getOptionalUser();
  if (!user) {
    redirect("/login?callbackUrl=/orders");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
        <AccountSidebar />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row">
            <Skeleton className="h-44 w-full md:w-60" />
            <Skeleton className="h-72 flex-1" />
          </div>
        </div>
      }
    >
      <AccountAuthGuard>{children}</AccountAuthGuard>
    </Suspense>
  );
}
