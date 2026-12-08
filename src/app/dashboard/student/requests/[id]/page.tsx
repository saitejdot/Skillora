"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  Lock,
  ExternalLink,
  Loader2,
  Upload,
  FileText,
  Film,
  Image as ImageIcon,
  PhoneCall,
  Mail,
  Send,
  AlertCircle,
} from "lucide-react";
import { formatPrice, formatDate, formatFileSize } from "@/lib/utils";

export default function StudentRequestRoomDetailPage() {
  const params = useParams<{ id: string }>();
  const roomId = params.id;

  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contact, setContact] = useState<any>(null);

  // Proposal Form State
  const [proposedIdea, setProposedIdea] = useState("");
  const [approach, setApproach] = useState("");
  const [quotation, setQuotation] = useState("");
  const [estimatedDurationDays, setEstimatedDurationDays] = useState("5");
  const [portfolioLinkInput, setPortfolioLinkInput] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  const loadRoom = async () => {
    try {
      const res = await fetch(`/api/requests/${roomId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to open Request Room");
        return;
      }

      const r = data.requestRoom;
      setRoom(r);

      if (r.ownProposal) {
        setProposedIdea(r.ownProposal.proposedIdea || "");
        setApproach(r.ownProposal.approach || "");
        setQuotation(String(r.ownProposal.quotation || ""));
        setEstimatedDurationDays(String(r.ownProposal.estimatedDurationDays || "5"));
        setPortfolioLinks(r.ownProposal.portfolioLinks || []);
      }

      // If this student's proposal is accepted, unlock client contact via protected endpoint
      if (r.ownProposal?.status === "ACCEPTED" && r.clientProfile?.user?.id) {
        const contactRes = await fetch(
          `/api/users/${r.clientProfile.user.id}/contact`
        );
        if (contactRes.ok) {
          const contactData = await contactRes.json();
          setContact(contactData.contact);
        }
      }
    } catch (err: any) {
      setError(err.message || "Failed to load Request Room");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (roomId) loadRoom();
  }, [roomId]);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "DOCUMENT" | "DEMO_VIDEO" | "PORTFOLIO"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSubmitError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("scope", "proposals");

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      setAttachments((prev) => [
        ...prev,
        {
          fileName: data.fileName,
          storageKey: data.storageKey,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
          type,
        },
      ]);
    } catch (err: any) {
      setSubmitError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddPortfolioLink = () => {
    const trimmed = portfolioLinkInput.trim();
    if (trimmed && !portfolioLinks.includes(trimmed)) {
      setPortfolioLinks([...portfolioLinks, trimmed]);
      setPortfolioLinkInput("");
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    setSubmitMessage("");

    try {
      const isEdit = Boolean(room?.ownProposal?.id);
      const url = isEdit
        ? `/api/proposals/${room.ownProposal.id}`
        : `/api/requests/${roomId}/proposals`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proposedIdea: proposedIdea.trim(),
          approach: approach.trim(),
          quotation: parseFloat(quotation),
          estimatedDurationDays: parseInt(estimatedDurationDays, 10),
          portfolioLinks,
          attachments,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");

      setAttachments([]);
      setSubmitMessage(
        isEdit
          ? "Proposal updated successfully!"
          : "Proposal submitted! Your quotation remains strictly private from other students."
      );
      loadRoom();
    } catch (err: any) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading Request Room...</span>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <Lock className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-lg font-semibold text-slate-900">Access Denied or Not Found</h2>
        <p className="text-xs text-slate-500">{error || "Request Room unavailable."}</p>
        <Link
          href="/dashboard/student/requests"
          className="inline-block px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
        >
          &larr; Back to Request Rooms
        </Link>
      </div>
    );
  }

  const deadlinePassed = new Date() > new Date(room.proposalDeadline);
  const canSubmitOrEdit =
    room.status === "OPEN" &&
    !deadlinePassed &&
    room.isEligible &&
    (!room.ownProposal || room.ownProposal.status === "SUBMITTED");

  return (
    <div className="space-y-8 max-w-4xl">
      <Link
        href="/dashboard/student/requests"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Discover Request Rooms</span>
      </Link>

      {/* Unlocked Contact Banner if ACCEPTED */}
      {contact && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-700 text-white shadow-lg space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-100">
            <CheckCircle2 className="w-4 h-4" />
            <span>Congratulations! Your Proposal Was Accepted</span>
          </div>
          <h3 className="text-xl font-semibold">
            Client Direct Contact Unlocked
          </h3>
          <p className="text-xs text-emerald-100">
            Connect directly with the client outside Skillora via email or mobile to begin collaboration.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-[10px] uppercase text-emerald-200 block">
                Client Name
              </span>
              <span className="font-semibold text-sm">{contact.fullName}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-[10px] uppercase text-emerald-200 flex items-center gap-1">
                <Mail className="w-3 h-3" /> Email
              </span>
              <a
                href={`mailto:${contact.email}`}
                className="font-semibold text-sm underline break-all"
              >
                {contact.email}
              </a>
            </div>
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-[10px] uppercase text-emerald-200 flex items-center gap-1">
                <PhoneCall className="w-3 h-3" /> Mobile
              </span>
              <span className="font-semibold text-sm">{contact.phone}</span>
            </div>
          </div>
        </div>
      )}

      {/* Request Room Details Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
              {room.category.name} • {room.subcategory.name}
            </span>
            <span className="text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              {room.participationMode === "DYNAMIC_SELECTION"
                ? "Dynamic Selection"
                : "All Service Providers"}
            </span>
          </div>
          <span
            className={`text-[10px] font-semibold uppercase px-3 py-1 rounded-full ${
              room.status === "OPEN"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {room.status}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{room.title}</h1>
            <p className="text-xs text-slate-500 mt-1">
              Posted by{" "}
              <strong className="text-slate-800">
                {room.clientProfile?.organizationName ||
                  room.clientProfile?.user?.fullName}
              </strong>
              {" • "}Contact details private until proposal acceptance
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block">
              Maximum Budget
            </span>
            <span className="text-2xl font-semibold text-slate-900">
              {formatPrice(room.maxBudget)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>
              <strong>Proposal Deadline:</strong> {formatDate(room.proposalDeadline)}
              {deadlinePassed && (
                <span className="ml-2 text-red-600 font-semibold">(Expired)</span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-700" />
            <span>
              <strong>Expected Work Deadline:</strong> {formatDate(room.workDeadline)}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Work Description
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {room.description}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Detailed Requirements &amp; Specifications
            </h3>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {room.detailedRequirements}
            </div>
          </div>
        </div>

        {room.referenceLinks?.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Reference Links
            </h3>
            <div className="flex flex-wrap gap-2">
              {room.referenceLinks.map((url: string, idx: number) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-emerald-700"
                >
                  <span>Reference {idx + 1}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Private Reference Media */}
        {room.media?.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Authorized Reference Media ({room.media.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {room.media.map((m: any) => {
                const mediaSrc = `/api/media/access?key=${encodeURIComponent(
                  m.storageKey
                )}`;
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                        {m.mediaType === "VIDEO" ? (
                          <Film className="w-4 h-4 text-indigo-600 shrink-0" />
                        ) : m.mediaType === "IMAGE" ? (
                          <ImageIcon className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-600 shrink-0" />
                        )}
                        <span className="truncate">{m.fileName}</span>
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatFileSize(m.sizeBytes)}
                      </span>
                    </div>

                    {m.mediaType === "VIDEO" ? (
                      <video
                        controls
                        controlsList="nodownload"
                        className="w-full rounded-lg bg-black max-h-56"
                        src={mediaSrc}
                      />
                    ) : m.mediaType === "IMAGE" ? (
                      <img
                        src={mediaSrc}
                        alt={m.fileName}
                        className="w-full rounded-lg max-h-48 object-cover"
                      />
                    ) : (
                      <a
                        href={mediaSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        <span>Open Protected Document</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Proposal Submission / Edit Form */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {room.ownProposal ? "Your Submitted Proposal" : "Submit Your Proposal"}
            </h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Lock className="w-3 h-3 text-emerald-700" />
              <span>
                Strictly private: only the Request Room owner can view your idea and ₹ quotation.
              </span>
            </p>
          </div>
          {room.ownProposal && (
            <span
              className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full ${
                room.ownProposal.status === "ACCEPTED"
                  ? "bg-emerald-100 text-emerald-800"
                  : room.ownProposal.status === "REJECTED"
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {room.ownProposal.status}
            </span>
          )}
        </div>

        {!room.isEligible && !room.ownProposal ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <p className="font-semibold">
              You need an active service offering in &ldquo;{room.subcategory.name}&rdquo; to propose on this Request Room.
            </p>
            <Link
              href="/dashboard/student/services"
              className="inline-block px-3.5 py-1.5 rounded-lg bg-amber-600 text-white font-semibold"
            >
              Add {room.subcategory.name} to My Services
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmitProposal} className="space-y-4">
            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            {submitMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{submitMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Proposed Idea *
              </label>
              <textarea
                required
                minLength={20}
                rows={3}
                disabled={!canSubmitOrEdit}
                value={proposedIdea}
                onChange={(e) => setProposedIdea(e.target.value)}
                placeholder="Share your creative concept or technical solution tailored to the client's brief..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Proposed Approach &amp; Execution Plan *
              </label>
              <textarea
                required
                minLength={20}
                rows={4}
                disabled={!canSubmitOrEdit}
                value={approach}
                onChange={(e) => setApproach(e.target.value)}
                placeholder="Break down your workflow, tools/stack, and milestone plan..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900 disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Your Quotation (₹ INR) *
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  disabled={!canSubmitOrEdit}
                  value={quotation}
                  onChange={(e) => setQuotation(e.target.value)}
                  placeholder="e.g. 9500"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Estimated Completion Duration (Days) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={365}
                  disabled={!canSubmitOrEdit}
                  value={estimatedDurationDays}
                  onChange={(e) => setEstimatedDurationDays(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900 disabled:opacity-60"
                />
              </div>
            </div>

            {/* Portfolio Links */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Relevant Portfolio Project Links
              </label>
              {canSubmitOrEdit && (
                <div className="flex gap-2 mb-2">
                  <input
                    type="url"
                    value={portfolioLinkInput}
                    onChange={(e) => setPortfolioLinkInput(e.target.value)}
                    placeholder="https://github.com/... or https://behance.net/..."
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleAddPortfolioLink}
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
                  >
                    Add Link
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {portfolioLinks.map((lnk, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs"
                  >
                    <a
                      href={lnk}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline truncate max-w-xs"
                    >
                      {lnk}
                    </a>
                  </span>
                ))}
              </div>
            </div>

            {/* Supporting Attachments & Optional Demo Video */}
            {canSubmitOrEdit && (
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Supporting Files &amp; Optional Demo Video
                </label>
                <div className="flex flex-wrap gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{uploading ? "Uploading..." : "Attach Document / Image"}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf,.doc,.docx,.txt,.zip"
                      disabled={uploading}
                      onChange={(e) => handleFileUpload(e, "DOCUMENT")}
                      className="hidden"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-800 cursor-pointer">
                    <Film className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Upload Optional Demo Video</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      disabled={uploading}
                      onChange={(e) => handleFileUpload(e, "DEMO_VIDEO")}
                      className="hidden"
                    />
                  </label>
                </div>

                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {attachments.map((att, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800"
                      >
                        {att.type === "DEMO_VIDEO" ? "Demo Video: " : "File: "}
                        {att.fileName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {canSubmitOrEdit ? (
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="px-6 py-3 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>
                    {room.ownProposal ? "Update Proposal" : "Submit Private Proposal"}
                  </span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-100 text-slate-600 text-xs font-medium">
                {deadlinePassed
                  ? "Submissions and edits are locked because the proposal deadline has passed."
                  : room.status !== "OPEN"
                  ? `This Request Room is ${room.status}. Proposals are locked.`
                  : "Proposal editing is currently locked."}
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
