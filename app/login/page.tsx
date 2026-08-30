"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import AuthShell from "@/components/AuthShell";
import { ErrorNote, Spinner } from "@/components/ui/Feedback";
import { IconArrowRight } from "@/components/ui/Icons";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", { email, password, redirect: false });
      // A failed sign-in can come back either with `error` set or simply with
      // `ok: false`; the previous version only checked the first and silently
      // did nothing for the second.
      if (!res || res.error || !res.ok) {
        setError("Invalid email or password.");
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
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
          autoComplete="current-password"
          required
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
      </div>

      {error && <ErrorNote message={error} />}

      <button type="submit" disabled={loading} className="btn-primary group w-full py-2.5">
        {loading ? (
          <>
            <Spinner />
            Signing in…
          </>
        ) : (
          <>
            Log in
            <IconArrowRight className="nudge-x h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}


export default function LoginPage() {
  return (
    <AuthShell
      title="Log in"
      subtitle="Pick up where your shift left off."
      footer={
        <>
          No account?{" "}
          <Link href="/register" className="font-medium text-signal hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="skeleton h-48 w-full rounded-lg" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
