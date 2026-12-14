import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default function AdminDashboardPage() {
  return (
    <Card>
      <CardContent className="space-y-2 p-6">
        <h1 className="text-xl font-bold text-[var(--ink)]">
          Admin Dashboard
        </h1>
        <p className="text-sm text-[var(--ink-subtle)]">
          Admin authentication and dark-sidebar shell are active. Revenue stats, recent orders, and low-stock widgets will render here.
        </p>
      </CardContent>
    </Card>
  );
}
