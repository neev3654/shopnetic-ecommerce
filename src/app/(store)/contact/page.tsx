import type { Metadata } from "next";
import { Mail, MapPin, Clock } from "lucide-react";
import { Breadcrumbs, Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
        Contact Support
      </h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="space-y-2 p-5">
            <Mail className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">Email</h2>
            <p className="text-sm text-[var(--ink-subtle)]">support@shopnetic.test</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <Clock className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">Hours</h2>
            <p className="text-sm text-[var(--ink-subtle)]">Mon–Sat, 9:00 AM – 6:00 PM IST</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <MapPin className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">Location</h2>
            <p className="text-sm text-[var(--ink-subtle)]">Bengaluru, Karnataka, India</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
