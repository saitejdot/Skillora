import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { formatPrice } from "@/lib/utils";
import {
  ShieldCheck,
  GraduationCap,
  Calendar,
  Globe,
  Github,
  Linkedin,
  ExternalLink,
  Briefcase,
  Lock,
  PlusCircle,
} from "lucide-react";

export const dynamic = "force-dynamic";

async function getStudentProfile(id: string) {
  try {
    return await prisma.studentProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
        isPublic: true,
        user: { isActive: true, role: "STUDENT" },
      },
      select: {
        id: true,
        userId: true,
        bio: true,
        university: true,
        degree: true,
        department: true,
        graduationYear: true,
        profileImageUrl: true,
        portfolioUrl: true,
        experience: true,
        githubUrl: true,
        linkedinUrl: true,
        createdAt: true,
        // STRICT PRIVACY: email and phone are NEVER fetched or sent to public pages
        user: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            isVerified: true,
            createdAt: true,
          },
        },
        skills: { include: { skill: true } },
        services: {
          where: { isActive: true },
          include: {
            subcategory: {
              include: { category: { select: { name: true, slug: true } } },
            },
          },
        },
        portfolios: { orderBy: { createdAt: "desc" } },
      },
    });
  } catch (err) {
    console.error(err);
    return null;
  }
}

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const student = await getStudentProfile(id);

  if (!student) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Student Not Found</h1>
        <p className="text-xs text-slate-500 mt-2">
          The student profile you requested does not exist or is set to private.
        </p>
        <Link
          href="/explore"
          className="inline-block mt-4 text-xs font-semibold text-emerald-600 hover:underline"
        >
          &larr; Browse all students
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Profile Hero */}
      <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200 shadow-md mb-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 flex-1">
            <Avatar
              src={student.profileImageUrl || student.user.avatar}
              fallback={student.user.fullName}
              size="xl"
              className="ring-4 ring-emerald-500/10 shadow-md"
            />

            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {student.user.fullName}
                </h1>

                {student.user.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Verified Student
                  </span>
                )}
              </div>

              {student.university && (
                <p className="text-sm font-semibold text-slate-700 flex flex-wrap items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  <span>{student.university}</span>
                  {student.degree && (
                    <span className="text-slate-400 font-normal">
                      • {student.degree}
                    </span>
                  )}
                  {student.department && (
                    <span className="text-slate-400 font-normal">
                      • {student.department}
                    </span>
                  )}
                  {student.graduationYear && (
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-xs font-medium">
                      Class of {student.graduationYear}
                    </span>
                  )}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  <span>{student.services.length} Service Offerings</span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>
                    Member since{" "}
                    {new Date(student.user.createdAt).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1 text-slate-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Contact unlocks upon proposal acceptance</span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                {student.githubUrl && (
                  <a
                    href={student.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    title="GitHub"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                )}
                {student.linkedinUrl && (
                  <a
                    href={student.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    title="LinkedIn"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
                {student.portfolioUrl && (
                  <a
                    href={student.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Portfolio</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <Link
            href={`/dashboard/client/requests/new?student=${student.id}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-colors shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Invite to Request Room</span>
          </Link>
        </div>

        {/* Bio & Experience */}
        {(student.bio || student.experience) && (
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {student.bio && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  About
                </h3>
                <p>{student.bio}</p>
              </div>
            )}
            {student.experience && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Experience
                </h3>
                <p>{student.experience}</p>
              </div>
            )}
          </div>
        )}

        {/* Skills */}
        {student.skills.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {student.skills.map((s) => (
              <span
                key={s.id}
                className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold"
              >
                {s.skill.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main Sections */}
      <div className="space-y-12">
        {/* Services Offered across Subcategories */}
        <section>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mb-6">
            Services &amp; Subcategories Offered ({student.services.length})
          </h2>

          {student.services.length === 0 ? (
            <div className="py-12 text-center rounded-2xl bg-white border border-slate-200 text-slate-400 text-xs">
              This student has not listed specific subcategories yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {student.services.map((svc) => (
                <div
                  key={svc.id}
                  className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {svc.subcategory.category.name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {svc.subcategory.name}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {svc.title || svc.subcategory.name}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                        Typical Starting Budget
                      </span>
                      <span className="text-base font-black text-slate-900">
                        {svc.startingPrice
                          ? formatPrice(Number(svc.startingPrice))
                          : "Open to Quotes"}
                      </span>
                    </div>

                    <Link
                      href={`/dashboard/client/requests/new?category=${svc.subcategory.category.slug}&subcategory=${svc.subcategory.slug}&student=${student.id}`}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      Request Quote
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Portfolio Showcase */}
        {student.portfolios.length > 0 && (
          <section className="pt-8 border-t border-slate-200">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mb-6">
              Past Projects &amp; Work Samples
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {student.portfolios.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  {item.imageUrl && (
                    <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-2">
                    <h4 className="font-bold text-slate-900 text-sm">
                      {item.title}
                    </h4>
                    {item.description && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 pt-1">
                      {item.projectUrl && (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          <span>View Project</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {item.sampleStorageKey && (
                        <a
                          href={`/api/media/access?key=${encodeURIComponent(
                            item.sampleStorageKey
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          <span>View Sample File</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
