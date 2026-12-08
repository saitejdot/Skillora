"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  X,
  Upload,
  Users,
  Globe,
  Loader2,
  AlertCircle,
  CheckCircle2,
  PlusCircle,
} from "lucide-react";
import { StudentCard } from "@/components/marketplace/student-card";
import { formatFileSize } from "@/lib/utils";

function CreateRequestRoomContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preCategorySlug = searchParams.get("category") || "";
  const preSubSlug = searchParams.get("subcategory") || "";
  const preStudentId = searchParams.get("student") || "";

  const [categories, setCategories] = useState<any[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [detailedRequirements, setDetailedRequirements] = useState("");
  const [maxBudget, setMaxBudget] = useState("5000");

  // Default proposal deadline +7 days, work deadline +14 days
  const defaultProposal = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const defaultWork = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [proposalDeadline, setProposalDeadline] = useState(defaultProposal);
  const [workDeadline, setWorkDeadline] = useState(defaultWork);
  const [participationMode, setParticipationMode] = useState<
    "ALL_PROVIDERS" | "DYNAMIC_SELECTION"
  >(preStudentId ? "DYNAMIC_SELECTION" : "ALL_PROVIDERS");

  const [skillInput, setSkillInput] = useState("");
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [refLinkInput, setRefLinkInput] = useState("");
  const [referenceLinks, setReferenceLinks] = useState<string[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  const [matchingStudents, setMatchingStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(
    preStudentId ? [preStudentId] : []
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!d?.categories?.length) return;
        const cats = d.categories;
        setCategories(cats);

        const matchedCat =
          cats.find((c: any) => c.slug === preCategorySlug) || cats[0];
        setCategoryId(matchedCat.id);
        const subs = matchedCat.subcategories || [];
        const matchedSub =
          subs.find((s: any) => s.slug === preSubSlug) || subs[0];
        if (matchedSub) setSubcategoryId(matchedSub.id);
      })
      .catch(() => {});
  }, [preCategorySlug, preSubSlug]);

  useEffect(() => {
    if (participationMode !== "DYNAMIC_SELECTION" || !subcategoryId) return;
    setLoadingStudents(true);
    fetch(`/api/students?subcategoryId=${encodeURIComponent(subcategoryId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.students) setMatchingStudents(d.students);
      })
      .finally(() => setLoadingStudents(false));
  }, [participationMode, subcategoryId]);

  const currentCat = categories.find((c) => c.id === categoryId);
  const subcategories = currentCat?.subcategories || [];

  const handleCategoryChange = (newCatId: string) => {
    setCategoryId(newCatId);
    const cat = categories.find((c) => c.id === newCatId);
    if (cat?.subcategories?.length > 0) {
      setSubcategoryId(cat.subcategories[0].id);
    } else {
      setSubcategoryId("");
    }
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !requiredSkills.includes(trimmed)) {
      setRequiredSkills([...requiredSkills, trimmed]);
      setSkillInput("");
    }
  };

  const handleAddRefLink = () => {
    const trimmed = refLinkInput.trim();
    if (trimmed && !referenceLinks.includes(trimmed)) {
      setReferenceLinks([...referenceLinks, trimmed]);
      setRefLinkInput("");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("scope", "requests");
      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMedia((prev) => [...prev, data]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const toggleStudentSelection = (studentProfileId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentProfileId)
        ? prev.filter((id) => id !== studentProfileId)
        : [...prev, studentProfileId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (
      participationMode === "DYNAMIC_SELECTION" &&
      selectedStudentIds.length === 0
    ) {
      setError("Please select at least one student for Dynamic Selection mode.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          categoryId,
          subcategoryId,
          description: description.trim(),
          detailedRequirements: detailedRequirements.trim(),
          maxBudget: parseFloat(maxBudget),
          proposalDeadline: new Date(`${proposalDeadline}T23:59:59`).toISOString(),
          workDeadline: new Date(`${workDeadline}T23:59:59`).toISOString(),
          participationMode,
          requiredSkills,
          referenceLinks,
          selectedStudentProfileIds:
            participationMode === "DYNAMIC_SELECTION" ? selectedStudentIds : [],
          media,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create Request Room");

      router.push(`/dashboard/client/requests/${data.requestRoom.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Create a Request Room
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Explain your project, set a maximum ₹ INR budget and deadlines, attach reference files, and choose who can submit proposals.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-6"
      >
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
            Request Title *
          </label>
          <input
            type="text"
            required
            minLength={8}
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Product Launch Video Edit & 3 Reels for SaaS Startup"
            className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
              Category *
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
              Subcategory *
            </label>
            <select
              required
              value={subcategoryId}
              onChange={(e) => setSubcategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            >
              {subcategories.map((sub: any) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
            Work Description *
          </label>
          <textarea
            required
            minLength={20}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Give a clear overview of the work, audience, and goal..."
            className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
            Detailed Requirements &amp; Specifications *
          </label>
          <textarea
            required
            minLength={20}
            rows={4}
            value={detailedRequirements}
            onChange={(e) => setDetailedRequirements(e.target.value)}
            placeholder="List deliverables, file formats, resolution, stack, or evaluation criteria..."
            className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
              Max Budget (₹ INR) *
            </label>
            <input
              type="number"
              required
              min={100}
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
              Proposal Deadline *
            </label>
            <input
              type="date"
              required
              value={proposalDeadline}
              onChange={(e) => setProposalDeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
              Work Deadline *
            </label>
            <input
              type="date"
              required
              value={workDeadline}
              onChange={(e) => setWorkDeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        </div>

        {/* Required Skills */}
        <div>
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
            Required Skills
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="e.g. Premiere Pro, After Effects, React"
              className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
            >
              Add Skill
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {requiredSkills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold"
              >
                {sk}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setRequiredSkills(requiredSkills.filter((x) => x !== sk))
                  }
                />
              </span>
            ))}
          </div>
        </div>

        {/* Reference Links */}
        <div>
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider mb-1">
            Reference Links (Optional)
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="url"
              value={refLinkInput}
              onChange={(e) => setRefLinkInput(e.target.value)}
              placeholder="https://figma.com/... or Google Drive / inspiration link"
              className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
            />
            <button
              type="button"
              onClick={handleAddRefLink}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
            >
              Add Link
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {referenceLinks.map((lnk) => (
              <span
                key={lnk}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs"
              >
                <span className="truncate max-w-xs">{lnk}</span>
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setReferenceLinks(referenceLinks.filter((x) => x !== lnk))
                  }
                />
              </span>
            ))}
          </div>
        </div>

        {/* Private Reference Media */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">
            Private Reference Files / Footage / Images / Docs
          </label>
          <p className="text-xs text-slate-500">
            Stored privately — accessible only to you and authorized students in this Request Room.
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload className="w-4 h-4 text-emerald-700" />
            <span>{uploading ? "Uploading privately..." : "Upload Sample File / Video / Image"}</span>
            <input
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime,.pdf,.doc,.docx,.txt,.zip"
              disabled={uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          {media.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {media.map((m, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800"
                >
                  {m.fileName} ({formatFileSize(m.sizeBytes)})
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() => setMedia(media.filter((_, i) => i !== idx))}
                  />
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Participation Mode */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <label className="block text-xs font-semibold text-slate-900 uppercase tracking-wider">
            Participation Mode *
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setParticipationMode("ALL_PROVIDERS")}
              className={`p-4 rounded-2xl border text-left transition-all space-y-1.5 ${
                participationMode === "ALL_PROVIDERS"
                  ? "border-emerald-700 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-emerald-700" />
                  Option A: All Service Providers
                </span>
                {participationMode === "ALL_PROVIDERS" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                )}
              </div>
              <p className="text-xs text-slate-600">
                Every active student offering this subcategory can discover this Request Room and submit a private proposal.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setParticipationMode("DYNAMIC_SELECTION")}
              className={`p-4 rounded-2xl border text-left transition-all space-y-1.5 ${
                participationMode === "DYNAMIC_SELECTION"
                  ? "border-emerald-700 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-600" />
                  Option B: Dynamic Selection
                </span>
                {participationMode === "DYNAMIC_SELECTION" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                )}
              </div>
              <p className="text-xs text-slate-600">
                Browse matching student profiles and invite specific students. Unselected students cannot view or submit proposals.
              </p>
            </button>
          </div>

          {/* Dynamic Selection Student Picker */}
          {participationMode === "DYNAMIC_SELECTION" && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                  Select Eligible Students ({selectedStudentIds.length} selected)
                </h3>
              </div>

              {loadingStudents ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
                </div>
              ) : matchingStudents.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No students have listed this subcategory yet. Switch to All Service Providers or select another subcategory.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {matchingStudents.map((st) => (
                    <StudentCard
                      key={st.id}
                      studentProfile={st}
                      selectable={true}
                      selected={selectedStudentIds.includes(st.id)}
                      onToggleSelect={toggleStudentSelection}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="px-7 py-3 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlusCircle className="w-4 h-4" />
            )}
            <span>Launch Request Room</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CreateRequestRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        </div>
      }
    >
      <CreateRequestRoomContent />
    </Suspense>
  );
}
