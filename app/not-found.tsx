import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="panel animate-scale-in max-w-md p-8 text-center">
        <div className="mx-auto flex items-center justify-center gap-2.5">
          <LogoMark />
          <Wordmark />
        </div>
        <p className="mt-6 font-mono text-5xl font-semibold tracking-tight text-signal">404</p>
        <h1 className="mt-3 font-display text-2xl font-semibold">Nothing at this address</h1>
        <p className="mt-2 text-sm text-fg-dim">
          The page you were looking for has moved, or never existed.
        </p>
        <Link href="/" className="btn-primary mt-7">
          Back to safety
        </Link>
      </div>
    </main>
  );
}
