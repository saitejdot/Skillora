import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireClient } from "@/lib/auth";
import { requestRoomSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const authUser = await requireAuth();
    if (authUser.role !== "STUDENT" && authUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Discovery feed is for student service providers." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const categorySlug = searchParams.get("category")?.trim() || "";
    const subcategorySlug = searchParams.get("subcategory")?.trim() || "";
    const skillFilter = searchParams.get("skill")?.trim() || "";
    const minBudget = searchParams.get("minBudget")
      ? parseFloat(searchParams.get("minBudget")!)
      : undefined;
    const maxBudget = searchParams.get("maxBudget")
      ? parseFloat(searchParams.get("maxBudget")!)
      : undefined;
    const deadlineBefore = searchParams.get("deadlineBefore")?.trim() || "";
    const eligibleOnly = searchParams.get("eligibleOnly") === "true";

    const studentProfile = authUser.studentProfileId
      ? await prisma.studentProfile.findUnique({
          where: { id: authUser.studentProfileId },
          include: {
            services: {
              where: { isActive: true },
              select: { subcategoryId: true },
            },
          },
        })
      : null;

    const offeredSubcategoryIds = new Set(
      studentProfile?.services.map((s) => s.subcategoryId) || []
    );

    const where: any = {
      status: "OPEN",
      proposalDeadline: { gte: new Date() },
    };

    // Privacy & Participation filter: students see ALL_PROVIDERS rooms,
    // or DYNAMIC_SELECTION rooms ONLY if they are explicitly invited
    if (authUser.role === "STUDENT") {
      const invitedFilter = studentProfile
        ? {
            participationMode: "DYNAMIC_SELECTION",
            invites: { some: { studentProfileId: studentProfile.id } },
          }
        : undefined;

      const allProvidersFilter: any = { participationMode: "ALL_PROVIDERS" };
      if (eligibleOnly) {
        allProvidersFilter.subcategoryId = {
          in: Array.from(offeredSubcategoryIds),
        };
      }

      where.AND = [
        {
          OR: invitedFilter
            ? [allProvidersFilter, invitedFilter]
            : [allProvidersFilter],
        },
      ];
    }

    if (categorySlug) {
      where.category = { slug: categorySlug };
    }
    if (subcategorySlug) {
      where.subcategory = { slug: subcategorySlug };
    }
    if (skillFilter) {
      where.skills = {
        some: {
          skill: { name: { contains: skillFilter, mode: "insensitive" } },
        },
      };
    }
    if (
      (minBudget !== undefined && !isNaN(minBudget)) ||
      (maxBudget !== undefined && !isNaN(maxBudget))
    ) {
      where.maxBudget = {};
      if (minBudget !== undefined && !isNaN(minBudget))
        where.maxBudget.gte = minBudget;
      if (maxBudget !== undefined && !isNaN(maxBudget))
        where.maxBudget.lte = maxBudget;
    }
    if (deadlineBefore) {
      const dt = new Date(deadlineBefore);
      if (!isNaN(dt.getTime())) {
        where.workDeadline = { lte: dt };
      }
    }
    if (search) {
      const searchOr = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { detailedRequirements: { contains: search, mode: "insensitive" } },
        { subcategory: { name: { contains: search, mode: "insensitive" } } },
        {
          skills: {
            some: { skill: { name: { contains: search, mode: "insensitive" } } },
          },
        },
      ];
      where.AND = [...(where.AND || []), { OR: searchOr }];
    }

    const rooms = await prisma.requestRoom.findMany({
      where,
      select: {
        id: true,
        title: true,
        description: true,
        maxBudget: true,
        currency: true,
        workDeadline: true,
        proposalDeadline: true,
        participationMode: true,
        status: true,
        createdAt: true,
        subcategoryId: true,
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        skills: { include: { skill: { select: { id: true, name: true } } } },
        // STRICT PRIVACY: only public client org/name — NO email/phone!
        clientProfile: {
          select: {
            id: true,
            organizationName: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
              },
            },
          },
        },
        // STRICT PRIVACY: only caller's own proposal, NEVER competing proposals
        proposals: studentProfile
          ? {
              where: { studentProfileId: studentProfile.id },
              select: {
                id: true,
                quotation: true,
                estimatedDurationDays: true,
                status: true,
                createdAt: true,
              },
            }
          : false,
        invites: studentProfile
          ? {
              where: { studentProfileId: studentProfile.id },
              select: { id: true },
            }
          : false,
        _count: {
          select: { media: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    const formatted = rooms.map((room: any) => {
      const isInvited = Array.isArray(room.invites) && room.invites.length > 0;
      const isEligible =
        room.participationMode === "ALL_PROVIDERS"
          ? offeredSubcategoryIds.has(room.subcategoryId)
          : isInvited;

      return {
        id: room.id,
        title: room.title,
        description: room.description,
        maxBudget: Number(room.maxBudget),
        currency: room.currency,
        workDeadline: room.workDeadline,
        proposalDeadline: room.proposalDeadline,
        participationMode: room.participationMode,
        status: room.status,
        createdAt: room.createdAt,
        category: room.category,
        subcategory: room.subcategory,
        skills: room.skills.map((rs: any) => rs.skill),
        clientProfile: room.clientProfile,
        mediaCount: room._count?.media || 0,
        isEligible,
        isInvited,
        ownProposal:
          Array.isArray(room.proposals) && room.proposals[0]
            ? {
                ...room.proposals[0],
                quotation: Number(room.proposals[0].quotation),
              }
            : null,
      };
    });

    return NextResponse.json({ requests: formatted });
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : 500;
    return NextResponse.json(
      { error: error.message || "Failed to fetch Request Rooms" },
      { status }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await requireClient();
    const body = await req.json();
    const parsed = requestRoomSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const {
      title,
      categoryId,
      subcategoryId,
      description,
      detailedRequirements,
      maxBudget,
      workDeadline,
      proposalDeadline,
      participationMode,
      requiredSkills,
      referenceLinks,
      selectedStudentProfileIds,
      media,
    } = parsed.data;

    const workDt = new Date(workDeadline);
    const proposalDt = new Date(proposalDeadline);
    const now = new Date();

    if (isNaN(workDt.getTime()) || isNaN(proposalDt.getTime())) {
      return NextResponse.json(
        { error: "Invalid work or proposal deadline date." },
        { status: 400 }
      );
    }
    if (proposalDt <= now) {
      return NextResponse.json(
        { error: "Proposal deadline must be in the future." },
        { status: 400 }
      );
    }
    if (proposalDt > workDt) {
      return NextResponse.json(
        { error: "Proposal deadline must be on or before the work deadline." },
        { status: 400 }
      );
    }

    const subcategory = await prisma.subcategory.findUnique({
      where: { id: subcategoryId },
      include: { category: true },
    });

    if (
      !subcategory ||
      subcategory.categoryId !== categoryId ||
      !subcategory.isActive ||
      !subcategory.category.isActive
    ) {
      return NextResponse.json(
        { error: "Invalid or inactive category / subcategory selection." },
        { status: 400 }
      );
    }

    if (
      participationMode === "DYNAMIC_SELECTION" &&
      (!selectedStudentProfileIds || selectedStudentProfileIds.length === 0)
    ) {
      return NextResponse.json(
        {
          error:
            "Please select at least one eligible student for Dynamic Selection mode.",
        },
        { status: 400 }
      );
    }

    let clientProfileId = authUser.clientProfileId;
    if (!clientProfileId) {
      const cp = await prisma.clientProfile.create({
        data: { userId: authUser.id },
      });
      clientProfileId = cp.id;
    }

    const room = await prisma.$transaction(async (tx) => {
      const createdRoom = await tx.requestRoom.create({
        data: {
          clientProfileId,
          categoryId,
          subcategoryId,
          title: title.trim(),
          description: description.trim(),
          detailedRequirements: detailedRequirements.trim(),
          maxBudget,
          currency: "INR",
          workDeadline: workDt,
          proposalDeadline: proposalDt,
          participationMode,
          status: "OPEN",
          referenceLinks,
        },
      });

      // Attach required skills
      for (const rawSkill of requiredSkills) {
        const name = rawSkill.trim();
        if (!name) continue;
        const slug = slugify(name);
        if (!slug) continue;

        const sk = await tx.skill.upsert({
          where: { slug },
          create: { name, slug, isActive: true },
          update: {},
        });

        await tx.requestSkill.upsert({
          where: {
            requestRoomId_skillId: {
              requestRoomId: createdRoom.id,
              skillId: sk.id,
            },
          },
          create: {
            requestRoomId: createdRoom.id,
            skillId: sk.id,
          },
          update: {},
        });
      }

      // Attach private media metadata
      if (media.length > 0) {
        await tx.requestMedia.createMany({
          data: media.map((m) => ({
            requestRoomId: createdRoom.id,
            fileName: m.fileName,
            storageKey: m.storageKey,
            mimeType: m.mimeType,
            mediaType: m.mediaType,
            sizeBytes: m.sizeBytes,
            durationSeconds: m.durationSeconds ?? null,
            visibility: "PRIVATE",
          })),
        });
      }

      // Attach invites if DYNAMIC_SELECTION
      if (
        participationMode === "DYNAMIC_SELECTION" &&
        selectedStudentProfileIds.length > 0
      ) {
        const validStudents = await tx.studentProfile.findMany({
          where: {
            id: { in: selectedStudentProfileIds },
            isPublic: true,
            user: { isActive: true, role: "STUDENT" },
          },
          select: { id: true, userId: true },
        });

        if (validStudents.length === 0) {
          throw new Error("No valid active students found in selection.");
        }

        await tx.requestInvite.createMany({
          data: validStudents.map((st) => ({
            requestRoomId: createdRoom.id,
            studentProfileId: st.id,
          })),
        });

        await tx.notification.createMany({
          data: validStudents.map((st) => ({
            userId: st.userId,
            type: "REQUEST_INVITE",
            title: "You Were Invited to a Request Room",
            message: `${authUser.fullName} invited you to submit a proposal for "${createdRoom.title}".`,
            link: `/dashboard/student/requests/${createdRoom.id}`,
          })),
        });
      }

      return createdRoom;
    });

    return NextResponse.json(
      {
        message: "Request Room created successfully",
        requestRoom: { ...room, maxBudget: Number(room.maxBudget) },
      },
      { status: 201 }
    );
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to create Request Room" },
      { status }
    );
  }
}
