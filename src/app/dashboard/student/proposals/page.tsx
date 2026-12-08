"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  CheckCircle2,
  Loader2,
  PhoneCall,
  Mail,
  ExternalLink,
} from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";

export default function StudentMyProposalsPage() {
  const [proposals, setProposals] = useState<any[]>([]);
  const [contactsByUserId, setContactsByUserId] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProposals() {
      try {
        const res = await fetch("/api/proposals/my");
        if (res.ok) {
          const d = await res.json();
          const list = d.proposals || [];
          setProposals(list);

          // Unlock client contacts for ACCEPTED proposals
          const acceptedClientUserIds = list
            .filter((p: any) => p.status === "ACCEPTED")
            .map((p: any) => p.requestRoom?.clientProfile?.user?.id)
            .filter(Boolean);

          const uniqueIds = Array.from(new Set(acceptedClientUserIds)) as string[];
          const contactMap: Record<string, any> = {};
          await Promise.all(
            uniqueIds.map(async (uid) => {
              const cRes = await fetch(`/api/users/${uid}/contact`);
              if (cRes.ok) {
                const cData = await cRes.json();
                contactMap[uid] = cData.contact;
              }
            })
          );
          setContactsByUserId(contactMap);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadProposals();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading your proposals...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            My Proposals ({proposals.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track your private proposals, edit before deadlines, and view unlocked client contact info for accepted matches.
          </p>
        </div>

        <Link
          href="/dashboard/student/requests"
          className="px-4 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-colors self-start"
        >
          Discover More Requests
        </Link>
      </div>

      {proposals.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-white border border-slate-200/70 p-8">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">
            You haven&apos;t submitted any proposals yet
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Browse open Request Rooms and submit a proposal explaining your idea, approach, and ₹ quotation.
          </p>
          <Link
            href="/dashboard/student/requests"
            className="inline-block mt-4 px-5 py-2.5 bg-ink text-white text-xs font-semibold rounded-full"
          >
            Browse Request Rooms
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {proposals.map((prop) => {
            const clientUserId = prop.requestRoom?.clientProfile?.user?.id;
            const unlockedContact =
              prop.status === "ACCEPTED" && clientUserId
                ? contactsByUserId[clientUserId]
                : null;
            const canEdit =
              prop.status === "SUBMITTED" &&
              prop.requestRoom.status === "OPEN" &&
              new Date() <= new Date(prop.requestRoom.proposalDeadline);

            return (
              <div
                key={prop.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {prop.requestRoom.category.name} •{" "}
                        {prop.requestRoom.subcategory.name}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                          prop.status === "ACCEPTED"
                            ? "bg-emerald-100 text-emerald-800"
                            : prop.status === "REJECTED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {prop.status}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">
                      {prop.requestRoom.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Client:{" "}
                      {prop.requestRoom.clientProfile?.organizationName ||
                        prop.requestRoom.clientProfile?.user?.fullName}
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                      Your Quotation
                    </span>
                    <span className="text-xl font-semibold text-slate-900">
                      {formatPrice(prop.quotation)}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {prop.estimatedDurationDays} days estimated
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
                  <p>
                    <strong>Idea:</strong> {prop.proposedIdea}
                  </p>
                  <p>
                    <strong>Approach:</strong> {prop.approach}
                  </p>
                </div>

                {/* Unlocked Client Contact Card */}
                {unlockedContact && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>Match Confirmed — Client Contact Details Unlocked</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-emerald-700 uppercase font-semibold block">
                          Contact Name
                        </span>
                        <span className="font-semibold text-slate-900">
                          {unlockedContact.fullName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-emerald-700 uppercase font-semibold flex items-center gap-1">
                          <Mail className="w-3 h-3" /> Email
                        </span>
                        <a
                          href={`mailto:${unlockedContact.email}`}
                          className="font-semibold text-emerald-800 underline"
                        >
                          {unlockedContact.email}
                        </a>
                      </div>
                      <div>
                        <span className="text-[10px] text-emerald-700 uppercase font-semibold flex items-center gap-1">
                          <PhoneCall className="w-3 h-3" /> Mobile
                        </span>
                        <span className="font-semibold text-slate-900">
                          {unlockedContact.phone}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Proposal deadline: {formatDate(prop.requestRoom.proposalDeadline)}
                  </span>

                  <Link
                    href={`/dashboard/student/requests/${prop.requestRoom.id}`}
                    className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                  >
                    <span>
                      {canEdit ? "Edit Proposal" : "View Request Room"}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
