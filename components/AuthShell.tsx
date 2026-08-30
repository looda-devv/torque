import Link from "next/link";
import { LogoMark, Wordmark } from "./Logo";

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 animate-drift rounded-full bg-signal/[0.14] blur-[130px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 right-1/4 h-80 w-80 animate-drift rounded-full bg-flux/[0.14] blur-[130px]"
        style={{ animationDelay: "-8s" }}
      />

      <div className="relative w-full max-w-[26rem]">
        <Link
          href="/"
          className="reveal mb-8 flex items-center justify-center gap-2.5"
          style={{ "--d": "0ms" } as React.CSSProperties}
        >
          <LogoMark />
          <Wordmark />
        </Link>

        <div
          className="panel reveal-scale p-7"
          style={{ "--d": "90ms" } as React.CSSProperties}
        >
          <h1 className="font-display text-2xl font-semibold">{title}</h1>
          <p className="mt-1.5 text-sm text-fg-dim">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <div
          className="reveal mt-5 text-center text-sm text-fg-dim"
          style={{ "--d": "220ms" } as React.CSSProperties}
        >
          {footer}
        </div>
      </div>
    </main>
  );
}
