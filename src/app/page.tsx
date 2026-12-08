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
    <div className="flex flex-col min-h-screen bg-white">
      {/* 1. Hero Section */}
      <HeroSearch />

      {/* 2. 10 Service Categories */}
      <section className="section bg-slate-50 border-b border-slate-200/70">
        <div className="page-container">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
            <div className="max-w-xl">
              <span className="eyebrow">Explore Domains</span>
              <h2 className="section-title mt-3">Service Categories</h2>
              <p className="section-subtitle mt-3">
                Find student providers by the kind of work you need.
              </p>
            </div>
            <Link href="/explore" className="link-arrow shrink-0">
              Browse All Talent <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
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
        </div>
      </section>

      {/* 3. Featured Student Providers */}
      <section className="section bg-white">
        <div className="page-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <span className="eyebrow">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Verified University Creators</span>
              </span>
              <h2 className="section-title mt-3">Featured Student Service Providers</h2>
              <p className="section-subtitle mt-3">
                See who they are, what they offer and where their prices start.
              </p>
            </div>
            <div className="flex items-center gap-5 shrink-0">
              <Link href="/dashboard/client/requests/new" className="btn btn-primary">
                <PlusCircle className="w-4 h-4" />
                <span>Create a Request Room</span>
              </Link>
              <Link href="/explore" className="link-arrow">
                See all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {students.map((student) => (
              <StudentCard key={student.id} studentProfile={student} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. How Request Rooms Work */}
      <div className="border-t border-slate-200/70">
        <HowItWorks />
      </div>

      {/* 5. Student Provider CTA */}
      <CtaBanner />
    </div>
  );
}
