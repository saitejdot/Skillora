"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ShieldCheck,
  GraduationCap,
  Github,
  Linkedin,
  Globe,
  Plus,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Clock,
  Lock,
  FileText,
  Upload,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

export default function StudentProfileManagementPage() {
  const { data: session, update } = useSession();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState("");

  const [studentProfileId, setStudentProfileId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [university, setUniversity] = useState("");
  const [degree, setDegree] = useState("");
  const [department, setDepartment] = useState("");
  const [graduationYear, setGraduationYear] = useState("2027");
  const [experience, setExperience] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);

  // Verification
  const [userStatus, setUserStatus] = useState<any>(null);
  const [studentIdNumber, setStudentIdNumber] = useState("");
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [idCardPreview, setIdCardPreview] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifMessage, setVerifMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/students/me");
        if (res.ok) {
          const data = await res.json();
          const u = data.user;
          setUserStatus(u);
          setFullName(u.fullName || "");
          setPhone(u.phone || "");
          const sp = u.studentProfile;
          if (sp) {
            setStudentProfileId(sp.id);
            setBio(sp.bio || "");
            setUniversity(sp.university || "");
            setDegree(sp.degree || "");
            setDepartment(sp.department || "");
            setGraduationYear(sp.graduationYear ? String(sp.graduationYear) : "2027");
            setExperience(sp.experience || "");
            setPortfolioUrl(sp.portfolioUrl || "");
            setGithubUrl(sp.githubUrl || "");
            setLinkedinUrl(sp.linkedinUrl || "");
            setIsPublic(sp.isPublic ?? true);
            setSkills(sp.skills?.map((s: any) => s.skill.name) || []);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    if (session?.user) {
      loadProfile();
    }
  }, [session?.user]);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setSkillInput("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaveSuccess(false);

    try {
      const res = await fetch("/api/students/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim() || null,
          bio: bio.trim() || null,
          university: university.trim() || null,
          degree: degree.trim() || null,
          department: department.trim() || null,
          graduationYear: graduationYear ? parseInt(graduationYear, 10) : null,
          experience: experience.trim() || null,
          portfolioUrl: portfolioUrl.trim() || null,
          githubUrl: githubUrl.trim() || null,
          linkedinUrl: linkedinUrl.trim() || null,
          isPublic,
          skills,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");

      setStudentProfileId(data.studentProfile?.id || studentProfileId);
      await update({
        fullName,
        name: fullName,
        studentProfileId: data.studentProfile?.id,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Release the local preview URL when it is replaced or the page unmounts.
  useEffect(() => {
    return () => {
      if (idCardPreview) URL.revokeObjectURL(idCardPreview);
    };
  }, [idCardPreview]);

  const handleIdCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setVerifMessage("");

    if (!file) {
      setIdCardFile(null);
      setIdCardPreview("");
      return;
    }

    const isPdf = file.type === "application/pdf";
    const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    const maxBytes = (isPdf ? 15 : 10) * 1024 * 1024;

    if (!isPdf && !isImage) {
      setVerifMessage("Error: Upload your ID card as a JPG, PNG, WebP image or a PDF.");
      e.target.value = "";
      return;
    }
    if (file.size > maxBytes) {
      setVerifMessage(`Error: The file is too large (max ${isPdf ? 15 : 10} MB).`);
      e.target.value = "";
      return;
    }

    setIdCardFile(file);
    setIdCardPreview(isImage ? URL.createObjectURL(file) : "");
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idCardFile) {
      setVerifMessage("Error: Please choose an image or PDF of your college ID card.");
      return;
    }
    setVerifying(true);
    setVerifMessage("");

    try {
      const formData = new FormData();
      formData.append("file", idCardFile);
      formData.append("scope", "verifications");
      const uploadRes = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      const uploaded = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploaded.error || "ID card upload failed");

      const res = await fetch("/api/user/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          college: university.trim() || "Indian University Student",
          studentIdNumber: studentIdNumber.trim(),
          idCardStorageKey: uploaded.storageKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification submission failed");

      setIdCardFile(null);
      setIdCardPreview("");
      setVerifMessage("Verification submitted! Admins will review your campus ID.");
      setUserStatus((prev: any) => ({ ...prev, verificationStatus: "PENDING" }));
    } catch (err: any) {
      setVerifMessage(`Error: ${err.message}`);
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading student profile...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Student Profile &amp; Verification
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Showcase your university, skills, experience, and portfolio to attract clients.
          </p>
        </div>

        {studentProfileId && (
          <Link
            href={`/students/${studentProfileId}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200/70 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold shadow-[0_1px_3px_rgba(23,23,23,0.05)] transition-colors self-start"
          >
            <span>View Public Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Main Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-6"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <Avatar
            fallback={fullName}
            size="xl"
          />
          <div>
            <h2 className="font-semibold text-slate-900 text-base">{fullName}</h2>
            <p className="text-xs text-slate-500">{userStatus?.email}</p>
            <div className="mt-1.5 flex items-center gap-2">
              {userStatus?.isVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Verified Student
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                  Unverified
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Lock className="w-3 h-3" /> Email &amp; phone kept private until match
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>Profile saved successfully!</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Private Mobile Number (India)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91-9876543210"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              University / College
            </label>
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="e.g. Lovely Professional University"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Degree / Program
            </label>
            <input
              type="text"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="e.g. B.Tech Computer Science"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Department
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. School of Computer Science"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Graduation Year
            </label>
            <input
              type="number"
              min={2020}
              max={2035}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Short Biography
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Summarize your craft, location in India, and areas you help clients with..."
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Experience Summary
          </label>
          <textarea
            rows={3}
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            placeholder="Internships, campus club projects, or past freelance work..."
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        {/* Skills */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Skills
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
              placeholder="e.g. Next.js, Premiere Pro, Figma"
              className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-4 py-2 bg-ink text-white text-xs font-semibold rounded-full hover:bg-ink-soft flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold"
              >
                {skill}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-red-600"
                  onClick={() => handleRemoveSkill(skill)}
                />
              </span>
            ))}
          </div>
        </div>

        {/* Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" /> Portfolio URL
            </label>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://behance.net/..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
              <Github className="w-3.5 h-3.5" /> GitHub URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
              <Linkedin className="w-3.5 h-3.5" /> LinkedIn URL
            </label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-2">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="rounded border-slate-300 text-emerald-700 focus:ring-ink/5"
          />
          <span>List my public profile in client discovery directories</span>
        </label>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Profile</span>
          </button>
        </div>
      </form>

      {/* Campus Verification */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-700" />
              College Student Verification
            </h3>
            <p className="text-xs text-slate-500">
              Admins review your student ID card to grant the Verified Student badge.
            </p>
          </div>
          <span
            className={`text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase ${
              userStatus?.verificationStatus === "APPROVED"
                ? "bg-emerald-100 text-emerald-800"
                : userStatus?.verificationStatus === "PENDING"
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {userStatus?.verificationStatus?.replace("_", " ") || "NOT SUBMITTED"}
          </span>
        </div>

        {userStatus?.isVerified ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900 text-xs font-medium">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>Your college student identity is verified.</span>
          </div>
        ) : userStatus?.verificationStatus === "PENDING" ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-900 text-xs font-medium">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Verification submitted and pending admin review.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmitVerification} className="space-y-4">
            {verifMessage && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
                {verifMessage}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Student ID / Registration No. *
                </label>
                <input
                  type="text"
                  required
                  value={studentIdNumber}
                  onChange={(e) => setStudentIdNumber(e.target.value)}
                  placeholder="e.g. 12204567"
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="id-card-file"
                  className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
                >
                  College ID Card (image or PDF) *
                </label>
                <label
                  htmlFor="id-card-file"
                  className="flex items-center gap-2 w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500 text-slate-700"
                >
                  <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="truncate">
                    {idCardFile ? idCardFile.name : "Choose JPG, PNG, WebP or PDF"}
                  </span>
                </label>
                <input
                  id="id-card-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleIdCardChange}
                  className="sr-only"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Images up to 10 MB, PDF up to 15 MB. Only admins can see this file.
                </p>
              </div>
            </div>
            {idCardFile && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                {idCardPreview ? (
                  <img
                    src={idCardPreview}
                    alt="Selected college ID card"
                    className="h-20 w-32 object-cover rounded-lg border border-slate-200 bg-white"
                  />
                ) : (
                  <div className="h-20 w-20 flex items-center justify-center rounded-lg border border-slate-200 bg-white">
                    <FileText className="w-8 h-8 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0 text-xs">
                  <div className="font-semibold text-slate-800 truncate">{idCardFile.name}</div>
                  <div className="text-slate-500">
                    {(idCardFile.size / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={verifying}
                className="px-5 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-colors flex items-center gap-2"
              >
                {verifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Submit for Verification</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
