import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { HeroSearch } from "@/components/marketplace/hero-search";
import { CategoryCard } from "@/components/marketplace/category-card";
import { StudentCard } from "@/components/marketplace/student-card";
import { HowItWorks } from "@/components/marketplace/how-it-works";
import { CtaBanner } from "@/components/marketplace/cta-banner";
import { RequestRoomCta } from "@/components/auth/request-room-cta";
import { getViewerRole } from "@/lib/server-session";
import { ArrowRight, PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

const PUBLIC_STUDENT = {
  isPublic: true,
  user: { isActive: true, role: "STUDENT" as const },
};

async function getHomeData() {
  try {
    const [categories, students, studentCount, serviceCount] = await Promise.all([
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
        where: PUBLIC_STUDENT,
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
      prisma.studentProfile.count({ where: PUBLIC_STUDENT }),
      prisma.studentService.count({
        where: { isActive: true, studentProfile: PUBLIC_STUDENT },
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
      stats: {
        students: studentCount,
        categories: categories.length,
        services: serviceCount,
      },
    };
  } catch (err) {
    console.error("Homepage data fetch error:", err);
    return { categories: [], students: [], stats: undefined };
  }
}

export default async function HomePage() {
  const [{ categories, students, stats }, viewerRole] = await Promise.all([
    getHomeData(),
    getViewerRole(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* 1. Hero */}
      <HeroSearch serverRole={viewerRole} stats={stats} />

      {/* 2. Service categories */}
      <section id="categories" className="section scroll-mt-20 bg-white">
        <div className="page-container">
          <div className="section-head">
            <span className="eyebrow eyebrow-star">Explore domains</span>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="section-title">
                  Service categories, <span className="display-accent">by the work you need.</span>
                </h2>
                <p className="section-subtitle mt-4">
                  Find student providers by the kind of work you need.
                </p>
              </div>
              <Link href="/explore" className="link-arrow shrink-0">
                Browse all talent <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {categories.length > 0 ? (
            <div className="mt-12 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {categories.map((cat, i) => (
                <CategoryCard
                  key={cat.id}
                  index={i}
                  name={cat.name}
                  slug={cat.slug}
                  description={cat.description}
                  icon={cat.icon}
                  count={cat._count?.subcategories ?? 0}
                  unitLabel="subcategories"
                />
              ))}
            </div>
          ) : (
            <p className="mt-12 rounded-[22px] bg-surface p-8 text-center text-sm text-ink-muted">
              Categories could not be loaded right now. Please refresh the page.
            </p>
          )}
        </div>
      </section>

      {/* 3. Featured student providers */}
      <section className="section bg-surface">
        <div className="page-container">
          <div className="section-head">
            <span className="eyebrow eyebrow-star">Verified university creators</span>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h2 className="section-title">
                  Featured student <span className="display-accent">service providers.</span>
                </h2>
                <p className="section-subtitle mt-4">
                  See who they are, what they offer and where their prices start.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-5">
                <RequestRoomCta serverRole={viewerRole}>
                  <Link href="/dashboard/client/requests/new" className="btn btn-primary">
                    <PlusCircle className="h-4 w-4" />
                    <span>Create a Request Room</span>
                  </Link>
                </RequestRoomCta>
                <Link href="/explore" className="link-arrow">
                  See all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {students.length > 0 ? (
            <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {students.map((student) => (
                <StudentCard key={student.id} studentProfile={student} />
              ))}
            </div>
          ) : (
            <p className="mt-12 rounded-[22px] bg-white p-8 text-center text-sm text-ink-muted">
              No public student profiles yet. Check back soon.
            </p>
          )}
        </div>
      </section>

      {/* 4. How Request Rooms work */}
      <HowItWorks serverRole={viewerRole} />

      {/* 5. Student provider CTA */}
      <CtaBanner serverRole={viewerRole} />
    </div>
  );
}
