"use client";

import { useEffect, useState } from "react";
import { assetToneFor } from "@/components/ui/Status";
import { cx } from "@/lib/utils";

type Row = { name: string; id: string; status: "operational" | "down" | "retired" };

const initial: Row[] = [
  { name: "Retort Unit 3", id: "AST-1F02A9", status: "operational" },
  { name: "Conveyor Line B", id: "AST-88C110", status: "down" },
  { name: "Cold Room Compressor", id: "AST-3E7712", status: "operational" },
  { name: "Metal Detector 2", id: "AST-C4021B", status: "operational" },
  { name: "Vacuum Sealer 1", id: "AST-70DD31", status: "operational" },
  { name: "Forklift 04", id: "AST-90AA5D", status: "retired" },
];

/**
 * The hero console. One row flips state every few seconds so the board reads
 * as live rather than as a screenshot. Rows that just changed get a brief
 * highlight, the way a departures board flickers when it updates.
 */
export default function LiveBoard() {
  const [rows, setRows] = useState(initial);
  const [flashed, setFlashed] = useState<string | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const id = setInterval(() => {
      setRows((current) => {
        const live = current.filter((r) => r.status !== "retired");
        const broken = live.filter((r) => r.status === "down");

        // Bias towards recovery. Flipping at random walks the board towards
        // half the fleet being down, which reads as a badly run plant rather
        // than a live feed; this keeps at most two faults on screen.
        const repairing = broken.length >= 2 || (broken.length === 1 && Math.random() < 0.6);
        const pool = repairing ? broken : live.filter((r) => r.status === "operational");

        const target = pool[Math.floor(Math.random() * pool.length)];
        if (!target) return current;

        setFlashed(target.id);
        return current.map((r) =>
          r.id === target.id
            ? { ...r, status: repairing ? "operational" : "down" }
            : r
        );
      });
    }, 3400);

    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!flashed) return;
    const id = setTimeout(() => setFlashed(null), 900);
    return () => clearTimeout(id);
  }, [flashed]);

  const downCount = rows.filter((r) => r.status === "down").length;

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-edge px-4 py-3">
        <span className="eyebrow">Asset Status Board</span>
        <span className="data flex items-center gap-2 text-fg-faint">
          <span className="dot dot-signal ring-pulse-signal rounded-full" />
          LIVE
        </span>
      </div>

      <div>
        {rows.map((row, i) => {
          const tone = assetToneFor(row.status);
          return (
            <div
              key={row.id}
              data-state={row.status}
              style={{ "--d": `${300 + i * 70}ms` } as React.CSSProperties}
              className={cx(
                "board-row reveal",
                flashed === row.id && "bg-white/[0.05]"
              )}
            >
              <span
                className={cx(
                  "dot",
                  tone.dot,
                  row.status === "down" && "ring-pulse-alert rounded-full"
                )}
              />
              <span className="truncate text-sm">{row.name}</span>
              <span className="flex items-center gap-3 sm:gap-5">
                <span className="data hidden text-fg-faint sm:inline">{row.id}</span>
                <span
                  className={cx(
                    "data w-[92px] text-right font-semibold transition-colors duration-500",
                    tone.text
                  )}
                >
                  {row.status.toUpperCase()}
                </span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-edge bg-white/[0.015] px-4 py-3">
        <span className="data text-fg-faint">{rows.length} assets tracked</span>
        <span
          className={cx(
            "data font-semibold transition-colors duration-500",
            downCount > 0 ? "text-alert" : "text-signal"
          )}
        >
          {downCount === 0 ? "ALL SYSTEMS NOMINAL" : `${downCount} DOWN`}
        </span>
      </div>
    </div>
  );
}
