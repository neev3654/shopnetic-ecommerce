import { ProductCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function WishlistLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-9 w-48" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    </div>
  );
}
