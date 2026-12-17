import { Skeleton } from "@/components/ui/Skeleton";

export default function AdminUsersLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-52" />
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}
