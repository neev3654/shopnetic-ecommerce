import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "My Orders",
};

export default function MyOrdersPage() {
  return (
    <Card>
      <CardContent className="space-y-2 p-6">
        <h1 className="text-xl font-bold text-[var(--ink)]">My Orders</h1>
        <p className="text-sm text-[var(--ink-subtle)]">
          Protected account area active. Order list and tracking details will render here.
        </p>
      </CardContent>
    </Card>
  );
}
