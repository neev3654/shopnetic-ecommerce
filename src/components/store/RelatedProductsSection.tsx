import { ProductCard } from "@/components/store/ProductCard";
import { getCachedRelatedProducts } from "@/lib/cache/catalog.cache";

export interface RelatedProductsSectionProps {
  productId: string;
}

export async function RelatedProductsSection({
  productId,
}: RelatedProductsSectionProps) {
  const related = await getCachedRelatedProducts(productId, 4);

  if (related.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="related-heading" className="space-y-4">
      <h2
        id="related-heading"
        className="text-xl font-bold tracking-tight text-[var(--ink)]"
      >
        Related Products
      </h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </section>
  );
}
