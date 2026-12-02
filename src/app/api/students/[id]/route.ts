import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Support lookup by StudentProfile.id OR User.id
    const studentProfile = await prisma.studentProfile.findFirst({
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
        isPublic: true,
        createdAt: true,
        // STRICT PRIVACY: email and phone are NEVER returned here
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
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            imageUrl: true,
            projectUrl: true,
            createdAt: true,
          },
        },
        _count: {
          select: { acceptances: true },
        },
      },
    });

    if (!studentProfile) {
      return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
    }

    return NextResponse.json({
      student: {
        ...studentProfile,
        services: studentProfile.services.map((svc) => ({
          ...svc,
          startingPrice: svc.startingPrice ? Number(svc.startingPrice) : null,
        })),
      },
    });
  } catch (error: any) {
    console.error("Student profile fetch error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch student profile" },
      { status: 500 }
    );
  }
}
