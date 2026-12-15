"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import { submitContactAction } from "@/actions/contact.actions";
import { Button, FormField, Input, Textarea, toast } from "@/components/ui";
import type { ActionResult } from "@/lib/api-response";
import { contactSchema } from "@/lib/validations/contact";

type ContactField = "name" | "email" | "subject" | "message";
type FieldErrors = Partial<Record<ContactField, string[]>>;

function SubmitContactButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" size="lg" loading={pending}>
      <Send className="h-4 w-4" aria-hidden="true" />
      {pending ? "Sending..." : "Send Message"}
    </Button>
  );
}

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientBanner, setClientBanner] = useState<string | null>(null);
  const [editedSinceServer, setEditedSinceServer] = useState<Set<ContactField>>(
    () => new Set()
  );
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const [serverState, formAction] = useActionState(
    async (
      _prev: ActionResult<{ referenceId: string }> | null,
      formData: FormData
    ) => {
      const res = await submitContactAction(formData);
      if (res.success && res.data?.referenceId) {
        setSubmittedRef(res.data.referenceId);
        toast.success("Message sent successfully!");
      }
      return res;
    },
    null
  );

  function markEdited(field: ContactField) {
    if (clientBanner) setClientBanner(null);
    if (clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setEditedSinceServer((prev) => {
      if (prev.has(field)) return prev;
      const next = new Set(prev);
      next.add(field);
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const parsed = contactSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      event.preventDefault();
      const flat = parsed.error.flatten().fieldErrors;
      setClientErrors({
        name: flat.name,
        email: flat.email,
        subject: flat.subject,
        message: flat.message,
      });
      setClientBanner("Please review the highlighted fields before sending.");
      return;
    }
    setClientErrors({});
    setClientBanner(null);
    setEditedSinceServer(new Set());
  }

  function getFieldError(field: ContactField): string | undefined {
    const clientMsg = clientErrors[field]?.[0];
    if (clientMsg) return clientMsg;
    if (editedSinceServer.has(field)) return undefined;
    return serverState?.fieldErrors?.[field]?.[0];
  }

  const handleResetSuccess = () => {
    setSubmittedRef(null);
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
    setClientErrors({});
    setClientBanner(null);
  };

  if (submittedRef) {
    return (
      <div
        role="status"
        className="space-y-4 rounded-[var(--radius-lg)] border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-base font-semibold">
              Inquiry received ({submittedRef})
            </h2>
            <p className="text-sm text-emerald-900">
              {serverState?.message ||
                "Thank you for reaching out. Our support team responds during business hours (Mon–Sat, 9:00 AM – 6:00 PM IST)."}
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleResetSuccess}>
          Send another message
        </Button>
      </div>
    );
  }

  const activeErrorBanner =
    clientBanner ??
    (serverState && !serverState.success ? serverState.message : null);

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-4">
      {activeErrorBanner ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{activeErrorBanner}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Your Name" required error={getFieldError("name")}>
          <Input
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Sharma"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              markEdited("name");
            }}
          />
        </FormField>

        <FormField label="Email Address" required error={getFieldError("email")}>
          <Input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              markEdited("email");
            }}
          />
        </FormField>
      </div>

      <FormField label="Subject" required error={getFieldError("subject")}>
        <Input
          name="subject"
          type="text"
          placeholder="Order question, return request, or product help"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            markEdited("subject");
          }}
        />
      </FormField>

      <FormField
        label="Message"
        required
        hint="Please include your order number if asking about a placed order."
        error={getFieldError("message")}
      >
        <Textarea
          name="message"
          rows={5}
          placeholder="How can we help you?"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            markEdited("message");
          }}
        />
      </FormField>

      <SubmitContactButton />
    </form>
  );
}
