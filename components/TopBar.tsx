"use client";

import { useEffect, useState } from "react";
import { MobileSidebar, useActiveSection } from "./Sidebar";

/**
 * Ticking UTC-offset-free local clock. A dashboard that claims to show live
 * status should visibly be live; this is the cheapest honest signal of that.
 */
function Clock() {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const render = () =>
      setTime(
        new Date().toLocaleTimeString("en-ZA", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    render();
    const id = setInterval(render, 1000);
    return () => clearInterval(id);
  }, []);

  // Rendered only after mount so the server and client markup agree.
  if (!time) return <span className="data w-[68px] text-fg-faint" />;

  return (
    <span className="data flex items-center gap-2 text-fg-dim">
      <span className="dot dot-signal ring-pulse-signal rounded-full" />
      {time}
    </span>
  );
}

export default function TopBar({
  orgName,
  userName,
  role,
}: {
  orgName: string;
  userName: string;
  role: string;
}) {
  const section = useActiveSection();
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-20 border-b border-edge bg-deck/75 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <MobileSidebar orgName={orgName} />

        <div className="flex min-w-0 items-baseline gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-fg-faint">
            Torque /
          </span>
          <span className="truncate font-display text-sm font-semibold tracking-tight">
            {section}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-4">
          <div className="hidden sm:block">
            <Clock />
          </div>
          <div className="h-5 w-px bg-edge" aria-hidden />
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-flux/30 bg-flux/[0.12] font-display text-xs font-bold text-flux">
              {initials || "?"}
            </span>
            <div className="hidden leading-tight sm:block">
              <p className="text-[13px] font-medium">{userName}</p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-fg-faint">{role}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
