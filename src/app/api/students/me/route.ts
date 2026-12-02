import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireStudent } from "@/lib/auth";
import { studentProfileSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authUser = await requireStudent();

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        verificationStatus: true,
        avatar: true,
        verificationRequests: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        studentProfile: {
          include: {
            skills: { include: { skill: true } },
            services: {
              include: {
                subcategory: { include: { category: true } },
              },
              orderBy: { createdAt: "desc" },
            },
            portfolios: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        ...user,
        studentProfile: user.studentProfile
          ? {
              ...user.studentProfile,
              services: user.studentProfile.services.map((s) => ({
                ...s,
                startingPrice: s.startingPrice ? Number(s.startingPrice) : null,
              })),
            }
          : null,
      },
    });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PUT(req: Request) {
  try {
    const authUser = await requireStudent();
    const body = await req.json();
    const parsed = studentProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const {
      fullName,
      phone,
      bio,
      university,
      degree,
      department,
      graduationYear,
      profileImageUrl,
      portfolioUrl,
      experience,
      githubUrl,
      linkedinUrl,
      isPublic,
      skills,
    } = parsed.data;

    const studentProfile = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: authUser.id },
        data: {
          fullName: fullName.trim(),
          ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
          ...(profileImageUrl ? { avatar: profileImageUrl } : {}),
        },
      });

      const sp = await tx.studentProfile.upsert({
        where: { userId: authUser.id },
        create: {
          userId: authUser.id,
          bio: bio?.trim() || null,
          university: university?.trim() || null,
          degree: degree?.trim() || null,
          department: department?.trim() || null,
          graduationYear: graduationYear ?? null,
          profileImageUrl: profileImageUrl || authUser.avatar || null,
          portfolioUrl: portfolioUrl?.trim() || null,
          experience: experience?.trim() || null,
          githubUrl: githubUrl?.trim() || null,
          linkedinUrl: linkedinUrl?.trim() || null,
          isPublic: isPublic ?? true,
        },
        update: {
          bio: bio?.trim() || null,
          university: university?.trim() || null,
          degree: degree?.trim() || null,
          department: department?.trim() || null,
          graduationYear: graduationYear ?? null,
          ...(profileImageUrl !== undefined
            ? { profileImageUrl: profileImageUrl || null }
            : {}),
          portfolioUrl: portfolioUrl?.trim() || null,
          experience: experience?.trim() || null,
          githubUrl: githubUrl?.trim() || null,
          linkedinUrl: linkedinUrl?.trim() || null,
          ...(isPublic !== undefined ? { isPublic } : {}),
        },
      });

      if (skills && Array.isArray(skills)) {
        await tx.studentSkill.deleteMany({
          where: { studentProfileId: sp.id },
        });

        for (const rawName of skills) {
          const name = rawName.trim();
          if (!name) continue;
          const slug = slugify(name);
          if (!slug) continue;

          const skill = await tx.skill.upsert({
            where: { slug },
            create: { name, slug, isActive: true },
            update: {},
          });

          await tx.studentSkill.upsert({
            where: {
              studentProfileId_skillId: {
                studentProfileId: sp.id,
                skillId: skill.id,
              },
            },
            create: {
              studentProfileId: sp.id,
              skillId: skill.id,
            },
            update: {},
          });
        }
      }

      return sp;
    });

    return NextResponse.json({
      message: "Student profile updated successfully",
      studentProfile,
    });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to update student profile" },
      { status }
    );
  }
}
