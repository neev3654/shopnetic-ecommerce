import type { Metadata } from "next";
import { Clock, Mail, MapPin } from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";
import {
  Breadcrumbs,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact",
  description: "Reach out to Shopnetic customer support for order and product assistance.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          Contact Support
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Questions about an order, delivery timeline, or 7-day return eligibility? Send us a note below.
        </p>
      </div>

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
            <p className="text-sm text-[var(--ink-subtle)]">
              Mon–Sat, 9:00 AM – 6:00 PM IST
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-5">
            <MapPin className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">Location</h2>
            <p className="text-sm text-[var(--ink-subtle)]">
              Bengaluru, Karnataka, India
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Send us a message</CardTitle>
          <CardDescription>
            Fill out the form below and we will generate an inquiry reference right away.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ContactForm />
        </CardContent>
      </Card>
    </div>
  );
}
