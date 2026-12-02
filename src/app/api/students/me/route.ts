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

    const normalizedSkills = skills?.reduce(
      (uniqueSkills, rawName) => {
        const name = rawName.trim();
        const slug = slugify(name);

        if (name && slug && !uniqueSkills.has(slug)) {
          uniqueSkills.set(slug, { name, slug });
        }

        return uniqueSkills;
      },
      new Map<string, { name: string; slug: string }>()
    );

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

      if (normalizedSkills) {
        await tx.studentSkill.deleteMany({
          where: { studentProfileId: sp.id },
        });

        const skillsToSave = Array.from(normalizedSkills.values());
        if (skillsToSave.length > 0) {
          await tx.skill.createMany({
            data: skillsToSave.map(({ name, slug }) => ({
              name,
              slug,
              isActive: true,
            })),
            skipDuplicates: true,
          });

          const savedSkills = await tx.skill.findMany({
            where: { slug: { in: skillsToSave.map(({ slug }) => slug) } },
            select: { id: true },
          });

          await tx.studentSkill.createMany({
            data: savedSkills.map(({ id: skillId }) => ({
              studentProfileId: sp.id,
              skillId,
            })),
            skipDuplicates: true,
          });
        }
      }

      return sp;
    }, { maxWait: 10_000, timeout: 15_000 });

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
