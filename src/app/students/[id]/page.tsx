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
import { RequestRoomCta } from "@/components/auth/request-room-cta";
import { getViewerRole } from "@/lib/server-session";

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
  const [student, viewerRole] = await Promise.all([
    getStudentProfile(id),
    getViewerRole(),
  ]);

  if (!student) {
    return (
      <div className="page-container py-24">
        <div className="panel-card mx-auto max-w-lg p-10 text-center">
          <span className="tag-mono">{"{ 404 }"}</span>
          <h1 className="mt-3 text-2xl font-medium tracking-[-0.03em] text-slate-900">
            Student not found
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            The student profile you requested does not exist or is set to private.
          </p>
          <Link href="/explore" className="btn btn-primary mt-6">
            Browse all students
          </Link>
        </div>
      </div>
    );
  }

  const socialClass =
    "inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3 text-xs font-semibold text-ink ring-1 ring-inset ring-slate-200/60 transition-colors hover:bg-pill";

  return (
    <div className="page-container py-8 sm:py-10">
      {/* Profile header */}
      <div className="mb-12 rounded-[26px] border border-slate-200/60 bg-white p-2">
        <div className="rounded-[20px] bg-surface p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="flex flex-1 flex-col items-start gap-5 sm:flex-row sm:items-center">
              <Avatar fallback={student.user.fullName} size="xl" className="ring-4 ring-white" />

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[1.9rem] font-medium tracking-[-0.04em] text-slate-900 sm:text-[2.4rem]">
                    {student.user.fullName}
                  </h1>
                  {student.user.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/15">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                      Verified Student
                    </span>
                  )}
                </div>

                {student.university && (
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">
                    <GraduationCap className="h-4 w-4 text-emerald-700" />
                    <span>{student.university}</span>
                    {student.degree && (
                      <span className="font-normal text-ink-muted">• {student.degree}</span>
                    )}
                    {student.department && (
                      <span className="font-normal text-ink-muted">• {student.department}</span>
                    )}
                    {student.graduationYear && (
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-slate-200/60">
                        Class of {student.graduationYear}
                      </span>
                    )}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-ink-muted">
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-4 w-4 text-slate-400" />
                    {student.services.length} Service Offerings
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    Member since{" "}
                    {new Date(student.user.createdAt).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                    Contact unlocks upon proposal acceptance
                  </span>
                </div>

                {(student.githubUrl || student.linkedinUrl || student.portfolioUrl) && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {student.githubUrl && (
                      <a href={student.githubUrl} target="_blank" rel="noopener noreferrer" className={socialClass}>
                        <Github className="h-4 w-4" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {student.linkedinUrl && (
                      <a href={student.linkedinUrl} target="_blank" rel="noopener noreferrer" className={socialClass}>
                        <Linkedin className="h-4 w-4" />
                        <span>LinkedIn</span>
                      </a>
                    )}
                    {student.portfolioUrl && (
                      <a href={student.portfolioUrl} target="_blank" rel="noopener noreferrer" className={socialClass}>
                        <Globe className="h-4 w-4" />
                        <span>Portfolio</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            <RequestRoomCta serverRole={viewerRole}>
              <Link
                href={`/dashboard/client/requests/new?student=${student.id}`}
                className="btn btn-lg btn-primary shrink-0"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Invite to Request Room</span>
              </Link>
            </RequestRoomCta>
          </div>
        </div>

        {/* Bio, experience and skills */}
        {(student.bio || student.experience || student.skills.length > 0) && (
          <div className="px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
            {(student.bio || student.experience) && (
              <div className="grid grid-cols-1 gap-6 text-sm leading-relaxed text-ink md:grid-cols-2">
                {student.bio && (
                  <div>
                    <h3 className="eyebrow mb-2">About</h3>
                    <p className="text-ink-muted">{student.bio}</p>
                  </div>
                )}
                {student.experience && (
                  <div>
                    <h3 className="eyebrow mb-2">Experience</h3>
                    <p className="text-ink-muted">{student.experience}</p>
                  </div>
                )}
              </div>
            )}

            {student.skills.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {student.skills.map((s) => (
                  <span key={s.id} className="chip chip-muted px-3 py-1 text-xs">
                    {s.skill.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-14">
        {/* Services */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-medium tracking-[-0.035em] text-slate-900">
              Services offered <span className="tag-mono align-middle">{`{ ${student.services.length} }`}</span>
            </h2>
          </div>

          {student.services.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-slate-300/70 bg-white py-12 text-center text-[13px] text-ink-muted">
              This student has not listed specific subcategories yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
              {student.services.map((svc) => (
                <div key={svc.id} className="surface-card flex flex-col p-2">
                  <div className="flex items-center justify-between gap-2 px-3 pt-3">
                    <span className="tag-mono">{`{ ${svc.subcategory.category.name.toLowerCase()} }`}</span>
                    <span className="truncate text-[11px] font-medium text-ink-muted">
                      {svc.subcategory.name}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-1 flex-col rounded-2xl bg-white p-5 ring-1 ring-inset ring-slate-200/50">
                    <h3 className="text-[16px] font-medium tracking-[-0.02em] text-slate-900">
                      {svc.title || svc.subcategory.name}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">{svc.description}</p>

                    <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                      <div>
                        <span className="block text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                          Starting budget
                        </span>
                        <span className="text-lg font-medium tracking-[-0.03em] text-slate-900">
                          {svc.startingPrice ? formatPrice(Number(svc.startingPrice)) : "Open to quotes"}
                        </span>
                      </div>

                      <RequestRoomCta serverRole={viewerRole}>
                        <Link
                          href={`/dashboard/client/requests/new?category=${svc.subcategory.category.slug}&subcategory=${svc.subcategory.slug}&student=${student.id}`}
                          className="btn btn-sm btn-primary"
                        >
                          Request Quote
                        </Link>
                      </RequestRoomCta>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Portfolio */}
        {student.portfolios.length > 0 && (
          <section>
            <h2 className="mb-6 text-2xl font-medium tracking-[-0.035em] text-slate-900">
              Past projects <span className="display-accent">&amp; work samples.</span>
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
              {student.portfolios.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-[22px] border border-slate-200/60 bg-white transition-shadow hover:shadow-[0_16px_36px_-20px_rgba(23,23,23,0.28)]"
                >
                  {item.imageUrl && (
                    <div className="aspect-video w-full overflow-hidden bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="space-y-2 p-5">
                    <h4 className="text-[15px] font-medium tracking-[-0.02em] text-slate-900">{item.title}</h4>
                    {item.description && (
                      <p className="line-clamp-2 text-[13px] text-ink-muted">{item.description}</p>
                    )}
                    <div className="flex flex-wrap gap-3 pt-1">
                      {item.projectUrl && (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-arrow text-xs"
                        >
                          <span>View project</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {item.sampleStorageKey && (
                        <a
                          href={`/api/media/access?key=${encodeURIComponent(item.sampleStorageKey)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-arrow text-xs"
                        >
                          <span>View sample file</span>
                          <ExternalLink className="h-3 w-3" />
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
