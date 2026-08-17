import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

const boardDemo = [
  { name: "Retort Unit 3", id: "AST-1F02A9", status: "operational" },
  { name: "Conveyor Line B", id: "AST-88C110", status: "down" },
  { name: "Cold Room Compressor", id: "AST-3E7712", status: "operational" },
  { name: "Metal Detector 2", id: "AST-C4021B", status: "operational" },
  { name: "Forklift 04", id: "AST-90AA5D", status: "retired" },
];

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");

  const features = [
    { title: "Asset Registry", desc: "Every machine, its location, service history, and current status in one register." },
    { title: "Work Orders", desc: "Preventive and corrective tickets with priority, assignment, and cost tracking." },
    { title: "Automatic Status Tracking", desc: "Opening a corrective ticket marks the asset down; completing it restores it and logs the service date." },
    { title: "Parts Inventory", desc: "Track stock on hand, log usage and restocks, and see reorder levels at a glance." },
    { title: "Audit-Ready Reports", desc: "Export the asset register, work order history, and parts inventory as CSV." },
    { title: "Multi-user Access", desc: "Your whole maintenance team logs in under one account with shared, real-time records." },
  ];

  return (
    <main className="min-h-screen">
      <nav className="border-b border-ink-line">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-sm bg-amber flex items-center justify-center text-ink font-display font-bold text-lg">
              T
            </div>
            <span className="font-display font-bold text-lg tracking-wide">TORQUE</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-secondary">Log in</Link>
            <Link href="/register" className="btn-primary">Get started</Link>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <p className="eyebrow mb-4">Maintenance & Asset Management</p>
          <h1 className="text-5xl font-display font-bold tracking-tight leading-[1.05]">
            Know the status of every machine, right now.
          </h1>
          <p className="mt-5 text-lg text-paper-dim max-w-lg">
            Torque gives maintenance teams one place to track assets, open and close work orders,
            and keep spare parts stocked — so downtime gets shorter, not longer.
          </p>
          <div className="mt-8 flex items-center gap-4">
            <Link href="/register" className="btn-primary px-6 py-3 text-base">Start free</Link>
            <Link href="/login" className="btn-secondary px-6 py-3 text-base">I have an account</Link>
          </div>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="eyebrow">Asset Status Board</span>
            <span className="font-mono text-xs text-paper-faint">LIVE</span>
          </div>
          {boardDemo.map((row) => (
            <div key={row.id} className="board-row">
              <span className="flex items-center gap-3">
                <span className={`status-dot ${row.status}`} />
                {row.name}
              </span>
              <span className="flex items-center gap-4">
                <span className="text-paper-faint">{row.id}</span>
                <span
                  className={
                    row.status === "operational"
                      ? "text-moss"
                      : row.status === "down"
                      ? "text-rust"
                      : "text-paper-faint"
                  }
                >
                  {row.status.toUpperCase()}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div key={f.title} className="panel p-6">
              <h3 className="font-display font-bold text-lg tracking-wide">{f.title}</h3>
              <p className="mt-2 text-sm text-paper-dim">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-ink-line py-8 text-center text-sm font-mono text-paper-faint">
        © {new Date().getFullYear()} TORQUE — built for maintenance teams of every size.
      </footer>
    </main>
  );
}
