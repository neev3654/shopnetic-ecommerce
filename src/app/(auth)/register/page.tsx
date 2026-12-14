import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Register",
};

export default function RegisterPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Registration form placeholder (will be wired to registerAction in the auth pages phase).
        </p>
      </div>
      <p className="text-sm text-[var(--ink-muted)]">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[var(--primary)] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
