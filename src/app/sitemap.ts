import type { MetadataRoute } from "next";
import {
  getCachedCategoriesTree,
  getCachedProductsList,
} from "@/lib/cache/catalog.cache";
import { slugifyCategory } from "@/lib/utils";

function getSiteOrigin(): string {
  const raw = process.env.AUTH_URL?.trim();
  if (!raw) return "http://localhost:3000";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:3000";
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${origin}/products`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${origin}/categories`, changeFrequency: "daily", priority: 0.8 },
    { url: `${origin}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${origin}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${origin}/terms`, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const [categoriesTree, productsResult] = await Promise.all([
      getCachedCategoriesTree(),
      getCachedProductsList({ page: 1, limit: 100, sort: "newest" }),
    ]);

    const categoryRoutes: MetadataRoute.Sitemap = [];
    for (const node of categoriesTree) {
      const catSlug = slugifyCategory(node.category);
      categoryRoutes.push({
        url: `${origin}/categories/${catSlug}`,
        changeFrequency: "daily",
        priority: 0.7,
      });
      for (const sub of node.subCategories) {
        categoryRoutes.push({
          url: `${origin}/categories/${catSlug}/${slugifyCategory(sub.name)}`,
          changeFrequency: "daily",
          priority: 0.65,
        });
      }
    }

    const productRoutes: MetadataRoute.Sitemap = productsResult.items.map(
      (product) => ({
        url: `${origin}/products/${product._id}`,
        lastModified: new Date(product.updatedAt),
        changeFrequency: "daily",
        priority: 0.8,
      })
    );

    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
