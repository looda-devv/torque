"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const links = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/assets", label: "Assets" },
  { href: "/dashboard/workorders", label: "Work Orders" },
  { href: "/dashboard/parts", label: "Parts Inventory" },
  { href: "/dashboard/reports", label: "Reports" },
];

export default function Sidebar({ orgName }: { orgName: string }) {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-ink-line bg-ink-panel min-h-screen flex flex-col">
      <div className="p-4 border-b border-ink-line">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-sm bg-amber flex items-center justify-center text-ink font-display font-bold text-lg">
            T
          </div>
          <span className="font-display font-bold tracking-wide">TORQUE</span>
        </div>
        <p className="text-xs font-mono text-paper-faint mt-2 truncate">{orgName}</p>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {links.map((link) => {
          const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`block rounded-sm px-3 py-2 text-sm font-semibold uppercase tracking-wide transition ${
                active ? "bg-ink-raised text-amber" : "text-paper-dim hover:bg-ink-raised hover:text-paper"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-ink-line">
        <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-ghost w-full text-left px-3 py-2">
          Log out
        </button>
      </div>
    </aside>
  );
}
