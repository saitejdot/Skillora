"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Briefcase,
  Compass,
  FileText,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Loader2,
  PhoneCall,
} from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";

export default function StudentOverviewPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<any[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [servicesCount, setServicesCount] = useState(0);

  useEffect(() => {
    async function loadData() {
      try {
        const [reqRes, propRes, svcRes] = await Promise.all([
          fetch("/api/requests?eligibleOnly=true"),
          fetch("/api/proposals/my"),
          fetch("/api/students/me/services"),
        ]);

        if (reqRes.ok) {
          const d = await reqRes.json();
          setRequests(d.requests || []);
        }
        if (propRes.ok) {
          const d = await propRes.json();
          setProposals(d.proposals || []);
        }
        if (svcRes.ok) {
          const d = await svcRes.json();
          setServicesCount((d.services || []).filter((s: any) => s.isActive).length);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (session?.user) {
      loadData();
    }
  }, [session?.user]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading student dashboard...</span>
      </div>
    );
  }

  const acceptedCount = proposals.filter((p) => p.status === "ACCEPTED").length;
  const submittedCount = proposals.filter((p) => p.status === "SUBMITTED").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Welcome, {session?.user?.fullName || session?.user?.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Discover eligible Request Rooms, manage your offered services, and track your proposals in ₹ INR.
          </p>
        </div>

        <Link
          href="/dashboard/student/requests"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-colors self-start sm:self-auto"
        >
          <Compass className="w-4 h-4" />
          <span>Discover Request Rooms</span>
        </Link>
      </div>

      {!session?.user?.isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs">
              <p className="font-semibold text-amber-900">Get Campus Verified</p>
              <p className="text-amber-700">
                Submit your Indian university ID card for admin review to display the Verified Student badge on your profile and proposals.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/student/profile"
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shrink-0"
          >
            Verify Now
          </Link>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <Briefcase className="w-4 h-4 text-emerald-700" />
            <span className="text-[10px] font-semibold uppercase">Services</span>
          </div>
          <p className="text-2xl font-semibold text-slate-900">{servicesCount}</p>
          <span className="text-[11px] text-slate-500">Active Subcategories</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <Compass className="w-4 h-4 text-indigo-600" />
            <span className="text-[10px] font-semibold uppercase">Eligible Rooms</span>
          </div>
          <p className="text-2xl font-semibold text-indigo-600">{requests.length}</p>
          <span className="text-[11px] text-slate-500">Matching Open Rooms</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <FileText className="w-4 h-4 text-amber-600" />
            <span className="text-[10px] font-semibold uppercase">Active Quotes</span>
          </div>
          <p className="text-2xl font-semibold text-amber-600">{submittedCount}</p>
          <span className="text-[11px] text-slate-500">Awaiting Client Decision</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <PhoneCall className="w-4 h-4 text-teal-600" />
            <span className="text-[10px] font-semibold uppercase">Accepted</span>
          </div>
          <p className="text-2xl font-semibold text-teal-600">{acceptedCount}</p>
          <span className="text-[11px] text-slate-500">Contacts Unlocked</span>
        </div>
      </div>

      {/* Matching Request Rooms */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Eligible Request Rooms for You
          </h2>
          <Link
            href="/dashboard/student/requests"
            className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
          >
            Browse all open rooms <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white border border-slate-200/70 p-6 space-y-2">
            <p className="text-xs text-slate-500">
              No matching open Request Rooms found right now. Make sure you have added your offered subcategories!
            </p>
            <Link
              href="/dashboard/student/services"
              className="inline-block px-4 py-2 rounded-full bg-ink text-white text-xs font-semibold hover:bg-ink-soft"
            >
              Manage Offered Services
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {req.subcategory.name}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {req.participationMode === "DYNAMIC_SELECTION"
                        ? "Private Invite"
                        : "Open to Providers"}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                    {req.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {req.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs">
                    <span className="text-slate-400">Max Budget: </span>
                    <span className="font-semibold text-slate-900">
                      {formatPrice(req.maxBudget)}
                    </span>
                    <span className="text-slate-400 ml-2">
                      • Due {formatDate(req.proposalDeadline)}
                    </span>
                  </div>

                  <Link
                    href={`/dashboard/student/requests/${req.id}`}
                    className="px-3.5 py-1.5 rounded-full bg-ink hover:bg-ink-soft text-white text-xs font-semibold transition-colors"
                  >
                    {req.ownProposal ? "View Proposal" : "Submit Proposal"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Proposals */}
      {proposals.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Your Recent Proposals</h2>
            <Link
              href="/dashboard/student/proposals"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View all &rarr;
            </Link>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
            {proposals.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {p.requestRoom.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Quote: {formatPrice(p.quotation)} • {p.estimatedDurationDays} days
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase ${
                      p.status === "ACCEPTED"
                        ? "bg-emerald-100 text-emerald-800"
                        : p.status === "REJECTED"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.status}
                  </span>
                  <Link
                    href={`/dashboard/student/proposals`}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    {p.status === "ACCEPTED" ? "View Client Contact" : "Details"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
