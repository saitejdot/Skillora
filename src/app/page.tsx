import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { HeroSearch } from "@/components/marketplace/hero-search";
import { CategoryCard } from "@/components/marketplace/category-card";
import { StudentCard } from "@/components/marketplace/student-card";
import { HowItWorks } from "@/components/marketplace/how-it-works";
import { CtaBanner } from "@/components/marketplace/cta-banner";
import { ArrowRight, GraduationCap, PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

async function getHomeData() {
  try {
    const [categories, students] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          _count: {
            select: {
              subcategories: { where: { isActive: true } },
            },
          },
        },
      }),
      prisma.studentProfile.findMany({
        where: {
          isPublic: true,
          user: { isActive: true, role: "STUDENT" },
        },
        take: 8,
        orderBy: [{ user: { isVerified: "desc" } }, { updatedAt: "desc" }],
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
          _count: {
            select: { portfolios: true, acceptances: true },
          },
        },
      }),
    ]);

    return {
      categories,
      students: students.map((s) => ({
        ...s,
        services: s.services.map((svc) => ({
          ...svc,
          startingPrice: svc.startingPrice ? Number(svc.startingPrice) : null,
        })),
      })),
    };
  } catch (err) {
    console.error("Homepage data fetch error:", err);
    return { categories: [], students: [] };
  }
}

export default async function HomePage() {
  const { categories, students } = await getHomeData();

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. Hero Section */}
      <HeroSearch />

      {/* 2. 10 Service Categories */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Explore Domains
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              Service Categories
            </h2>
          </div>
          <Link
            href="/explore"
            className="text-xs sm:text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 hover:underline"
          >
            Browse All Talent <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <CategoryCard
              key={cat.id}
              name={cat.name}
              slug={cat.slug}
              description={cat.description}
              icon={cat.icon}
              count={cat._count?.subcategories ?? 0}
              unitLabel="subcategories"
            />
          ))}
        </div>
      </section>

      {/* 3. Featured Student Providers */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Verified University Creators</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                Featured Student Service Providers
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard/client/requests/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Create a Request Room</span>
              </Link>
              <Link
                href="/explore"
                className="text-xs sm:text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 hover:underline"
              >
                See all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {students.map((student) => (
              <StudentCard key={student.id} studentProfile={student} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. How Request Rooms Work */}
      <HowItWorks />

      {/* 5. Student Provider CTA */}
      <CtaBanner />
    </div>
  );
}
