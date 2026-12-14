"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth.actions";
import { Spinner } from "@/components/ui";
import { useLogoutCleanup } from "@/hooks/useLogoutCleanup";
import { cn } from "@/lib/utils";

interface LogoutSubmitContentProps {
  className?: string;
  role?: "menuitem";
}

function LogoutSubmitContent({ className, role }: LogoutSubmitContentProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      role={role}
      disabled={pending}
      aria-disabled={pending}
      className={cn(
        "flex w-full items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm text-[var(--danger)] transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
        className
      )}
    >
      {pending ? (
        <Spinner size="sm" className="text-[var(--danger)]" />
      ) : (
        <LogOut className="h-4 w-4" aria-hidden="true" />
      )}
      {pending ? "Signing out..." : "Logout"}
    </button>
  );
}

interface LogoutFormButtonProps {
  onBeforeLogout?: () => void;
  className?: string;
  buttonClassName?: string;
  role?: "menuitem";
}

/**
 * Shared sign-out form button that clears client-only Zustand caches
 * (cart + wishlist) before invoking logoutAction, leaving DB state intact.
 */
export function LogoutFormButton({
  onBeforeLogout,
  className,
  buttonClassName,
  role,
}: LogoutFormButtonProps) {
  const { clearLocalStoresOnLogout } = useLogoutCleanup();

  return (
    <form
      action={async () => {
        onBeforeLogout?.();
        clearLocalStoresOnLogout();
        await logoutAction();
      }}
      className={className}
    >
      <LogoutSubmitContent className={buttonClassName} role={role} />
    </form>
  );
}
