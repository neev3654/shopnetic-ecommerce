import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Wishlist",
};

export default function WishlistPage() {
  return (
    <Card>
      <CardContent className="space-y-2 p-6">
        <h1 className="text-xl font-bold text-[var(--ink)]">Wishlist</h1>
        <p className="text-sm text-[var(--ink-subtle)]">
          Your saved wishlist items will appear here once the Zustand wishlist store is connected.
        </p>
      </CardContent>
    </Card>
  );
}
