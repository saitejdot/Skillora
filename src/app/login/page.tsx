"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import { Loader2, ArrowRight, ShieldCheck, Sparkles, GraduationCap, Info } from "lucide-react";
import { AppRole, postLoginDestination } from "@/lib/roles";

// Demo accounts exist only when the seed script has been run against the
// database, so the shortcuts are shown only when that is explicitly enabled.
const SHOW_DEMO_LOGINS = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS === "true";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedUrl = searchParams.get("callbackUrl");
  const notice = searchParams.get("message");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
      });

      if (res?.error) {
        setError(res.error);
        setLoading(false);
      } else {
        // Route by the signed-in user's role: students land on their
        // dashboard; other roles keep their previous destination.
        const session = await getSession();
        const role = (session?.user?.role as AppRole | undefined) ?? null;
        router.push(postLoginDestination(role, requestedUrl));
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="w-full max-w-md auth-card">
      <div className="text-center mb-8">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
          <span className="brand-mark">S</span>
          <span className="text-xl font-semibold tracking-tight text-ink">
            Skillora
          </span>
        </Link>
        <h1 className="text-[1.75rem] font-medium tracking-tight text-ink leading-tight">
          Welcome back
        </h1>
        <p className="text-sm text-ink-muted mt-2">
          Sign in to your Skillora student or client account
        </p>
      </div>

      {notice && !error && (
        <div className="mb-6 flex items-start gap-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-6 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="login-email" className="field-label">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu.in"
            className="field-input"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-ink-muted hover:text-ink underline-offset-4 hover:underline mb-2"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="field-input"
          />
        </div>

        <button type="submit" disabled={loading} className="btn btn-lg btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Signing in…</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {SHOW_DEMO_LOGINS && (
        <div className="mt-8 pt-6 border-t border-slate-200/70">
          <span className="block tag-mono text-center mb-3">{"{ demo accounts }"}</span>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickLogin("aarav.sharma@lpu.in", "password123")}
              className="p-2.5 rounded-2xl bg-surface hover:bg-white border border-slate-200/60 text-ink font-medium transition-colors text-center"
            >
              <GraduationCap className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
              Student
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin("vikram.malhotra@client.in", "password123")}
              className="p-2.5 rounded-2xl bg-surface hover:bg-white border border-slate-200/60 text-ink font-medium transition-colors text-center"
            >
              <Sparkles className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
              Client
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin("admin@skillora.edu", "admin123")}
              className="p-2.5 rounded-2xl bg-surface hover:bg-white border border-slate-200/60 text-ink font-medium transition-colors text-center"
            >
              <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
              Admin
            </button>
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-ink-muted">
        Don&apos;t have an account yet?{" "}
        <Link href="/register" className="font-semibold text-ink underline-offset-4 hover:underline">
          Join Skillora
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="auth-shell">
      <Suspense fallback={<Loader2 className="w-8 h-8 animate-spin text-emerald-600" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
