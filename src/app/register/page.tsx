"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, ArrowRight, GraduationCap, Briefcase } from "lucide-react";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "STUDENT" ? "STUDENT" : "CLIENT";

  const [role, setRole] = useState<"STUDENT" | "CLIENT">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          role,
          university: role === "STUDENT" ? university.trim() : undefined,
          organizationName:
            role === "CLIENT" ? organizationName.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      const signInRes = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInRes?.error) {
        router.push("/login?message=Registration successful. Please sign in.");
      } else {
        router.push(
          role === "STUDENT"
            ? "/dashboard/student/profile"
            : "/dashboard/client/requests/new"
        );
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md auth-card">
      <div className="text-center mb-6">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
          <span className="brand-mark">S</span>
          <span className="text-xl font-semibold tracking-tight text-ink">
            Skillora
          </span>
        </Link>
        <h1 className="text-[1.75rem] font-medium leading-tight tracking-[-0.04em] text-ink">Create an account</h1>
        <p className="text-xs text-slate-500 mt-1">
          Join India&apos;s student freelance marketplace
        </p>
      </div>

      {error && (
        <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Role Selector */}
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-pill p-1">
        <button
          type="button"
          onClick={() => setRole("CLIENT")}
          className={`flex items-center justify-center gap-2 rounded-full py-2 text-xs font-semibold transition-all ${
            role === "CLIENT"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Briefcase className="w-4 h-4 text-indigo-600" />
          <span>Client (Hire Talent)</span>
        </button>
        <button
          type="button"
          onClick={() => setRole("STUDENT")}
          className={`flex items-center justify-center gap-2 rounded-full py-2 text-xs font-semibold transition-all ${
            role === "STUDENT"
              ? "bg-white text-emerald-800 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <GraduationCap className="w-4 h-4 text-emerald-700" />
          <span>Student (Offer Skills)</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Aarav Sharma"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. aarav.sharma@lpu.in"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Mobile Number (Private — unlocked only on match)
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91-9876543210"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        {role === "STUDENT" ? (
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              College / University *
            </label>
            <input
              type="text"
              required
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="e.g. Lovely Professional University"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Organization / Company (Optional)
            </label>
            <input
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="e.g. TechPulse Delhi Pvt. Ltd."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Password *
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-ink hover:bg-ink-soft active:bg-black text-white font-semibold text-sm rounded-full transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="auth-shell">
      <Suspense fallback={<Loader2 className="w-8 h-8 animate-spin text-emerald-700" />}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
