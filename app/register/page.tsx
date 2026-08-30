"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { ErrorNote, Spinner } from "@/components/ui/Feedback";
import { IconArrowRight, IconCheck } from "@/components/ui/Icons";
import { readJson } from "@/lib/utils";
import { cx } from "@/lib/utils";

const rules = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "A letter and a number", test: (p: string) => /[a-z]/i.test(p) && /\d/.test(p) },
];

export default function RegisterPage() {
  const router = useRouter();
  const [orgName, setOrgName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orgName, name, email, password }),
      });
      const result = await readJson<{ ok: boolean }>(res);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      const signInRes = await signIn("credentials", { email, password, redirect: false });
      if (!signInRes || signInRes.error || !signInRes.ok) {
        // The account exists — only the automatic sign-in failed, so send them
        // to the login form rather than leaving them on a dead screen.
        router.push("/login");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Sets up your organisation — invite the rest of the team after."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-signal hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="orgName">
            Company name
          </label>
          <input
            id="orgName"
            required
            minLength={2}
            className="input"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="e.g. Dzunde Foods"
          />
        </div>
        <div>
          <label className="label" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            required
            minLength={2}
            autoComplete="name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <ul className="mt-2.5 space-y-1">
            {rules.map((rule) => {
              const met = rule.test(password);
              return (
                <li
                  key={rule.label}
                  className={cx(
                    "flex items-center gap-2 text-xs transition-colors duration-300",
                    met ? "text-signal" : "text-fg-faint"
                  )}
                >
                  <span
                    className={cx(
                      "flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all duration-300",
                      met ? "scale-110 border-signal bg-signal/20" : "border-edge-lit"
                    )}
                  >
                    {met && <IconCheck className="h-2.5 w-2.5" />}
                  </span>
                  {rule.label}
                </li>
              );
            })}
          </ul>
        </div>

        {error && <ErrorNote message={error} />}

        <button type="submit" disabled={loading} className="btn-primary group w-full py-2.5">
          {loading ? (
            <>
              <Spinner />
              Creating account…
            </>
          ) : (
            <>
              Create account
              <IconArrowRight className="nudge-x h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
