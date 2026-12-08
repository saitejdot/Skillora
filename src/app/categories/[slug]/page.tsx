import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { StudentCard } from "@/components/marketplace/student-card";
import { ArrowLeft, Sparkles, GraduationCap, PlusCircle } from "lucide-react";
import { RequestRoomCta } from "@/components/auth/request-room-cta";
import { RoleGate } from "@/components/auth/role-gate";
import { getViewerRole } from "@/lib/server-session";

export const dynamic = "force-dynamic";

async function getCategoryData(slug: string, subcategorySlug?: string) {
  try {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        subcategories: {
          where: { isActive: true },
          orderBy: { name: "asc" },
        },
      },
    });

    if (!category || !category.isActive) return null;

    const students = await prisma.studentProfile.findMany({
      where: {
        isPublic: true,
        user: { isActive: true, role: "STUDENT" },
        services: {
          some: {
            isActive: true,
            subcategory: {
              categoryId: category.id,
              isActive: true,
              ...(subcategorySlug ? { slug: subcategorySlug } : {}),
            },
          },
        },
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
        user: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            isVerified: true,
          },
        },
        skills: {
          include: { skill: { select: { id: true, name: true } } },
        },
        services: {
          where: { isActive: true },
          select: {
            id: true,
            title: true,
            startingPrice: true,
            subcategory: {
              select: {
                id: true,
                name: true,
                slug: true,
                category: { select: { name: true, slug: true } },
              },
            },
          },
        },
        _count: { select: { portfolios: true, acceptances: true } },
      },
      orderBy: [{ user: { isVerified: "desc" } }, { updatedAt: "desc" }],
    });

    return {
      category,
      students: students.map((s) => ({
        ...s,
        services: s.services.map((svc) => ({
          ...svc,
          startingPrice: svc.startingPrice ? Number(svc.startingPrice) : null,
        })),
      })),
    };
  } catch (err) {
    console.error(err);
    return null;
  }
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ subcategory?: string }>;
}) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const activeSubSlug = resolvedSearchParams.subcategory;
  const [data, viewerRole] = await Promise.all([
    getCategoryData(slug, activeSubSlug),
    getViewerRole(),
  ]);

  if (!data) {
    return (
      <div className="page-container py-24">
        <div className="panel-card mx-auto max-w-lg p-10 text-center">
          <span className="tag-mono">{"{ 404 }"}</span>
          <h1 className="mt-3 text-2xl font-medium tracking-[-0.03em] text-slate-900">
            Category not found
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            The category you requested does not exist or is inactive.
          </p>
          <Link href="/explore" className="btn btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" />
            Browse all students
          </Link>
        </div>
      </div>
    );
  }

  const { category, students } = data;
  const activeSub = category.subcategories.find((s) => s.slug === activeSubSlug);
  const newRoomHref = `/dashboard/client/requests/new?category=${category.slug}${
    activeSub ? `&subcategory=${activeSub.slug}` : ""
  }`;

  const pillClass = (active: boolean) =>
    `inline-flex h-8 items-center rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
      active
        ? "bg-ink text-white"
        : "bg-white text-ink-muted ring-1 ring-inset ring-slate-200/70 hover:text-ink hover:ring-slate-300"
    }`;

  return (
    <div className="page-container py-8 sm:py-10">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Explore all categories</span>
      </Link>

      {/* Header */}
      <div className="hero-shell mt-5 mb-8 px-6 py-10 sm:px-10 sm:py-14">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(100%_90%_at_95%_-10%,rgba(16,185,129,0.22),transparent_55%)]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-grid-light" />
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-white/80">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              Service category
            </span>
            <h1 className="mt-5 text-4xl font-medium tracking-[-0.045em] sm:text-5xl">
              {category.name}
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-white/70">
              {category.description ||
                `Browse verified Indian students specializing in ${category.name}, or open a Request Room to collect private proposals in ₹ INR.`}
            </p>
          </div>

          <RequestRoomCta serverRole={viewerRole}>
            <Link href={newRoomHref} className="btn btn-lg btn-light self-start lg:self-auto">
              <PlusCircle className="h-4 w-4" />
              <span>Create a Request Room</span>
            </Link>
          </RequestRoomCta>
        </div>
      </div>

      {/* Subcategories */}
      {category.subcategories.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link href={`/categories/${category.slug}`} className={pillClass(!activeSubSlug)}>
            All {category.name}
          </Link>
          {category.subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/categories/${category.slug}?subcategory=${sub.slug}`}
              className={pillClass(activeSubSlug === sub.slug)}
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {/* Matching students */}
      <div>
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-medium tracking-[-0.02em] text-slate-900">
            {students.length} matching student{" "}
            {students.length === 1 ? "provider" : "providers"}
            {activeSub ? ` in ${activeSub.name}` : ""}
          </h2>
          <RoleGate
            roles={["STUDENT"]}
            guests
            serverRole={viewerRole}
          >
            <Link
              href={viewerRole === "STUDENT" ? "/dashboard/student/services" : "/register?role=STUDENT"}
              className="link-arrow"
            >
              + Offer skills in this category
            </Link>
          </RoleGate>
        </div>

        {students.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-slate-300/70 bg-white px-6 py-16 text-center">
            <span className="icon-tile mx-auto bg-surface">
              <GraduationCap className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-medium text-slate-900">
              No student providers listed here yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-ink-muted">
              You can still open a Request Room in {category.name} or view all providers in this category.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <RequestRoomCta serverRole={viewerRole}>
                <Link href={newRoomHref} className="btn btn-primary">
                  Create a Request Room
                </Link>
              </RequestRoomCta>
              {activeSub && (
                <Link href={`/categories/${category.slug}`} className="btn btn-secondary">
                  View all of {category.name}
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {students.map((st) => (
              <StudentCard key={st.id} studentProfile={st} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
