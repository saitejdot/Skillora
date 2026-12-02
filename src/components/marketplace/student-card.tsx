"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, GraduationCap, Briefcase, Check, FolderGit2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatPrice } from "@/lib/utils";

export interface StudentCardProps {
  studentProfile: {
    id: string;
    userId: string;
    bio?: string | null;
    university?: string | null;
    degree?: string | null;
    department?: string | null;
    graduationYear?: number | null;
    profileImageUrl?: string | null;
    user: {
      id: string;
      fullName: string;
      avatar?: string | null;
      isVerified: boolean;
    };
    skills?: { skill: { id: string; name: string } }[];
    services?: {
      id: string;
      title?: string | null;
      startingPrice?: number | null;
      subcategory: {
        id: string;
        name: string;
        slug: string;
        category?: { name: string; slug: string };
      };
    }[];
    _count?: {
      portfolios?: number;
      acceptances?: number;
    };
  };
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (studentProfileId: string) => void;
}

export function StudentCard({
  studentProfile,
  selectable = false,
  selected = false,
  onToggleSelect,
}: StudentCardProps) {
  const { user, university, degree, bio, skills = [], services = [] } = studentProfile;

  const lowestStartingPrice = services
    .map((s) => s.startingPrice)
    .filter((p): p is number => typeof p === "number" && p > 0)
    .sort((a, b) => a - b)[0];

  return (
    <div
      className={`group relative flex flex-col rounded-xl border bg-white shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${
        selected
          ? "border-emerald-600 ring-2 ring-emerald-500/20"
          : "border-slate-200"
      }`}
    >
      {/* Top gradient accent */}
      <div className="h-2 bg-gradient-to-r from-emerald-500 to-teal-500" />

      <div className="flex flex-1 flex-col p-5 space-y-3">
        {/* Header with Avatar + Verification + Select Checkbox */}
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/students/${studentProfile.id}`}
            className="flex items-center gap-3 min-w-0 flex-1 group/author"
          >
            <Avatar
              src={studentProfile.profileImageUrl || user.avatar}
              fallback={user.fullName}
              size="md"
              className="ring-2 ring-emerald-500/10 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-slate-900 truncate group-hover/author:text-emerald-600 transition-colors">
                  {user.fullName}
                </h3>
                {user.isVerified && (
                  <span title="Verified College Student" className="inline-flex">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  </span>
                )}
              </div>
              {university && (
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1 truncate">
                  <GraduationCap className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span className="truncate">{university}</span>
                </p>
              )}
              {degree && (
                <p className="text-[10px] text-slate-400 truncate">{degree}</p>
              )}
            </div>
          </Link>

          {selectable && onToggleSelect && (
            <button
              type="button"
              onClick={() => onToggleSelect(studentProfile.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors shrink-0 ${
                selected
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
              }`}
            >
              {selected && <Check className="w-3 h-3" />}
              <span>{selected ? "Selected" : "Select"}</span>
            </button>
          )}
        </div>

        {/* Bio */}
        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {bio || "College freelancer ready to collaborate via Request Rooms."}
        </p>

        {/* Offered Services / Subcategories */}
        {services.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Briefcase className="w-3 h-3" />
              Services Offered
            </span>
            <div className="flex flex-wrap gap-1.5">
              {services.slice(0, 3).map((svc) => (
                <span
                  key={svc.id}
                  className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-semibold"
                >
                  {svc.subcategory.name}
                </span>
              ))}
              {services.length > 3 && (
                <span className="text-[10px] text-slate-400 self-center">
                  +{services.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1 flex-1 items-start content-start">
            {skills.slice(0, 4).map((s) => (
              <span
                key={s.skill.id}
                className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-medium"
              >
                {s.skill.name}
              </span>
            ))}
          </div>
        )}

        {/* Footer row */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            {lowestStartingPrice ? (
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  Typical From
                </span>
                <span className="text-sm font-extrabold text-slate-900">
                  {formatPrice(lowestStartingPrice)}
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <FolderGit2 className="w-3.5 h-3.5 text-slate-400" />
                {studentProfile._count?.portfolios ?? 0} Portfolio items
              </span>
            )}
          </div>

          <Link
            href={`/students/${studentProfile.id}`}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
          >
            View Profile
          </Link>
        </div>
      </div>
    </div>
  );
}
