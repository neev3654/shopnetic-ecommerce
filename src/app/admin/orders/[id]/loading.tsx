import { Skeleton } from "@/components/ui/Skeleton";

export default function AdminOrderDetailLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-60" />
      <Skeleton className="h-28 w-full rounded-[var(--radius-lg)]" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-[var(--radius-lg)] lg:col-span-7" />
        <div className="space-y-6 lg:col-span-5">
          <Skeleton className="h-36 rounded-[var(--radius-lg)]" />
          <Skeleton className="h-36 rounded-[var(--radius-lg)]" />
        </div>
      </div>
      <Skeleton className="h-56 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}
