"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  FileText,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<any>(null);
  const [recentRooms, setRecentRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch("/api/admin/stats");
        if (res.ok) {
          const data = await res.json();
          setStats(data.stats);
          setRecentRooms(data.recentRooms || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading platform analytics...</span>
      </div>
    );
  }

  const s = stats || {};

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Marketplace Metrics &amp; Moderation
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Overview across Skillora students, clients, categories, Request Rooms, and accepted matches.
        </p>
      </div>

      {s.pendingVerifications > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs">
              <span className="font-semibold text-amber-900">
                {s.pendingVerifications} Student Verification Requests Awaiting Review
              </span>
              <p className="text-amber-700">
                Review college ID card submissions to approve verified student status.
              </p>
            </div>
          </div>
          <Link
            href="/admin/verifications"
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-colors shrink-0"
          >
            Review Queue
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <Users className="w-4 h-4 text-emerald-700" />
            <span className="text-[10px] font-semibold uppercase">Users</span>
          </div>
          <p className="text-3xl font-semibold text-slate-900">{s.totalUsers || 0}</p>
          <span className="text-[11px] text-slate-500">
            {s.totalClients || 0} Clients • {s.totalStudents || 0} Students
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span className="text-[10px] font-semibold uppercase">Taxonomy</span>
          </div>
          <p className="text-3xl font-semibold text-blue-600">{s.totalCategories || 0}</p>
          <span className="text-[11px] text-slate-500">
            {s.totalSubcategories || 0} Active Subcategories
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span className="text-[10px] font-semibold uppercase">Request Rooms</span>
          </div>
          <p className="text-3xl font-semibold text-indigo-600">
            {s.totalRequestRooms || 0}
          </p>
          <span className="text-[11px] text-slate-500">
            {s.openRequestRooms || 0} Open Now
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            <span className="text-[10px] font-semibold uppercase">Matches</span>
          </div>
          <p className="text-3xl font-semibold text-teal-600">
            {s.acceptedMatches || 0}
          </p>
          <span className="text-[11px] text-slate-500">
            Out of {s.totalProposals || 0} Proposals
          </span>
        </div>
      </div>

      {/* Accepted Volume INR */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md flex items-center justify-between">
        <div>
          <span className="text-xs uppercase font-semibold text-emerald-400 tracking-wider">
            Accepted Proposal Volume (INR)
          </span>
          <p className="text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
            {formatPrice(s.acceptedVolumeINR || 0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cumulative value of matched student Request Room proposals.
          </p>
        </div>
        <TrendingUp className="w-12 h-12 text-emerald-500/40 hidden sm:block" />
      </div>

      {/* Recent Request Rooms */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Recent Request Rooms</h2>
        {recentRooms.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white border border-slate-200/70 text-slate-400 text-xs">
            No Request Rooms created yet.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-5 py-3.5">Max Budget</th>
                  <th className="px-5 py-3.5">Proposals</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 max-w-xs truncate">
                      {room.title}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {room.category?.name} • {room.subcategory?.name}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {room.clientProfile?.organizationName ||
                        room.clientProfile?.user?.fullName}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {formatPrice(room.maxBudget)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {room._count?.proposals || 0}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          room.status === "ACCEPTED"
                            ? "bg-emerald-100 text-emerald-800"
                            : room.status === "OPEN"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {room.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
