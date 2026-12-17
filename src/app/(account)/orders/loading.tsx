import { Skeleton } from "@/components/ui/Skeleton";

export default function AccountOrdersLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
