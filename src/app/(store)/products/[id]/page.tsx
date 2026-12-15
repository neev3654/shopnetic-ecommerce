import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { BackButton } from "@/components/store/BackButton";
import { ProductImageGallery } from "@/components/store/ProductImageGallery";
import { ProductPurchaseControls } from "@/components/store/ProductPurchaseControls";
import { ProductReviewsSection } from "@/components/store/ProductReviewsSection";
import { RelatedProductsSection } from "@/components/store/RelatedProductsSection";
import {
  Badge,
  Breadcrumbs,
  ProductCardSkeleton,
  Skeleton,
  StarRating,
} from "@/components/ui";
import {
  getCachedProductById,
  getStaticProductIds,
} from "@/lib/cache/catalog.cache";
import { slugifyCategory } from "@/lib/utils";

export async function generateStaticParams(): Promise<Array<{ id: string }>> {
  const ids = await getStaticProductIds(20);
  return ids.map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getCachedProductById(id);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} | Shopnetic`,
      description: product.description.slice(0, 160),
      images: product.images.length > 0 ? [{ url: product.images[0] }] : [],
    },
  };
}

function ProductDetailSkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function RelatedProductsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-48" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    </div>
  );
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCachedProductById(id);

  if (!product) {
    notFound();
  }

  const categorySlug = slugifyCategory(product.category);
  const subCategorySlug = slugifyCategory(product.subCategory);

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center gap-3">
        <BackButton fallbackHref="/products" label="Back" />
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            { label: product.category, href: `/categories/${categorySlug}` },
            ...(product.subCategory
              ? [
                  {
                    label: product.subCategory,
                    href: `/categories/${categorySlug}/${subCategorySlug}`,
                  },
                ]
              : []),
            { label: product.name },
          ]}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <ProductImageGallery images={product.images} name={product.name} />

        <div className="space-y-6 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{product.brand}</Badge>
              <Link
                href={`/categories/${categorySlug}`}
                className="text-xs font-medium text-[var(--ink-subtle)] hover:text-[var(--primary)]"
              >
                {product.category}
                {product.subCategory ? ` / ${product.subCategory}` : ""}
              </Link>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
              {product.name}
            </h1>

            <StarRating value={product.rating} showValue count={product.numReviews} />
          </div>

          <p className="text-sm leading-6 text-[var(--ink-muted)] sm:text-base">
            {product.description}
          </p>

          <div className="border-t border-[var(--border)] pt-5">
            <ProductPurchaseControls
              productId={product._id}
              name={product.name}
              image={product.images[0] ?? ""}
              price={product.price}
              stock={product.stock}
              variants={product.variants}
            />
          </div>

          <div className="grid gap-3 border-t border-[var(--border)] pt-5 text-xs text-[var(--ink-subtle)] sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
              <span>Cash on Delivery available</span>
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
              <span>7-day eligible returns</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
              <span>Live stock verification</span>
            </div>
          </div>
        </div>
      </div>

      <Suspense fallback={<ReviewsSkeleton />}>
        <ProductReviewsSection
          productId={product._id}
          averageRating={product.rating}
          numReviews={product.numReviews}
        />
      </Suspense>

      <Suspense fallback={<RelatedProductsSkeleton />}>
        <RelatedProductsSection productId={product._id} />
      </Suspense>
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: PageProps<"/products/[id]">) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
