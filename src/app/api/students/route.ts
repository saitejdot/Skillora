import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const categorySlug = searchParams.get("category")?.trim() || "";
    const subcategorySlug = searchParams.get("subcategory")?.trim() || "";
    const subcategoryId = searchParams.get("subcategoryId")?.trim() || "";
    const skillName = searchParams.get("skill")?.trim() || "";
    const university = searchParams.get("university")?.trim() || "";
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";

    const where: any = {
      isPublic: true,
      user: {
        role: "STUDENT",
        isActive: true,
        ...(verifiedOnly ? { isVerified: true } : {}),
      },
    };

    if (university) {
      where.university = { contains: university, mode: "insensitive" };
    }

    if (categorySlug || subcategorySlug || subcategoryId) {
      where.services = {
        some: {
          isActive: true,
          subcategory: {
            isActive: true,
            ...(subcategoryId ? { id: subcategoryId } : {}),
            ...(subcategorySlug ? { slug: subcategorySlug } : {}),
            ...(categorySlug
              ? {
                  category: {
                    slug: categorySlug,
                    isActive: true,
                  },
                }
              : {}),
          },
        },
      };
    }

    if (skillName) {
      where.skills = {
        some: {
          skill: {
            OR: [
              { name: { contains: skillName, mode: "insensitive" } },
              { slug: { contains: skillName.toLowerCase(), mode: "insensitive" } },
            ],
          },
        },
      };
    }

    if (search) {
      where.OR = [
        { user: { fullName: { contains: search, mode: "insensitive" } } },
        { bio: { contains: search, mode: "insensitive" } },
        { university: { contains: search, mode: "insensitive" } },
        { degree: { contains: search, mode: "insensitive" } },
        { experience: { contains: search, mode: "insensitive" } },
        {
          skills: {
            some: { skill: { name: { contains: search, mode: "insensitive" } } },
          },
        },
        {
          services: {
            some: {
              isActive: true,
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
                { subcategory: { name: { contains: search, mode: "insensitive" } } },
              ],
            },
          },
        },
      ];
    }

    const students = await prisma.studentProfile.findMany({
      where,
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
        // STRICT PRIVACY: never expose email or phone on public endpoints
        user: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            isVerified: true,
            createdAt: true,
          },
        },
        skills: {
          include: { skill: { select: { id: true, name: true, slug: true } } },
        },
        services: {
          where: { isActive: true },
          select: {
            id: true,
            title: true,
            description: true,
            startingPrice: true,
            subcategory: {
              select: {
                id: true,
                name: true,
                slug: true,
                category: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
        portfolios: {
          take: 3,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            imageUrl: true,
            projectUrl: true,
          },
        },
        _count: {
          select: {
            acceptances: true,
            portfolios: true,
          },
        },
      },
      orderBy: [
        { user: { isVerified: "desc" } },
        { updatedAt: "desc" },
      ],
      take: 48,
    });

    return NextResponse.json({
      students: students.map((s) => ({
        ...s,
        services: s.services.map((svc) => ({
          ...svc,
          startingPrice: svc.startingPrice ? Number(svc.startingPrice) : null,
        })),
      })),
    });
  } catch (error: any) {
    console.error("Public students directory error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch students" },
      { status: 500 }
    );
  }
}
