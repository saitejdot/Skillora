"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, GraduationCap, Check, FolderGit2, ArrowUpRight } from "lucide-react";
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

  const primaryCategory = services[0]?.subcategory.category?.name;

  return (
    <div
      className={`group relative flex h-full flex-col rounded-[22px] border bg-white p-2 transition-all duration-300 hover:shadow-[0_16px_36px_-20px_rgba(23,23,23,0.28)] ${
        selected
          ? "border-emerald-700 ring-2 ring-emerald-700/15"
          : "border-slate-200/60 hover:border-slate-300/80"
      }`}
    >
      {/* Identity panel */}
      <div className="rounded-2xl bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/students/${studentProfile.id}`}
            className="group/author flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
          >
            <Avatar fallback={user.fullName} size="lg" className="h-12 w-12 text-sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-[15.5px] font-medium tracking-[-0.02em] text-slate-900 transition-colors group-hover/author:text-emerald-800">
                  {user.fullName}
                </h3>
                {user.isVerified && (
                  <span title="Verified College Student" className="inline-flex">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                  </span>
                )}
              </div>
              {university && (
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-muted">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{university}</span>
                </p>
              )}
              {degree && <p className="mt-0.5 truncate text-[11px] text-slate-400">{degree}</p>}
            </div>
          </Link>

          {selectable && onToggleSelect ? (
            <button
              type="button"
              onClick={() => onToggleSelect(studentProfile.id)}
              aria-pressed={selected}
              className={`btn btn-sm h-8 px-3 text-xs ${
                selected ? "btn-primary" : "btn-secondary"
              }`}
            >
              {selected && <Check className="h-3.5 w-3.5" />}
              <span>{selected ? "Selected" : "Select"}</span>
            </button>
          ) : (
            <span className="arrow-chip" aria-hidden>
              <ArrowUpRight className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        {primaryCategory && (
          <span className="tag-mono">{`{ ${primaryCategory.toLowerCase()} }`}</span>
        )}

        {/* Bio */}
        <p className="mt-2 min-h-[2.5rem] text-[13px] leading-relaxed text-ink-muted line-clamp-2">
          {bio || "College freelancer ready to collaborate via Request Rooms."}
        </p>

        {/* Offered services */}
        {services.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {services.slice(0, 3).map((svc) => (
              <span key={svc.id} className="chip chip-brand">
                {svc.subcategory.name}
              </span>
            ))}
            {services.length > 3 && (
              <span className="self-center text-[11px] text-slate-400">
                +{services.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {skills.slice(0, 4).map((s) => (
              <span key={s.skill.id} className="chip chip-muted">
                {s.skill.name}
              </span>
            ))}
          </div>
        )}

        {/* Price and action */}
        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
            <div>
              {lowestStartingPrice ? (
                <>
                  <span className="block text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                    Starting at
                  </span>
                  <span className="text-lg font-medium tracking-[-0.03em] text-slate-900">
                    {formatPrice(lowestStartingPrice)}
                  </span>
                </>
              ) : (
                <span className="flex items-center gap-1 text-xs text-ink-muted">
                  <FolderGit2 className="h-3.5 w-3.5 text-slate-400" />
                  {studentProfile._count?.portfolios ?? 0} Portfolio items
                </span>
              )}
            </div>

            <Link href={`/students/${studentProfile.id}`} className="btn btn-sm btn-primary">
              View Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
