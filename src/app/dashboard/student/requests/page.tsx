"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Compass,
  Clock,
  CheckCircle2,
  Lock,
  Loader2,
  FileText,
} from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";

export default function StudentDiscoverRequestsPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [subcategorySlug, setSubcategorySlug] = useState("");
  const [skill, setSkill] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [eligibleOnly, setEligibleOnly] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.categories) setCategories(d.categories);
      })
      .catch(() => {});
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (categorySlug) params.set("category", categorySlug);
      if (subcategorySlug) params.set("subcategory", subcategorySlug);
      if (skill) params.set("skill", skill);
      if (minBudget) params.set("minBudget", minBudget);
      if (maxBudget) params.set("maxBudget", maxBudget);
      if (eligibleOnly) params.set("eligibleOnly", "true");

      const res = await fetch(`/api/requests?${params.toString()}`);
      if (res.ok) {
        const d = await res.json();
        setRequests(d.requests || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [categorySlug, subcategorySlug, eligibleOnly]);

  const activeCategory = categories.find((c) => c.slug === categorySlug);
  const subcategories = activeCategory?.subcategories || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Discover Request Rooms
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse active client Request Rooms, inspect requirements, and submit confidential proposals in ₹ INR.
          </p>
        </div>

        <Link
          href="/dashboard/student/services"
          className="px-4 py-2 rounded-xl border border-slate-200/70 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold shadow-[0_1px_3px_rgba(23,23,23,0.05)] transition-colors self-start"
        >
          Manage Offered Subcategories
        </Link>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchRequests();
        }}
        className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Keywords or title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <select
            value={categorySlug}
            onChange={(e) => {
              setCategorySlug(e.target.value);
              setSubcategorySlug("");
            }}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={subcategorySlug}
            onChange={(e) => setSubcategorySlug(e.target.value)}
            disabled={subcategories.length === 0}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900 disabled:opacity-50"
          >
            <option value="">All Subcategories</option>
            {subcategories.map((sub: any) => (
              <option key={sub.id} value={sub.slug}>
                {sub.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Skill (e.g. Premiere Pro)"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              placeholder="Min ₹ Budget"
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
              className="w-32 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
            <input
              type="number"
              placeholder="Max ₹ Budget"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="w-32 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => setEligibleOnly(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700 focus:ring-ink/5"
              />
              <span>Only show rooms I qualify for</span>
            </label>
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-ink hover:bg-ink-soft text-white text-xs font-semibold rounded-full"
          >
            Search Requests
          </button>
        </div>
      </form>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
          <span className="text-xs">Loading Request Rooms...</span>
        </div>
      ) : requests.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white border border-slate-200/70 p-8">
          <Compass className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">
            No matching Request Rooms found
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Try widening your filters or adding more service subcategories in your profile.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((room) => (
            <div
              key={room.id}
              className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] hover:border-emerald-500/40 transition-colors space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {room.category.name} • {room.subcategory.name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase ${
                        room.participationMode === "DYNAMIC_SELECTION"
                          ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {room.participationMode === "DYNAMIC_SELECTION"
                        ? "Dynamic Selection (Invited)"
                        : "All Service Providers"}
                    </span>
                    {room.isEligible ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> Eligible to Propose
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                        <Lock className="w-3 h-3" /> Add {room.subcategory.name} to qualify
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-slate-900">
                    {room.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {room.description}
                  </p>
                </div>

                <div className="sm:text-right shrink-0 space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                    Max Budget
                  </span>
                  <span className="text-xl font-semibold text-slate-900">
                    {formatPrice(room.maxBudget)}
                  </span>
                </div>
              </div>

              {room.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {room.skills.map((sk: any) => (
                    <span
                      key={sk.id}
                      className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium"
                    >
                      {sk.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-500">
                  <span>
                    Posted by{" "}
                    <strong className="text-slate-800">
                      {room.clientProfile?.organizationName ||
                        room.clientProfile?.user?.fullName}
                    </strong>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    Proposals due {formatDate(room.proposalDeadline)}
                  </span>
                  <span>•</span>
                  <span>Work due {formatDate(room.workDeadline)}</span>
                  {room.mediaCount > 0 && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-indigo-600 font-semibold">
                        <FileText className="w-3.5 h-3.5" />
                        {room.mediaCount} Reference File(s)
                      </span>
                    </>
                  )}
                </div>

                <Link
                  href={`/dashboard/student/requests/${room.id}`}
                  className="px-4 py-2 rounded-full bg-ink hover:bg-ink-soft text-white text-xs font-semibold transition-colors self-start sm:self-auto"
                >
                  {room.ownProposal
                    ? "View / Edit My Proposal"
                    : "Inspect & Submit Proposal"}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
