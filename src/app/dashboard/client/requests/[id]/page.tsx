"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  Loader2,
  PhoneCall,
  Mail,
  Users,
  Film,
  FileText,
  Image as ImageIcon,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatPrice, formatDate, formatFileSize } from "@/lib/utils";

export default function ClientRequestRoomDetailPage() {
  const params = useParams<{ id: string }>();
  const roomId = params.id;

  const [room, setRoom] = useState<any>(null);
  const [unlockedContact, setUnlockedContact] = useState<any>(null);
  const [eligibleStudents, setEligibleStudents] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showInviteManager, setShowInviteManager] = useState(false);

  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [savingInvites, setSavingInvites] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/requests/${roomId}`, { cache: "no-store" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Unable to load Request Room");
        return;
      }

      const r = d.requestRoom;
      setRoom(r);

      if (r.acceptance) {
        const acceptedProp = r.proposals?.find(
          (p: any) => p.id === r.acceptance.proposalId
        );
        const studentUserId = acceptedProp?.studentProfile?.user?.id;
        if (studentUserId) {
          const cRes = await fetch(`/api/users/${studentUserId}/contact`);
          if (cRes.ok) {
            const cData = await cRes.json();
            setUnlockedContact(cData.contact);
          }
        }
      }

      if (r.participationMode === "DYNAMIC_SELECTION" && r.status === "OPEN") {
        const elRes = await fetch(`/api/requests/${roomId}/eligible-students`);
        if (elRes.ok) {
          const elData = await elRes.json();
          setEligibleStudents(elData.students || []);
          setSelectedIds(
            (elData.students || [])
              .filter((s: any) => s.isSelected)
              .map((s: any) => s.id)
          );
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    if (roomId) void loadRoom();
  }, [loadRoom, roomId]);

  const refreshProposals = useCallback(async () => {
    try {
      const res = await fetch(`/api/requests/${roomId}/proposals`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to refresh proposals.");

      setRoom((current: any) =>
        current ? { ...current, proposals: data.proposals || [] } : current
      );
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh proposals.");
    }
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshProposals();
    };

    const interval = window.setInterval(refreshWhenVisible, 10000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refreshProposals, roomId]);

  const handleAcceptProposal = async (proposalId: string, studentName: string) => {
    if (
      !confirm(
        `Accept ${studentName}'s proposal? This will lock the Request Room, reject other proposals, and unlock direct contact info for both parties.`
      )
    ) {
      return;
    }

    setAcceptingId(proposalId);
    setError("");
    setMessage("");

    try {
      const res = await fetch(`/api/proposals/${proposalId}/accept`, {
        method: "POST",
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Acceptance failed");

      setMessage(d.message);
      await loadRoom();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAcceptingId(null);
    }
  };

  const handleCancelRoom = async () => {
    if (!confirm("Cancel this open Request Room? No further proposals will be accepted.")) {
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch(`/api/requests/${roomId}/cancel`, { method: "POST" });
      if (res.ok) {
        setMessage("Request Room cancelled.");
        await loadRoom();
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleSaveInvites = async () => {
    setSavingInvites(true);
    setError("");
    try {
      const res = await fetch(`/api/requests/${roomId}/selected-students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentProfileIds: selectedIds }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to update selection");
      setMessage(d.message);
      setShowInviteManager(false);
      await loadRoom();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingInvites(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading Request Room &amp; proposals...</span>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-900">{error || "Not found"}</p>
        <Link href="/dashboard/client/requests" className="text-xs text-emerald-700 font-semibold">
          &larr; Back to My Request Rooms
        </Link>
      </div>
    );
  }

  const proposals = room.proposals || [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard/client/requests"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to My Request Rooms</span>
        </Link>

        {room.status === "OPEN" && (
          <button
            onClick={handleCancelRoom}
            disabled={cancelling}
            className="px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel Room</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{message}</span>
        </div>
      )}

      {/* Unlocked Student Contact Card */}
      {unlockedContact && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-700 text-white shadow-lg space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-100">
            <CheckCircle2 className="w-4 h-4" />
            <span>Student Selected — Contact Information Unlocked</span>
          </div>
          <h2 className="text-xl font-semibold">
            Connect directly with {unlockedContact.fullName}
          </h2>
          <p className="text-xs text-emerald-100">
            Skillora&apos;s matching is complete. Reach out via email or mobile to finalize deliverables independently.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-[10px] uppercase text-emerald-200 block">
                Student Name
              </span>
              <span className="font-semibold text-sm">{unlockedContact.fullName}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-[10px] uppercase text-emerald-200 flex items-center gap-1">
                <Mail className="w-3 h-3" /> Email
              </span>
              <a
                href={`mailto:${unlockedContact.email}`}
                className="font-semibold text-sm underline break-all"
              >
                {unlockedContact.email}
              </a>
            </div>
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-[10px] uppercase text-emerald-200 flex items-center gap-1">
                <PhoneCall className="w-3 h-3" /> Mobile
              </span>
              <span className="font-semibold text-sm">{unlockedContact.phone}</span>
            </div>
          </div>
        </div>
      )}

      {/* Room Summary Card */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
              {room.category.name} • {room.subcategory.name}
            </span>
            <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              {room.participationMode === "DYNAMIC_SELECTION"
                ? `Dynamic Selection (${room.invites?.length || 0} invited)`
                : "All Service Providers"}
            </span>
          </div>
          <span
            className={`text-[10px] font-semibold uppercase px-3 py-1 rounded-full ${
              room.status === "ACCEPTED"
                ? "bg-emerald-100 text-emerald-800"
                : room.status === "OPEN"
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {room.status}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{room.title}</h1>
            <p className="text-xs text-slate-600 mt-2">{room.description}</p>
          </div>
          <div className="sm:text-right shrink-0">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">
              Max Budget
            </span>
            <span className="text-2xl font-semibold text-slate-900">
              {formatPrice(room.maxBudget)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            Proposals due {formatDate(room.proposalDeadline)}
          </span>
          <span>•</span>
          <span>Work due {formatDate(room.workDeadline)}</span>
          {room.participationMode === "DYNAMIC_SELECTION" &&
            room.status === "OPEN" && (
              <button
                onClick={() => setShowInviteManager(!showInviteManager)}
                className="ml-auto text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Manage Selected Students</span>
              </button>
            )}
        </div>

        {showInviteManager && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-semibold text-slate-800">
              Choose eligible students for this Dynamic Selection Request Room:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {eligibleStudents.map((st) => {
                const checked = selectedIds.includes(st.id);
                return (
                  <label
                    key={st.id}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between cursor-pointer ${
                      checked
                        ? "border-emerald-700 bg-emerald-50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{st.user.fullName}</p>
                      <p className="text-[11px] text-slate-500">{st.university}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(st.id)
                            ? prev.filter((x) => x !== st.id)
                            : [...prev, st.id]
                        )
                      }
                      className="rounded text-emerald-700"
                    />
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={handleSaveInvites}
                disabled={savingInvites}
                className="px-4 py-2 bg-ink text-white text-xs font-semibold rounded-full"
              >
                {savingInvites ? "Saving..." : "Update Selected Students"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Proposal Comparison Table */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Submitted Proposals ({proposals.length})
          </h2>
          <p className="text-xs text-slate-500">
            Compare proposed ideas, execution approaches, ₹ quotations, durations, and demo samples side by side. Selection is completely your judgment.
          </p>
        </div>

        {proposals.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-white border border-slate-200/70 p-8 text-xs text-slate-500">
            No student proposals received yet. Eligible students will be able to submit proposals until{" "}
            {formatDate(room.proposalDeadline)}.
          </div>
        ) : (
          <>
            {/* Quick Comparison Matrix */}
            <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">University</th>
                    <th className="px-5 py-3">Quotation (₹)</th>
                    <th className="px-5 py-3">Duration</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposals.map((p: any) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-semibold text-slate-900">
                        {p.studentProfile.user.fullName}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {p.studentProfile.university || "—"}
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-900">
                        {formatPrice(p.quotation)}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {p.estimatedDurationDays} days
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            p.status === "ACCEPTED"
                              ? "bg-emerald-100 text-emerald-800"
                              : p.status === "REJECTED"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Detailed Comparison Cards */}
            <div className="grid grid-cols-1 gap-6">
              {proposals.map((prop: any) => {
                const st = prop.studentProfile;
                return (
                  <div
                    key={prop.id}
                    className={`p-6 rounded-3xl bg-white border shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-5 ${
                      prop.status === "ACCEPTED"
                        ? "border-emerald-700 ring-2 ring-emerald-500/20"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <Avatar
                          fallback={st.user.fullName}
                          size="md"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/students/${st.id}`}
                              target="_blank"
                              className="text-sm font-semibold text-slate-900 hover:text-emerald-700"
                            >
                              {st.user.fullName}
                            </Link>
                            {st.user.isVerified && (
                              <ShieldCheck className="w-4 h-4 text-emerald-700" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {st.university}
                            {st.degree ? ` • ${st.degree}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                            Quotation
                          </span>
                          <span className="text-2xl font-semibold text-slate-900">
                            {formatPrice(prop.quotation)}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {prop.estimatedDurationDays} days delivery
                          </span>
                        </div>

                        {room.status === "OPEN" && prop.status === "SUBMITTED" && (
                          <button
                            onClick={() =>
                              handleAcceptProposal(prop.id, st.user.fullName)
                            }
                            disabled={acceptingId === prop.id}
                            className="px-5 py-2.5 rounded-full bg-ink hover:bg-ink-soft text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                          >
                            {acceptingId === prop.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                            <span>Accept &amp; Unlock Contact</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <span className="font-semibold text-slate-800 uppercase text-[10px] tracking-wider block">
                          Proposed Idea
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {prop.proposedIdea}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <span className="font-semibold text-slate-800 uppercase text-[10px] tracking-wider block">
                          Execution Approach
                        </span>
                        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                          {prop.approach}
                        </p>
                      </div>
                    </div>

                    {prop.portfolioLinks?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-500">Portfolio:</span>
                        {prop.portfolioLinks.map((url: string, idx: number) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-emerald-700 font-semibold"
                          >
                            <span>Link {idx + 1}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Private Proposal Attachments / Optional Demo Video */}
                    {prop.attachments?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {prop.attachments.map((att: any) => {
                          const src = `/api/media/access?key=${encodeURIComponent(
                            att.storageKey
                          )}`;
                          return (
                            <div
                              key={att.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                                  {att.type === "DEMO_VIDEO" ? (
                                    <Film className="w-4 h-4 text-indigo-600" />
                                  ) : (
                                    <FileText className="w-4 h-4 text-emerald-700" />
                                  )}
                                  <span className="truncate">{att.fileName}</span>
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatFileSize(att.sizeBytes)}
                                </span>
                              </div>
                              {att.mimeType.startsWith("video/") ? (
                                <video
                                  controls
                                  controlsList="nodownload"
                                  className="w-full rounded-lg bg-black max-h-48"
                                  src={src}
                                />
                              ) : att.mimeType.startsWith("image/") ? (
                                <img
                                  src={src}
                                  alt={att.fileName}
                                  className="w-full rounded-lg max-h-40 object-cover"
                                />
                              ) : (
                                <a
                                  href={src}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                                >
                                  <span>Open Attachment</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
