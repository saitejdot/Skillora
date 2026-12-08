"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { signOutToHome } from "@/lib/sign-out";
import { LogOut, Shield, User } from "lucide-react";

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Account Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your Skillora account details, contact privacy, and session security.
        </p>
      </div>

      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4">
        <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
          <User className="w-4 h-4 text-emerald-700" />
          Account Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-slate-400 uppercase font-semibold text-[10px]">Name</span>
            <p className="font-semibold text-slate-800 text-sm">
              {session?.user?.fullName || session?.user?.name}
            </p>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold text-[10px]">Email Address</span>
            <p className="font-semibold text-slate-800 text-sm">{session?.user?.email}</p>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold text-[10px]">Role</span>
            <p className="font-semibold text-emerald-700 text-sm">{session?.user?.role}</p>
          </div>
        </div>
        <div className="pt-2">
          <Link
            href={
              session?.user?.role === "STUDENT"
                ? "/dashboard/student/profile"
                : "/dashboard/client/profile"
            }
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Edit full profile &amp; contact number &rarr;
          </Link>
        </div>
      </div>

      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-3">
        <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-700" />
          Privacy &amp; Security
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Your password is encrypted with bcrypt hashing. Your email and mobile number stay hidden from public endpoints and are shared exclusively when a Request Room proposal is accepted.
        </p>
      </div>

      <div className="p-6 rounded-3xl bg-red-50/50 border border-red-200 flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold text-red-900">Sign Out of Session</h4>
          <p className="text-[11px] text-red-600">
            Sign out of your active Skillora session on this device.
          </p>
        </div>
        <button
          onClick={() => void signOutToHome()}
          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
