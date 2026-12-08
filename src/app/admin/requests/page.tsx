"use client";

import React, { useState, useEffect } from "react";
import { Search, Loader2, AlertTriangle } from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";

export default function AdminRequestsAndReportsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [reqRes, repRes] = await Promise.all([
        fetch(`/api/admin/requests?search=${encodeURIComponent(search)}`),
        fetch("/api/reports"),
      ]);
      if (reqRes.ok) {
        const d = await reqRes.json();
        setRequests(d.requests || []);
      }
      if (repRes.ok) {
        const d = await repRes.json();
        setReports(d.reports || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleModerateRoom = async (requestRoomId: string, status: string) => {
    await fetch("/api/admin/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestRoomId, status }),
    });
    loadAll();
  };

  const handleResolveReport = async (reportId: string, status: string) => {
    await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    loadAll();
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading Request Rooms &amp; moderation reports...</span>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Request Rooms &amp; Moderation ({requests.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Audit Request Rooms across the platform and review abuse reports.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadAll();
          }}
          className="relative max-w-xs w-full"
        >
          <input
            type="text"
            placeholder="Search rooms or clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-slate-200/70 rounded-xl"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </form>
      </div>

      {/* Request Rooms Table */}
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-5 py-3.5">Room Title</th>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Client</th>
              <th className="px-5 py-3.5">Budget</th>
              <th className="px-5 py-3.5">Proposals</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Moderation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 font-semibold text-slate-900 max-w-xs truncate">
                  {r.title}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {r.category?.name} • {r.subcategory?.name}
                </td>
                <td className="px-5 py-4 text-slate-800">
                  {r.clientProfile?.organizationName ||
                    r.clientProfile?.user?.fullName}
                </td>
                <td className="px-5 py-4 font-semibold text-slate-900">
                  {formatPrice(r.maxBudget)}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {r._count?.proposals || 0}
                </td>
                <td className="px-5 py-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-slate-100 text-slate-700">
                    {r.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  {r.status === "OPEN" ? (
                    <button
                      onClick={() => handleModerateRoom(r.id, "CLOSED")}
                      className="px-3 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold"
                    >
                      Close Room
                    </button>
                  ) : r.status === "CLOSED" ? (
                    <button
                      onClick={() => handleModerateRoom(r.id, "OPEN")}
                      className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
                    >
                      Reopen
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reports Moderation */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          Platform Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-white border border-slate-200/70 text-xs text-slate-400">
            No user or Request Room reports submitted.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">
                    Reported by {rep.reporter?.fullName} • {formatDate(rep.createdAt)}
                  </p>
                  <p className="text-slate-700">{rep.reason}</p>
                  <span className="inline-block text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {rep.status}
                  </span>
                </div>
                {rep.status === "PENDING" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleResolveReport(rep.id, "RESOLVED")}
                      className="px-3 py-1.5 rounded-full bg-ink text-white font-semibold"
                    >
                      Mark Resolved
                    </button>
                    <button
                      onClick={() => handleResolveReport(rep.id, "DISMISSED")}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
