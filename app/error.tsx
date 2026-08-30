"use client";

import { useEffect } from "react";
import Link from "next/link";
import { IconAlert } from "@/components/ui/Icons";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="panel animate-scale-in max-w-md p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-alert/40 bg-alert/10 text-alert">
          <IconAlert />
        </span>
        <h1 className="mt-5 font-display text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-fg-dim">
          The page hit an unexpected error. Trying again usually clears it.
        </p>
        {error.digest && (
          <p className="data mt-3 text-fg-faint">reference: {error.digest}</p>
        )}
        <div className="mt-7 flex justify-center gap-2">
          <button onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/dashboard" className="btn-secondary">
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
