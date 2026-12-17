import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Card, CardContent, Skeleton } from "@/components/ui";
import { requireGuest } from "@/lib/auth-helpers";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

async function GuestLayoutGuard({ children }: { children: ReactNode }) {
  await connection();
  await requireGuest("/");
  return <>{children}</>;
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 sm:p-8">
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            }
          >
            <GuestLayoutGuard>{children}</GuestLayoutGuard>
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
