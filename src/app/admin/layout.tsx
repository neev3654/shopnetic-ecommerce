import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { AdminShell } from "@/components/admin/AdminShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { getOptionalUser } from "@/lib/auth-helpers";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s | Admin | Shopnetic",
  },
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminAuthGuard({ children }: { children: ReactNode }) {
  await connection();
  const user = await getOptionalUser();
  if (!user) {
    redirect("/login?callbackUrl=/admin");
  }

  if (user.role !== "ADMIN") {
    return <AdminAccessDenied />;
  }

  return (
    <AdminShell
      adminName={user.name ?? "Administrator"}
      adminEmail={user.email}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen bg-slate-100">
          <div className="hidden w-64 bg-slate-950 p-4 lg:block">
            <Skeleton className="h-10 w-40 bg-slate-800" />
          </div>
          <div className="flex-1 p-6">
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      }
    >
      <AdminAuthGuard>{children}</AdminAuthGuard>
    </Suspense>
  );
}
