"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(search)}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleActive = async (userId: string, currentActive: boolean) => {
    setUpdatingId(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, isActive: !currentActive }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, isActive: !currentActive } : u))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading users...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            User Management ({users.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse registered students and clients, inspect profiles, and activate or deactivate accounts.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchUsers();
          }}
          className="relative max-w-xs w-full"
        >
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-slate-200/70 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-5 py-3.5">User</th>
              <th className="px-5 py-3.5">Role</th>
              <th className="px-5 py-3.5">Affiliation</th>
              <th className="px-5 py-3.5">Verification</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar fallback={u.fullName} size="sm" />
                    <div>
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] ${
                      u.role === "ADMIN"
                        ? "bg-purple-100 text-purple-800"
                        : u.role === "STUDENT"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-indigo-100 text-indigo-800"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-5 py-4 text-slate-700">
                  {u.studentProfile?.university ||
                    u.clientProfile?.organizationName ||
                    "—"}
                </td>
                <td className="px-5 py-4">
                  {u.isVerified ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-slate-400 text-[11px]">Unverified</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  {u.isActive ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-semibold">
                      Deactivated
                    </span>
                  )}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {u.studentProfile?.id && (
                      <Link
                        href={`/students/${u.studentProfile.id}`}
                        target="_blank"
                        className="p-1.5 text-slate-400 hover:text-emerald-700 rounded-lg"
                        title="View Public Profile"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}

                    {u.role !== "ADMIN" && (
                      <button
                        onClick={() => handleToggleActive(u.id, u.isActive)}
                        disabled={updatingId === u.id}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          u.isActive
                            ? "bg-red-50 text-red-700 hover:bg-red-100"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {u.isActive ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
