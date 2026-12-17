import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import {
  CatalogCustomerCountsSection,
  CountsSkeleton,
  LowStockSection,
  OrderStatsSection,
  OrderStatsSkeleton,
  RecentOrdersSection,
  RevenueStatsSection,
  RevenueStatsSkeleton,
  TableSectionSkeleton,
  TopSellingSection,
} from "@/components/admin/DashboardSections";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

async function AdminDashboardHeader() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
          Store Operations Dashboard
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Live order pipeline, verified COD revenue ledger, and inventory alerts.
        </p>
      </div>

      <Link
        href="/admin/orders"
        className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-cyan-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-cyan-700"
      >
        Review Pending Orders
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-8">
      <Suspense fallback={<Skeleton className="h-14 w-full rounded-[var(--radius-md)]" />}>
        <AdminDashboardHeader />
      </Suspense>

      <Suspense fallback={<OrderStatsSkeleton />}>
        <OrderStatsSection />
      </Suspense>

      <Suspense fallback={<RevenueStatsSkeleton />}>
        <RevenueStatsSection />
      </Suspense>

      <Suspense fallback={<CountsSkeleton />}>
        <CatalogCustomerCountsSection />
      </Suspense>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Suspense fallback={<TableSectionSkeleton />}>
            <RecentOrdersSection />
          </Suspense>
        </div>
        <div className="xl:col-span-5">
          <Suspense fallback={<TableSectionSkeleton />}>
            <LowStockSection />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={<Skeleton className="h-52 w-full rounded-[var(--radius-lg)]" />}>
        <TopSellingSection />
      </Suspense>
    </div>
  );
}
