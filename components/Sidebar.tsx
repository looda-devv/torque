"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { cx } from "@/lib/utils";
import { LogoMark, Wordmark } from "./Logo";
import {
  IconAsset,
  IconGauge,
  IconLogout,
  IconMenu,
  IconParts,
  IconReport,
  IconTicket,
  IconX,
} from "./ui/Icons";

const links = [
  { href: "/dashboard", label: "Overview", icon: IconGauge, exact: true },
  { href: "/dashboard/assets", label: "Assets", icon: IconAsset },
  { href: "/dashboard/workorders", label: "Work Orders", icon: IconTicket },
  { href: "/dashboard/parts", label: "Parts", icon: IconParts },
  { href: "/dashboard/reports", label: "Reports", icon: IconReport },
];

export function useActiveSection() {
  const pathname = usePathname();
  const match = [...links]
    .sort((a, b) => b.href.length - a.href.length)
    .find((l) => (l.exact ? pathname === l.href : pathname.startsWith(l.href)));
  return match?.label ?? "Overview";
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1 p-3">
      {links.map((link, i) => {
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            style={{ "--d": `${60 + i * 45}ms` } as React.CSSProperties}
            className={cx(
              "reveal-left group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
              active
                ? "bg-signal/[0.09] text-signal"
                : "text-fg-dim hover:bg-white/[0.045] hover:text-fg"
            )}
          >
            {/* Active marker grows out of the left edge */}
            <span
              className={cx(
                "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-signal transition-transform duration-300",
                active ? "scale-y-100" : "scale-y-0"
              )}
            />
            <Icon
              className={cx(
                "h-[18px] w-[18px] shrink-0 transition-transform duration-300",
                active ? "scale-110" : "group-hover:scale-110"
              )}
            />
            <span className="tracking-tight">{link.label}</span>
            {active && (
              <span className="ml-auto h-1 w-1 rounded-full bg-signal shadow-[0_0_8px_rgba(70,229,196,0.9)]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ orgName, onNavigate }: { orgName: string; onNavigate?: () => void }) {
  return (
    <>
      <div className="border-b border-edge p-4">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
          <LogoMark />
          <Wordmark />
        </Link>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-edge bg-deck/60 px-2.5 py-2">
          <span className="dot dot-signal ring-pulse-signal rounded-full" />
          <p className="truncate font-mono text-[11px] uppercase tracking-wider text-fg-dim">
            {orgName}
          </p>
        </div>
      </div>

      <NavList onNavigate={onNavigate} />

      <div className="border-t border-edge p-3">
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-fg-dim transition-colors hover:bg-alert/[0.08] hover:text-alert"
        >
          <IconLogout className="h-[18px] w-[18px] transition-transform group-hover:translate-x-0.5" />
          Log out
        </button>
      </div>
    </>
  );
}

/** Fixed rail, desktop only. */
export function DesktopSidebar({ orgName }: { orgName: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-edge bg-panel/80 backdrop-blur-xl lg:flex">
      <SidebarBody orgName={orgName} />
    </aside>
  );
}

/** Slide-in drawer, mobile only. */
export function MobileSidebar({ orgName }: { orgName: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on navigation and lock the page behind the drawer while it is open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        className="rounded-lg border border-edge bg-white/[0.03] p-2 text-fg-dim transition-colors hover:text-fg lg:hidden"
      >
        <IconMenu />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-deck-deep/80 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <aside className="animate-slide-left absolute inset-y-0 left-0 flex w-[262px] flex-col border-r border-edge-lit bg-panel shadow-lift">
            <button
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-fg-faint hover:text-fg"
            >
              <IconX />
            </button>
            <SidebarBody orgName={orgName} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
