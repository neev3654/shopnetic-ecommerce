import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Login",
};

export default function LoginPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
          Sign in to Shopnetic
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Login form placeholder (Auth UI will be wired to loginAction in the auth pages phase).
        </p>
      </div>
      <p className="text-sm text-[var(--ink-muted)]">
        New here?{" "}
        <Link href="/register" className="font-medium text-[var(--primary)] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
