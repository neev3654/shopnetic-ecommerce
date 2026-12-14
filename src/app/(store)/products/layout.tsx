import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { ProductsFilterSidebar } from "@/components/store/ProductsFilterSidebar";
import { Skeleton } from "@/components/ui/Skeleton";
import { getBrands, getCategoriesTree } from "@/lib/services/product.service";

async function ProductsSidebarLoader() {
  await connection();
  const [categoriesTree, brands] = await Promise.all([
    getCategoriesTree(false),
    getBrands(false),
  ]);

  return (
    <ProductsFilterSidebar categoriesTree={categoriesTree} brands={brands} />
  );
}

function SidebarFallback() {
  return (
    <div className="hidden lg:block w-64 shrink-0 space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
        <Suspense fallback={<SidebarFallback />}>
          <ProductsSidebarLoader />
        </Suspense>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
