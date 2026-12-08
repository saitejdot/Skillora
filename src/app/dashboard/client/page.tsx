"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  Users,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";

export default function ClientOverviewPage() {
  const { data: session } = useSession();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/requests/my", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to load Request Rooms.");

      setRequests(data.requests || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh Request Rooms.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session?.user) return;

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadRequests();
    };

    void loadRequests();
    const interval = window.setInterval(refreshWhenVisible, 10000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [session?.user, loadRequests]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading client workspace...</span>
      </div>
    );
  }

  const openCount = requests.filter((r) => r.status === "OPEN").length;
  const acceptedCount = requests.filter((r) => r.status === "ACCEPTED").length;
  const totalProposals = requests.reduce(
    (sum, r) => sum + (r._count?.proposals || 0),
    0
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Welcome, {session?.user?.fullName || session?.user?.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create Request Rooms, compare private student proposals in ₹ INR, and unlock contact info upon selection.
          </p>
        </div>

        <Link
          href="/dashboard/client/requests/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-colors self-start"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create a Request Room</span>
        </Link>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <FileText className="w-4 h-4 text-emerald-700" />
            <span className="text-[10px] font-semibold uppercase">Rooms</span>
          </div>
          <p className="text-2xl font-semibold text-slate-900">{requests.length}</p>
          <span className="text-[11px] text-slate-500">Total Request Rooms</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <Clock className="w-4 h-4 text-amber-600" />
            <span className="text-[10px] font-semibold uppercase">Open</span>
          </div>
          <p className="text-2xl font-semibold text-amber-600">{openCount}</p>
          <span className="text-[11px] text-slate-500">Receiving Proposals</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <Users className="w-4 h-4 text-indigo-600" />
            <span className="text-[10px] font-semibold uppercase">Proposals</span>
          </div>
          <p className="text-2xl font-semibold text-indigo-600">{totalProposals}</p>
          <span className="text-[11px] text-slate-500">Received Quotes</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            <span className="text-[10px] font-semibold uppercase">Matched</span>
          </div>
          <p className="text-2xl font-semibold text-teal-600">{acceptedCount}</p>
          <span className="text-[11px] text-slate-500">Accepted Students</span>
        </div>
      </div>

      {/* Recent Rooms */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Your Request Rooms</h2>
          <Link
            href="/dashboard/client/requests"
            className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="py-14 text-center rounded-2xl bg-white border border-slate-200/70 p-8 space-y-3">
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              You haven&apos;t opened a Request Room yet. Describe your project, choose All Providers or Dynamic Selection, and compare student proposals.
            </p>
            <Link
              href="/dashboard/client/requests/new"
              className="inline-block px-5 py-2.5 bg-ink text-white text-xs font-semibold rounded-full"
            >
              Create Your First Request Room
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
            {requests.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      {r.subcategory.name}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {r.participationMode === "DYNAMIC_SELECTION"
                        ? "Dynamic Selection"
                        : "All Providers"}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{r.title}</h3>
                  <p className="text-[11px] text-slate-500">
                    Max Budget: <strong>{formatPrice(r.maxBudget)}</strong> •{" "}
                    {r._count?.proposals || 0} proposal(s) • Proposals due{" "}
                    {formatDate(r.proposalDeadline)}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase ${
                      r.status === "ACCEPTED"
                        ? "bg-emerald-100 text-emerald-800"
                        : r.status === "OPEN"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {r.status}
                  </span>
                  <Link
                    href={`/dashboard/client/requests/${r.id}`}
                    className="px-3.5 py-2 rounded-full bg-ink hover:bg-ink-soft text-white text-xs font-semibold transition-colors"
                  >
                    Compare &amp; Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
