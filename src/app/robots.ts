import type { MetadataRoute } from "next";

function getSiteOrigin(): string {
  const raw = process.env.AUTH_URL?.trim();
  if (!raw) return "http://localhost:3000";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:3000";
  }
}

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/categories", "/about", "/contact", "/terms"],
        disallow: [
          "/admin",
          "/api",
          "/login",
          "/register",
          "/orders",
          "/checkout",
          "/profile",
          "/cart",
          "/wishlist",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
