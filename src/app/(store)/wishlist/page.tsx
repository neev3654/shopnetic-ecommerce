import type { Metadata } from "next";
import { WishlistPageClient } from "@/components/store/WishlistPageClient";

export const metadata: Metadata = {
  title: "Wishlist",
};

export default function WishlistPage() {
  return <WishlistPageClient />;
}
