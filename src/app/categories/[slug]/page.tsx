import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { StudentCard } from "@/components/marketplace/student-card";
import { ArrowLeft, Sparkles, GraduationCap, PlusCircle } from "lucide-react";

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
  const data = await getCategoryData(slug, activeSubSlug);

  if (!data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Category Not Found</h1>
        <p className="text-xs text-slate-500 mt-2">
          The category you requested does not exist or is inactive.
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

  const { category, students } = data;
  const activeSub = category.subcategories.find((s) => s.slug === activeSubSlug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Explore All Categories</span>
        </Link>
      </div>

      {/* Header Banner */}
      <div className="p-8 sm:p-10 rounded-3xl bg-navy-950 text-white mb-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-light pointer-events-none" aria-hidden />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Service Category</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
              {category.name}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {category.description ||
                `Browse verified Indian students specializing in ${category.name}, or open a Request Room to collect private proposals in ₹ INR.`}
            </p>
          </div>

          <Link
            href={`/dashboard/client/requests/new?category=${category.slug}${
              activeSub ? `&subcategory=${activeSub.slug}` : ""
            }`}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg transition-all shrink-0 self-start lg:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create a Request Room</span>
          </Link>
        </div>
      </div>

      {/* Subcategories Bar */}
      {category.subcategories.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link
            href={`/categories/${category.slug}`}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors border ${
              !activeSubSlug
                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                : "bg-white text-slate-700 border-slate-200 hover:border-emerald-500"
            }`}
          >
            All {category.name}
          </Link>
          {category.subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/categories/${category.slug}?subcategory=${sub.slug}`}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors border ${
                activeSubSlug === sub.slug
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-white text-slate-700 border-slate-200 hover:border-emerald-500"
              }`}
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {/* Matching Students */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-slate-900">
            {students.length} Matching Student{" "}
            {students.length === 1 ? "Provider" : "Providers"}
            {activeSub ? ` in ${activeSub.name}` : ""}
          </h2>
          <Link
            href="/dashboard/student/profile"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
          >
            + Offer skills in this category
          </Link>
        </div>

        {students.length === 0 ? (
          <div className="py-20 text-center rounded-2xl border border-dashed border-slate-200 bg-white p-8">
            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              No student providers listed in this subcategory yet
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              You can still open a Request Room in {category.name} or view all providers in this category.
            </p>
            <Link
              href={`/dashboard/client/requests/new?category=${category.slug}`}
              className="inline-block mt-4 px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors shadow-sm"
            >
              Create a Request Room
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {students.map((st) => (
              <StudentCard key={st.id} studentProfile={st} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
