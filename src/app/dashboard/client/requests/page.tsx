"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PlusCircle, FileText, Loader2, Clock, Users, CheckCircle2 } from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";

export default function ClientRequestsListPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "OPEN" | "ACCEPTED" | "CANCELLED">("ALL");

  useEffect(() => {
    fetch("/api/requests/my")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.requests) setRequests(d.requests);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <span className="text-xs">Loading your Request Rooms...</span>
      </div>
    );
  }

  const filtered =
    filter === "ALL" ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Request Rooms ({requests.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review student proposals, compare ₹ INR quotes, and select your provider.
          </p>
        </div>

        <Link
          href="/dashboard/client/requests/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors self-start"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create Request Room</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {(["ALL", "OPEN", "ACCEPTED", "CANCELLED"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === tab
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white border border-slate-200 p-8">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            No Request Rooms in this category
          </h3>
          <Link
            href="/dashboard/client/requests/new"
            className="inline-block mt-4 px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl"
          >
            Create Request Room
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((room) => (
            <div
              key={room.id}
              className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {room.category.name} • {room.subcategory.name}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {room.participationMode === "DYNAMIC_SELECTION"
                        ? `Dynamic (${room._count?.invites || 0} selected)`
                        : "All Providers"}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        room.status === "ACCEPTED"
                          ? "bg-emerald-100 text-emerald-800"
                          : room.status === "OPEN"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {room.status}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {room.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {room.description}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Max Budget
                  </span>
                  <span className="text-xl font-black text-slate-900">
                    {formatPrice(room.maxBudget)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-indigo-700">
                    <Users className="w-3.5 h-3.5" />
                    {room._count?.proposals || 0} proposal(s) received
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Proposals due {formatDate(room.proposalDeadline)}
                  </span>
                  {room.acceptance && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selected: {room.acceptance.studentProfile.user.fullName}
                      </span>
                    </>
                  )}
                </div>

                <Link
                  href={`/dashboard/client/requests/${room.id}`}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold transition-colors self-start sm:self-auto"
                >
                  {room.status === "ACCEPTED"
                    ? "View Match & Contact"
                    : "Compare Proposals"}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
