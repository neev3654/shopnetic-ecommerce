import { Suspense } from "react";
import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { CartSyncMount } from "@/components/cart/CartSyncMount";
import { Footer } from "@/components/layout/Footer";
import { LayoutChrome } from "@/components/layout/LayoutChrome";
import { Navbar } from "@/components/layout/Navbar";
import { Toaster } from "@/components/ui/Toast";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const siteUrl = (() => {
  const raw = process.env.AUTH_URL?.trim();
  if (!raw) return "http://localhost:3000";
  try {
    return new URL(raw).toString();
  } catch {
    return "http://localhost:3000";
  }
})();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Shopnetic — Modern Everyday Storefront",
    template: "%s | Shopnetic",
  },
  description:
    "Shop curated electronics, fashion, footwear, and home essentials with Cash on Delivery.",
  openGraph: {
    type: "website",
    siteName: "Shopnetic",
    title: "Shopnetic — Modern Everyday Storefront",
    description:
      "Shop curated electronics, fashion, footwear, and home essentials with Cash on Delivery.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <LayoutChrome navbar={<Navbar />} footer={<Footer />}>
          {children}
        </LayoutChrome>
        <Suspense fallback={null}>
          <CartSyncMount />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
