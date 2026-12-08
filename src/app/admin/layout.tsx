"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ShieldAlert,
  Users,
  Layers,
  ShieldCheck,
  LayoutDashboard,
  Loader2,
  Menu,
  X,
  ArrowLeft,
  Sparkles,
  FileText,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
      </div>
    );
  }

  if (!session?.user || session.user.role !== "ADMIN") {
    return (
      <div className="page-container py-24">
        <div className="panel-card mx-auto max-w-lg p-10 text-center">
          <span className="icon-tile mx-auto bg-surface text-red-600">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-2xl font-medium tracking-[-0.03em] text-slate-900">
            Access restricted
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            This portal requires Skillora administrative privileges. Please sign in with an administrator account.
          </p>
          <Link
            href={session?.user ? "/" : "/login?callbackUrl=/admin"}
            className="btn btn-primary mt-6"
          >
            {session?.user ? "Back to marketplace" : "Go to log in"}
          </Link>
        </div>
      </div>
    );
  }

  const adminNav = [
    { label: "Platform Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Student Verifications", href: "/admin/verifications", icon: ShieldCheck },
    { label: "User Management", href: "/admin/users", icon: Users },
    { label: "Categories & Subcategories", href: "/admin/categories", icon: Layers },
    { label: "Skills Taxonomy", href: "/admin/skills", icon: Sparkles },
    { label: "Request Rooms & Reports", href: "/admin/requests", icon: FileText },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-surface md:flex-row">
      {/* Mobile header */}
      <div className="flex items-center justify-between border-b border-slate-200/70 bg-white px-4 py-3 md:hidden">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          Skillora Admin Console
        </span>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink transition-colors hover:bg-pill"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <aside
        className={`${
          mobileOpen ? "block" : "hidden"
        } w-full shrink-0 space-y-5 border-b border-slate-200/70 bg-white p-4 md:block md:min-h-[calc(100vh-4rem)] md:w-64 md:border-b-0 md:border-r`}
      >
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/50 bg-surface p-4">
          <span className="brand-mark">A</span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">Admin Portal</h2>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-700">
              Platform moderation
            </p>
          </div>
        </div>

        <nav className="space-y-1">
          {adminNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                  isActive ? "bg-pill text-ink" : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-emerald-700" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 pt-5">
          <Link
            href="/"
            className="flex items-center gap-2 px-3.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Marketplace</span>
          </Link>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
