import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import LiveBoard from "@/components/marketing/LiveBoard";
import { LogoMark, Wordmark } from "@/components/Logo";
import {
  IconArrowRight,
  IconAsset,
  IconGauge,
  IconParts,
  IconReport,
  IconSpark,
  IconTicket,
} from "@/components/ui/Icons";

const features = [
  {
    icon: IconAsset,
    title: "Asset Registry",
    desc: "Every machine, its location, serial number, service history and live status in one register.",
  },
  {
    icon: IconTicket,
    title: "Work Orders",
    desc: "Preventive and corrective tickets with priority, assignment and cost tracking on every job.",
  },
  {
    icon: IconGauge,
    title: "Status That Tells The Truth",
    desc: "Asset status is derived from open corrective tickets — never hand-maintained, never stale.",
  },
  {
    icon: IconParts,
    title: "Parts Inventory",
    desc: "Stock on hand, reorder levels, and a full usage and restock log behind every part.",
  },
  {
    icon: IconReport,
    title: "Audit-Ready Exports",
    desc: "Download the asset register, work order history and parts inventory as clean CSV.",
  },
  {
    icon: IconSpark,
    title: "Your Whole Team",
    desc: "Everyone logs in under one organisation and works from the same live records.",
  },
];

const steps = [
  { n: "01", title: "Register your equipment", body: "Add each machine once — category, location, serial, service dates." },
  { n: "02", title: "Raise tickets as things break", body: "A corrective ticket takes the asset down automatically the moment it's opened." },
  { n: "03", title: "Close out and move on", body: "Completing the last open ticket restores the asset and stamps the service date." },
];

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");

  return (
    <main className="min-h-screen overflow-x-hidden">
      {/* ------------------------------------------------------------ */}
      <nav className="sticky top-0 z-40 border-b border-edge/70 bg-deck/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="btn-secondary btn-sm sm:px-4 sm:py-2 sm:text-sm">
              Log in
            </Link>
            <Link href="/register" className="btn-primary btn-sm sm:px-4 sm:py-2 sm:text-sm">
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* ---------------------------- Hero -------------------------- */}
      <section className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
        {/* Ambient glow behind the hero */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/4 -z-10 h-72 w-72 animate-drift rounded-full bg-signal/20 blur-[120px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 right-10 -z-10 h-64 w-64 animate-drift rounded-full bg-flux/20 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />

        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <span
              className="reveal inline-flex items-center gap-2 rounded-full border border-edge-lit bg-white/[0.03] px-3 py-1.5"
              style={{ "--d": "40ms" } as React.CSSProperties}
            >
              <span className="dot dot-signal ring-pulse-signal rounded-full" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-fg-dim">
                Maintenance &amp; Asset Management
              </span>
            </span>

            <h1
              className="reveal mt-6 font-display text-[2.75rem] font-bold leading-[1.03] tracking-tight sm:text-6xl"
              style={{ "--d": "120ms" } as React.CSSProperties}
            >
              Know the status of
              <br />
              <span className="text-gradient">every machine</span>, right now.
            </h1>

            <p
              className="reveal mt-6 max-w-lg text-[15px] leading-relaxed text-fg-dim sm:text-base"
              style={{ "--d": "200ms" } as React.CSSProperties}
            >
              Torque gives maintenance teams one place to track assets, open and close work
              orders, and keep spare parts stocked — so downtime gets shorter, not longer.
            </p>

            <div
              className="reveal mt-9 flex flex-wrap items-center gap-3"
              style={{ "--d": "280ms" } as React.CSSProperties}
            >
              <Link href="/register" className="btn-primary group px-6 py-3 text-base">
                Start free
                <IconArrowRight className="nudge-x h-4 w-4" />
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3 text-base">
                I have an account
              </Link>
            </div>

            <dl
              className="reveal mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-edge pt-7"
              style={{ "--d": "360ms" } as React.CSSProperties}
            >
              {[
                ["Assets", "Unlimited"],
                ["Setup", "Under a minute"],
                ["Exports", "CSV, always"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-faint">
                    {label}
                  </dt>
                  <dd className="mt-1 font-display text-sm font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="reveal-scale" style={{ "--d": "260ms" } as React.CSSProperties}>
            <LiveBoard />
          </div>
        </div>
      </section>

      {/* -------------------------- Features ------------------------ */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="eyebrow">What you get</p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
            Built around how a maintenance shop actually runs.
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <article
                key={f.title}
                className="panel-interactive panel-crest reveal group overflow-hidden p-6"
                style={{ "--d": `${i * 70}ms` } as React.CSSProperties}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-edge-lit bg-raised text-signal transition-all duration-300 group-hover:border-signal/40 group-hover:bg-signal/10 group-hover:shadow-glow-signal">
                  <Icon />
                </span>
                <h3 className="mt-4 font-display text-[17px] font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-dim">{f.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ------------------------- How it works --------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="panel overflow-hidden p-8 sm:p-12">
          <p className="eyebrow">The loop</p>
          <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold">
            Three steps, then it runs itself.
          </h2>

          <ol className="relative mt-10 grid gap-8 sm:grid-cols-3">
            {/* Connecting rail behind the steps */}
            <span
              aria-hidden
              className="absolute left-0 top-5 hidden h-px w-full bg-gradient-to-r from-signal/50 via-flux/40 to-transparent sm:block"
            />
            {steps.map((s, i) => (
              <li
                key={s.n}
                className="reveal relative"
                style={{ "--d": `${i * 130}ms` } as React.CSSProperties}
              >
                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-signal/40 bg-deck font-mono text-xs font-semibold text-signal">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-dim">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ----------------------------- CTA -------------------------- */}
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-4 sm:px-6">
        <div className="panel relative overflow-hidden px-8 py-14 text-center sm:px-12">
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-full h-64 w-[36rem] -translate-x-1/2 -translate-y-1/2 animate-drift rounded-full bg-signal/20 blur-[100px]"
          />
          <h2 className="relative font-display text-3xl font-semibold sm:text-4xl">
            Stop guessing which machine is down.
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-sm text-fg-dim">
            Create your organisation, add your first asset, and have a working maintenance
            register before your next shift starts.
          </p>
          <Link
            href="/register"
            className="btn-primary group relative mt-8 px-7 py-3 text-base"
          >
            Create your account
            <IconArrowRight className="nudge-x h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-edge">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <Wordmark className="text-sm" />
          </div>
          <p className="data text-fg-faint">
            © {new Date().getFullYear()} — built for maintenance teams of every size.
          </p>
        </div>
      </footer>
    </main>
  );
}
