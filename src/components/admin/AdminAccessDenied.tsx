import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function AdminAccessDenied() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-400">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-red-400">
          403 · Forbidden
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          Access Denied
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          You are signed in, but your account does not have administrator permissions to view the Shopnetic Admin Console.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Return to Store
          </Link>
          <Link
            href="/orders"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 px-4 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
          >
            My Orders
          </Link>
        </div>
      </div>
    </div>
  );
}
