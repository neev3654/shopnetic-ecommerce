import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Users } from "lucide-react";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { AdminUsersToolbar } from "@/components/admin/AdminUsersToolbar";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Skeleton,
} from "@/components/ui";
import { getAdminUsers } from "@/lib/services/stats.service";
import { firstQueryParam, formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin Users",
};

function buildAdminUsersHref(search: string | undefined, page: number): string {
  const qs = new URLSearchParams();
  if (search?.trim()) qs.set("search", search.trim());
  if (page > 1) qs.set("page", String(page));
  const query = qs.toString();
  return query ? `/admin/users?${query}` : "/admin/users";
}

function AdminUsersFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-52" />
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function AdminUsersContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [guard, rawParams] = await Promise.all([
    guardAdminSection("/admin/users"),
    searchParams,
  ]);
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  const search = firstQueryParam(rawParams.search)?.trim() || undefined;
  const rawPage = Number(firstQueryParam(rawParams.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const usersResult = await getAdminUsers({ search, page, limit: 20 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            Users Directory
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Read-only account overview with order counts and verified spend totals.
          </p>
        </div>

        <p className="text-sm text-[var(--ink-subtle)]">
          Showing{" "}
          <strong className="text-[var(--ink)]">
            {usersResult.items.length}
          </strong>{" "}
          of{" "}
          <strong className="text-[var(--ink)]">{usersResult.total}</strong>{" "}
          accounts
        </p>
      </div>

      <AdminUsersToolbar currentSearch={search} />

      {usersResult.items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title={search ? "No users match your search" : "No users found"}
          description={
            search
              ? `No accounts matched "${search}".`
              : "Customer accounts will appear here after registration."
          }
          actionLabel={search ? "Show All Users" : undefined}
          actionHref={search ? "/admin/users" : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-subtle)]">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium">Orders</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Delivered Spend
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {usersResult.items.map((account) => (
                    <tr
                      key={account._id}
                      className="transition-colors hover:bg-[var(--surface-muted)]/60"
                    >
                      <td className="px-4 py-3.5 font-semibold text-[var(--ink)]">
                        {account.name}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--ink-muted)]">
                        {account.email}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            account.role === "ADMIN" ? "primary" : "default"
                          }
                        >
                          {account.role}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--ink-muted)]">
                        {formatDate(account.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[var(--ink)]">
                        {account.orderCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-[var(--ink)]">
                        {formatPrice(account.totalSpent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Pagination
        page={usersResult.page}
        totalPages={usersResult.totalPages}
        buildHref={(targetPage) => buildAdminUsersHref(search, targetPage)}
      />
    </div>
  );
}

export default function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminUsersFallback />}>
      <AdminUsersContent searchParams={searchParams} />
    </Suspense>
  );
}
