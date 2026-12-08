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
      className={`group relative flex h-full flex-col rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(15,23,42,0.25)] ${
        selected
          ? "border-emerald-500 ring-2 ring-emerald-500/20"
          : "border-slate-200/80 hover:border-slate-300"
      }`}
    >
      <div className="flex flex-1 flex-col p-5">
        {/* Header with Avatar + Verification + Select Checkbox */}
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/students/${studentProfile.id}`}
            className="flex items-center gap-3 min-w-0 flex-1 group/author rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Avatar
              fallback={user.fullName}
              size="lg"
              className="h-12 w-12 shrink-0 rounded-xl text-sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15px] font-semibold text-slate-900 truncate group-hover/author:text-emerald-700 transition-colors">
                  {user.fullName}
                </h3>
                {user.isVerified && (
                  <span title="Verified College Student" className="inline-flex">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  </span>
                )}
              </div>
              {university && (
                <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1 truncate">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{university}</span>
                </p>
              )}
              {degree && (
                <p className="mt-0.5 text-[11px] text-slate-400 truncate">{degree}</p>
              )}
            </div>
          </Link>

          {selectable && onToggleSelect && (
            <button
              type="button"
              onClick={() => onToggleSelect(studentProfile.id)}
              className={`btn btn-sm h-8 px-3 text-xs ${
                selected
                  ? "btn-primary"
                  : "btn-outline hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
              }`}
            >
              {selected && <Check className="w-3.5 h-3.5" />}
              <span>{selected ? "Selected" : "Select"}</span>
            </button>
          )}
        </div>

        {/* Bio */}
        <p className="mt-4 text-[13px] text-slate-600 line-clamp-2 leading-relaxed min-h-[2.5rem]">
          {bio || "College freelancer ready to collaborate via Request Rooms."}
        </p>

        {/* Offered Services / Subcategories */}
        {services.length > 0 && (
          <div className="mt-4">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Briefcase className="w-3 h-3" />
              Services Offered
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {services.slice(0, 3).map((svc) => (
                <span key={svc.id} className="chip chip-brand">
                  {svc.subcategory.name}
                </span>
              ))}
              {services.length > 3 && (
                <span className="text-[11px] text-slate-400 self-center">
                  +{services.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {skills.slice(0, 4).map((s) => (
              <span key={s.skill.id} className="chip chip-muted">
                {s.skill.name}
              </span>
            ))}
          </div>
        )}

        {/* Footer row */}
        <div className="mt-auto pt-5">
          <div className="pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
            <div>
              {lowestStartingPrice ? (
                <div>
                  <span className="text-[11px] text-slate-400 block">
                    Starting at
                  </span>
                  <span className="text-lg font-semibold tracking-tight text-slate-900">
                    {formatPrice(lowestStartingPrice)}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <FolderGit2 className="w-3.5 h-3.5 text-slate-400" />
                  {studentProfile._count?.portfolios ?? 0} Portfolio items
                </span>
              )}
            </div>

            <Link
              href={`/students/${studentProfile.id}`}
              className="btn btn-sm btn-dark group-hover:bg-emerald-600"
            >
              View Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
